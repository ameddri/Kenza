import { runtimeKeys, ttsProvider } from "./integrations";

const DEFAULT_ELEVENLABS_VOICE = "OZ0L6eISlOejga3XjDFt";
const LEGACY_ELEVENLABS_VOICE = "EXAVITQu4vr4xnSDxMaL";
const MAX_TTS_CHARS = 800;

export type TtsAudio = {
  bytes: ArrayBuffer;
  contentType: string;
  provider: "elevenlabs" | "openai";
};

export type TtsFailure = {
  ok: false;
  reason: string;
};

function clipSpeech(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, MAX_TTS_CHARS);
}

function elevenLabsVoiceId(): string {
  return process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_ELEVENLABS_VOICE;
}

function providerFailure(provider: "ElevenLabs" | "OpenAI", status: number, detail: string): string {
  const clean = detail.replace(/\s+/g, " ").trim().slice(0, 180);
  if (status === 401 || status === 403) return `${provider} rejected the API key`;
  if (status === 429) return `${provider} quota or rate limit reached`;
  if (clean) return `${provider} voice failed: ${clean}`;
  return `${provider} voice failed (${status})`;
}

async function readErrorDetail(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      detail?: { message?: string } | string;
      error?: { message?: string } | string;
      message?: string;
    };
    if (typeof data.detail === "string") return data.detail;
    if (data.detail && typeof data.detail === "object" && data.detail.message) return data.detail.message;
    if (typeof data.error === "string") return data.error;
    if (data.error && typeof data.error === "object" && data.error.message) return data.error.message;
    if (data.message) return data.message;
  } catch {
    // Provider returned a non-JSON error body.
  }
  return "";
}

async function elevenLabsSpeech(
  text: string,
  voiceId: string,
  key: string,
): Promise<TtsAudio | TtsFailure> {
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
    method: "POST",
    headers: {
      "xi-api-key": key,
      accept: "audio/mpeg",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      text,
      model_id: process.env.ELEVENLABS_MODEL_ID?.trim() || "eleven_multilingual_v2",
      voice_settings: {
        stability: 0.42,
        similarity_boost: 0.78,
        style: 0.38,
        use_speaker_boost: true,
      },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    return { ok: false, reason: providerFailure("ElevenLabs", response.status, await readErrorDetail(response)) };
  }
  const bytes = await response.arrayBuffer();
  if (!bytes.byteLength) return { ok: false, reason: "ElevenLabs returned empty audio" };
  return { bytes, contentType: "audio/mpeg", provider: "elevenlabs" };
}

async function openAiSpeech(
  text: string,
  model: string,
  voice: string,
  key: string,
): Promise<TtsAudio | TtsFailure> {
  const payload: Record<string, string> = {
    model,
    voice,
    input: text,
    response_format: "mp3",
  };
  if (model === "gpt-4o-mini-tts") {
    payload.instructions =
      "Speak like a warm, natural woman on a late-night video call. Soft, close, unhurried, emotionally present. Never robotic, never announcer-like.";
  }
  const response = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    return { ok: false, reason: providerFailure("OpenAI", response.status, await readErrorDetail(response)) };
  }
  const bytes = await response.arrayBuffer();
  if (!bytes.byteLength) return { ok: false, reason: "OpenAI returned empty audio" };
  return { bytes, contentType: "audio/mpeg", provider: "openai" };
}

function isAudio(result: TtsAudio | TtsFailure): result is TtsAudio {
  return "bytes" in result;
}

export async function synthesizeSpeech(
  text: string,
  options?: { elevenLabsOnly?: boolean },
): Promise<TtsAudio | TtsFailure> {
  const spoken = clipSpeech(text);
  if (!spoken) return { ok: false, reason: "Nothing to speak" };
  const keys = await runtimeKeys();
  const provider = await ttsProvider();
  if (!provider && !options?.elevenLabsOnly) return { ok: false, reason: "Neural voice is not configured" };

  try {
    if (options?.elevenLabsOnly || provider === "elevenlabs") {
      if (!keys.elevenlabs) return { ok: false, reason: "ElevenLabs API key is not set" };
      const preferred = await elevenLabsSpeech(spoken, elevenLabsVoiceId(), keys.elevenlabs);
      if (isAudio(preferred)) return preferred;
      if (!process.env.ELEVENLABS_VOICE_ID?.trim()) {
        const legacy = await elevenLabsSpeech(spoken, LEGACY_ELEVENLABS_VOICE, keys.elevenlabs);
        if (isAudio(legacy)) return legacy;
        if (options?.elevenLabsOnly) return legacy;
      } else if (options?.elevenLabsOnly) {
        return preferred;
      }
    }
    if (!keys.openai) {
      return { ok: false, reason: options?.elevenLabsOnly ? "ElevenLabs voice is unavailable" : "Neural voice is unavailable" };
    }
    const hd = await openAiSpeech(spoken, "gpt-4o-mini-tts", "shimmer", keys.openai);
    if (isAudio(hd)) return hd;
    const fallbackHd = await openAiSpeech(spoken, "tts-1-hd", "nova", keys.openai);
    if (isAudio(fallbackHd)) return fallbackHd;
    return openAiSpeech(spoken, "tts-1-hd", "shimmer", keys.openai);
  } catch {
    return { ok: false, reason: "Neural voice is unavailable" };
  }
}

export function isTtsAudio(result: TtsAudio | TtsFailure): result is TtsAudio {
  return isAudio(result);
}

export { MAX_TTS_CHARS };
