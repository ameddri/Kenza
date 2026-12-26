import { requireMember } from "@/lib/auth";
import { runtimeKeys } from "@/lib/integrations";
import { error, json, rateLimit } from "@/lib/http";
import { spendDaily } from "@/lib/usage";
import { NextResponse } from "next/server";

const MAX_AUDIO_BYTES = 2_500_000;

export async function POST(request: Request) {
  const user = await requireMember();
  if (user instanceof NextResponse) return user;
  if (!rateLimit(`transcribe:${user.id}`, 20, 60_000)) return error("Give the microphone a breath", 429);

  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof File) || audio.size < 32) return error("No speech was recorded");
  if (audio.size > MAX_AUDIO_BYTES) return error("That recording is too long");

  const keys = await runtimeKeys();
  if (!keys.openai) {
    return error("Speech transcription needs the OpenAI key, or Chrome speech recognition", 503);
  }

  if (!(await spendDaily(user, "transcribe"))) {
    return error("That's all the voice notes for today. You can still type.", 429);
  }

  const upload = new FormData();
  const filename = audio.name?.trim() || (audio.type.includes("mp4") ? "speech.mp4" : "speech.webm");
  upload.set("file", audio, filename);
  upload.set("model", "whisper-1");
  upload.set("response_format", "json");

  const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { authorization: `Bearer ${keys.openai}` },
    body: upload,
  });
  if (!response.ok) return error("Could not transcribe that recording", 503);
  const data = (await response.json()) as { text?: string };
  const text = data.text?.replace(/\s+/g, " ").trim() ?? "";
  if (!text) return error("I could not hear any words");
  return json({ text: text.slice(0, 2000) });
}
