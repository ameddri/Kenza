import { requireMember } from "@/lib/auth";
import { error, json, rateLimit, readJson } from "@/lib/http";
import { ttsProvider } from "@/lib/integrations";
import { isTtsAudio, MAX_TTS_CHARS, synthesizeSpeech } from "@/lib/tts";
import { NextResponse } from "next/server";

export async function GET() {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  const provider = await ttsProvider();
  return json({
    neural: Boolean(provider),
    provider: provider ?? "browser",
  });
}

export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  if (!rateLimit(`tts:${user.id}`, 24, 60_000)) return error("Give the lounge a breath", 429);

  const body = await readJson(request);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const founderTest = body?.test === true && user.role === "founder";
  if (!text) return error("Nothing to speak");
  if (text.length > MAX_TTS_CHARS) return error("That line is too long to speak");

  if (!founderTest && !(await ttsProvider())) return error("Neural voice is not configured", 503);

  const audio = await synthesizeSpeech(text, { elevenLabsOnly: founderTest });
  if (!isTtsAudio(audio)) {
    console.warn(`[tts] ${audio.reason}`);
    return error(founderTest ? audio.reason : "Neural voice is unavailable", 503);
  }

  return new NextResponse(audio.bytes, {
    status: 200,
    headers: {
      "content-type": audio.contentType,
      "cache-control": "private, no-store",
      "x-tts-provider": audio.provider,
    },
  });
}
