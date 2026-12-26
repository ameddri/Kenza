import type { LanguageId } from "./languages";
import type { SignatureLookId } from "./portrait";

export const LIVE_MODEL = "gemini-live-1";
// A call ends itself, so a forgotten phone can't run up the bill.
export const LIVE_MEMBER_MINUTES = 5;
export const LIVE_FOUNDER_MINUTES = 15;
// Her moving picture is paid by the minute, so each showing is short.
export const AVATAR_VIDEO_MINUTES = 5;

// Google's built-in voices, picked to suit each portrait.
const LIVE_VOICES: Record<SignatureLookId, string> = {
  arabian: "Sulafat",
  burgundy: "Despina",
  black: "Gacrux",
};

// Without a code the voice speaks with an American accent. Google lists plain Arabic only.
const VOICE_LANGUAGE: Partial<Record<LanguageId, string>> = {
  ary: "ar", ar: "ar", en: "en-US", fr: "fr", es: "es", pt: "pt-BR", de: "de", it: "it", tr: "tr", nl: "nl", ru: "ru", hi: "hi", ur: "ur",
};

export function liveSetup(input: { system: string; look?: string | null; language: LanguageId }) {
  const voiceName = LIVE_VOICES[(input.look ?? "") as SignatureLookId] ?? LIVE_VOICES.arabian;
  const languageCode = VOICE_LANGUAGE[input.language];
  return {
    model: `models/${LIVE_MODEL}`,
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName } },
        ...(languageCode ? { languageCode } : {}),
      },
    },
    systemInstruction: { parts: [{ text: input.system }] },
    realtimeInputConfig: { automaticActivityDetection: { silenceDurationMs: 600, prefixPaddingMs: 200 } },
    inputAudioTranscription: {},
    outputAudioTranscription: {},
  };
}
