import { DEFAULT_LOOK, type SignatureLookId } from "./portrait";

// "studio" voices come from the ElevenLabs library and need a paid ElevenLabs plan.
// "standard" voices are built in, so they are the fallback on the free plan.
export const LOOK_VOICES: Record<SignatureLookId, { studio: string; standard: string }> = {
  // Zoey: deep, slow, confident. Lily: velvety.
  burgundy: { studio: "ROkSP7oeR0SRS2aHJXMo", standard: "pFZP5JQG7iQjIQuC4Bku" },
  // The Velvet Voice: smooth and calm. Sarah: warm and mature.
  black: { studio: "hSIdqUQpJ3P5j491RTsh", standard: "EXAVITQu4vr4xnSDxMaL" },
  // Zineb: soft Moroccan voice. Matilda: warm alto.
  arabian: { studio: "OkvscQPiKDkzin6sa2HL", standard: "XrExE9yKIg1WjnnlVkGX" },
};

export function voicesForLook(look?: string | null) {
  return Object.hasOwn(LOOK_VOICES, look ?? "") ? LOOK_VOICES[look as SignatureLookId] : LOOK_VOICES[DEFAULT_LOOK];
}
