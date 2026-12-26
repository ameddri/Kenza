import { runtimeKeys, ttsProvider } from "./integrations";
import { voicesForLook } from "./look-voices";

const MAX_TTS_CHARS = 800;
// A stuck voice must not freeze the call. The browser voice takes over instead.
const TTS_TIMEOUT_MS = 8000;

export type TtsAudio = {
  bytes: ArrayBuffer;
  contentType: string;
  provider: "elevenlabs" | "openai";
};

export type TtsFailure = {
  ok: false;
  reason: string;
  status?: number;
};

function clipSpeech(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, MAX_TTS_CHARS);
}

// A plan that can't use a voice refuses it every time, so skip that voice for an hour
// instead of making the member wait for a failed call before each line.
const REFUSED_FOR_MS = 60 * 60 * 1000;
const refusedUntil = new Map<string, number>();

function voiceOrder(look?: string | null): string[] {
  const override = process.env.ELEVENLABS_VOICE_ID?.trim();
  if (override) return [override];
  const { studio, standard } = voicesForLook(look);
  return (refusedUntil.get(studio) ?? 0) > Date.now() ? [standard] : [studio, standard];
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
      // The low-delay model. Style and speaker boost stay off because both slow it down.
      model_id: "eleven_flash_v2_5",
      voice_settings: { stability: 0.42, similarity_boost: 0.78 },
    }),
    signal: AbortSignal.timeout(TTS_TIMEOUT_MS),
  });
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      reason: providerFailure("ElevenLabs", response.status, await readErrorDetail(response)),
    };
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
    signal: AbortSignal.timeout(TTS_TIMEOUT_MS),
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
  options?: { elevenLabsOnly?: boolean; look?: string | null },
): Promise<TtsAudio | TtsFailure> {
  const spoken = clipSpeech(text);
  if (!spoken) return { ok: false, reason: "Nothing to speak" };
  const keys = await runtimeKeys();
  const provider = await ttsProvider();
  if (!provider && !options?.elevenLabsOnly) return { ok: false, reason: "Neural voice is not configured" };

  try {
    if (options?.elevenLabsOnly || provider === "elevenlabs") {
      if (!keys.elevenlabs) return { ok: false, reason: "ElevenLabs API key is not set" };
      let failure: TtsFailure = { ok: false, reason: "ElevenLabs voice is unavailable" };
      for (const voiceId of voiceOrder(options?.look)) {
        const result = await elevenLabsSpeech(spoken, voiceId, keys.elevenlabs);
        if (isAudio(result)) return result;
        failure = result;
        if (result.status && [400, 401, 402, 403, 404].includes(result.status)) {
          refusedUntil.set(voiceId, Date.now() + REFUSED_FOR_MS);
        }
      }
      if (options?.elevenLabsOnly) return failure;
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
