import { randomBytes } from "node:crypto";
import { requireFounder } from "@/lib/auth";
import { loadCompanionWindow } from "@/lib/companion-windows";
import { resolveSecret } from "@/lib/founder-secrets";
import { error, json, rateLimit, readJson } from "@/lib/http";
import { AVATAR_VIDEO_MINUTES } from "@/lib/live-config";
import { DEFAULT_LOOK, isSignatureLook } from "@/lib/portrait";
import { NextResponse } from "next/server";

const SESSIONS = "https://lemonslice.com/api/liveai/sessions";
const DAILY = "https://api.daily.co/v1";

async function call(service: string, url: string, headers: Record<string, string>, body: unknown, timeout: number) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  }).catch(() => null);
  if (!response) throw new Error(`${service} did not answer`);
  const text = await response.text().catch(() => "");
  if (!response.ok) throw new Error(`${service} ${response.status} ${text.slice(0, 200)}`);
  return JSON.parse(text) as Record<string, string>;
}

function end(sessionId: string) {
  return call("LemonSlice", `${SESSIONS}/${encodeURIComponent(sessionId)}/control`, {}, { event: "terminate" }, 8_000);
}

// Video is paid by the minute, so for now only the founder can start it.
export async function POST(request: Request) {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  if (!rateLimit(`live-video:${user.id}`, 6, 60_000)) return error("Give the video a moment", 429);
  const [avatarKey, roomKey] = await Promise.all([resolveSecret("LEMONSLICE_API_KEY"), resolveSecret("DAILY_API_KEY")]);
  if (!avatarKey || !roomKey) return error("Video needs the LemonSlice and Daily keys", 503);
  const body = await readJson(request);
  let look: string;
  try {
    look = (await loadCompanionWindow(user.id, typeof body?.companionId === "string" ? body.companionId : null)).look;
  } catch {
    return error("Open a companion window first", 404);
  }

  try {
    const name = `kenza-${randomBytes(12).toString("hex")}`;
    // The room closes itself, so a forgotten video can't keep charging.
    const exp = Math.floor(Date.now() / 1000) + AVATAR_VIDEO_MINUTES * 60 + 30;
    const auth = { authorization: `Bearer ${roomKey}` };
    const room = await call("Daily", `${DAILY}/rooms`, auth, {
      name,
      privacy: "private",
      properties: { exp, eject_at_room_exp: true, max_participants: 3 },
    }, 8_000);
    const token = (permissions?: object) =>
      call("Daily", `${DAILY}/meeting-tokens`, auth, {
        properties: { room_name: name, exp, eject_at_token_exp: true, ...(permissions ? { permissions } : {}) },
      }, 8_000);
    const [avatarToken, viewerToken] = await Promise.all([token(), token({ hasPresence: true, canSend: false })]);
    const images = (await import("@/lib/avatar-images.json")).default;
    const session = await call("LemonSlice", SESSIONS, { "x-api-key": avatarKey }, {
      transport_type: "websocket-daily",
      // The site is private, so the picture travels with the request instead of as a link.
      agent_image_base64: images[isSignatureLook(look) ? look : DEFAULT_LOOK],
      edit_image: true,
      edit_image_variant: "standing",
      aspect_ratio: "2x3",
      audio_sample_rate: 24000,
      idle_timeout: 60,
      agent_prompt: "a warm, elegant woman chatting on a video call, natural hand gestures, soft smile, looking at the camera",
      agent_idle_prompt: "a warm woman listening closely on a video call, looking at the camera, small nods, gentle smile, mouth closed",
      daily_properties: { daily_url: room.url, daily_token: avatarToken.token },
    }, 30_000);
    return json({
      sessionId: session.session_id,
      socket: session.websocket_address,
      room: room.url,
      token: viewerToken.token,
      minutes: AVATAR_VIDEO_MINUTES,
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : "unknown error";
    console.error("Live video failed to start:", reason);
    return error(`Video failed: ${reason}`, 502);
  }
}

// A second way to stop the meter, for when the browser's own goodbye didn't get through.
export async function DELETE(request: Request) {
  const user = await requireFounder();
  if (user instanceof NextResponse) return user;
  const body = await readJson(request);
  const id = typeof body?.sessionId === "string" ? body.sessionId : "";
  if (!/^[\w-]{8,80}$/.test(id)) return error("Unknown session");
  await end(id).catch(() => undefined);
  return json({ ok: true });
}
