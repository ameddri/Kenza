import { DEFAULT_LOOK, type SignatureLookId } from "./portrait";

// "studio" voices come from the ElevenLabs library and need a paid ElevenLabs plan.
// "standard" voices are built in, so they are the fallback on the free plan.
export const LOOK_VOICES: Record<SignatureLookId, { studio: string; standard: string }> = {
  // Zoey: deep, slow, confident. Lily: velvety.
  burgundy: { studio: "ROkSP7oeR0SRS2aHJXMo", standard: "pFZP5JQG7iQjIQuC4Bku" },
  // Simone: smooth, warm and charming. Sarah: warm and mature.
  black: { studio: "UUJQxu3AfJfGXcYQ8nSu", standard: "EXAVITQu4vr4xnSDxMaL" },
  // Ghalia: native Moroccan Darija, mixes in French. Matilda: warm alto.
  arabian: { studio: "ugVysa6SU3kBjf7zmeSV", standard: "XrExE9yKIg1WjnnlVkGX" },
};

export function voicesForLook(look?: string | null) {
  return Object.hasOwn(LOOK_VOICES, look ?? "") ? LOOK_VOICES[look as SignatureLookId] : LOOK_VOICES[DEFAULT_LOOK];
}
