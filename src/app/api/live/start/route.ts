import { companionSystem } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { loadCompanionWindow } from "@/lib/companion-windows";
import { sql } from "@/lib/db";
import { resolveSecret } from "@/lib/founder-secrets";
import { GOOGLE_BASE, geminiConnection } from "@/lib/gemini";
import { error, json, rateLimit, readJson } from "@/lib/http";
import { isLanguageId } from "@/lib/languages";
import { LIVE_FOUNDER_MINUTES, LIVE_MEMBER_MINUTES, liveSetup } from "@/lib/live-config";
import { isOfflineReply } from "@/lib/offline-reply";
import { spendDaily } from "@/lib/usage";
import { NextResponse } from "next/server";

// Gives the browser a one-call pass to Google's live voice. The key and her instructions stay here.
export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  if (!rateLimit(`live:${user.id}`, 10, 60_000)) return error("Give the line a moment", 429);
  const connection = await geminiConnection();
  // Netlify's gateway doesn't carry live voice, so this needs the founder's own key.
  if (connection?.via !== "own key") return error("Live voice is not connected", 503);
  const body = await readJson(request);
  let companion;
  try {
    companion = await loadCompanionWindow(user.id, typeof body?.companionId === "string" ? body.companionId : null);
  } catch {
    return error("Open a companion window first", 404);
  }
  if (!(await spendDaily(user, "live"))) return error("That's all the live calls for today", 429);
  const language =
    typeof body?.language === "string" && isLanguageId(body.language) ? body.language : companion.language;

  const rows = await sql<{ sender: string; content: string }>(
    `select sender, content from chat_messages
     where user_id = $1 and companion_id = $2 and card_kind is null order by created_at desc limit 16`,
    [user.id, companion.id],
  );
  const recent = rows
    .reverse()
    .filter((row) => !isOfflineReply(row.content))
    .map((row) => `${row.sender === "soraya" ? companion.name : "Member"}: ${row.content.slice(0, 400)}`)
    .join("\n");
  const system = `${companionSystem({ name: user.name, tier: user.tier, vibe: companion.vibe, tasks: [], companion, language })}

This is a live voice call. You hear the member directly and they can interrupt you at any time.
- Stop when they start talking, then respond to what they just said, not to what you were going to say.
- Speak only words. Never read out symbols, stage directions, or lists.
- If you didn't hear something clearly, say so naturally and ask again.
${recent ? `\nWhat you two said recently, oldest first. Use it as memory, don't recite it:\n${recent}` : ""}`;

  const minutes = user.role === "founder" ? LIVE_FOUNDER_MINUTES : LIVE_MEMBER_MINUTES;
  const setup = liveSetup({ system, look: companion.look, language });
  const response = await fetch(`${GOOGLE_BASE}/v1beta/auth_tokens`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": connection.key },
    body: JSON.stringify({
      uses: 1,
      expireTime: new Date(Date.now() + minutes * 60_000).toISOString(),
      newSessionExpireTime: new Date(Date.now() + 60_000).toISOString(),
      // With no field mask, Google uses this setup and ignores anything the browser sends.
      bidiGenerateContentSetup: setup,
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  const data = (await response?.json().catch(() => null)) as { name?: string; error?: { message?: string } } | null;
  if (!response?.ok || !data?.name) {
    const detail = `${response?.status ?? "no answer"} ${data?.error?.message ?? ""}`.trim();
    console.error("Live voice failed to start:", detail);
    return error(user.role === "founder" ? `Live voice failed: ${detail}` : "Live voice is unavailable", 502);
  }
  const video =
    user.role === "founder" &&
    Boolean(await resolveSecret("LEMONSLICE_API_KEY")) &&
    Boolean(await resolveSecret("DAILY_API_KEY"));
  return json({ token: data.name, model: setup.model, minutes, video });
}
