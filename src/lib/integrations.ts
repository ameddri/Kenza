import { resolveSecret } from "./founder-secrets";
import { geminiConnection } from "./gemini";

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export async function runtimeKeys() {
  const [xai, anthropic, openai, elevenlabs] = await Promise.all([
    resolveSecret("XAI_API_KEY"),
    resolveSecret("ANTHROPIC_API_KEY"),
    resolveSecret("OPENAI_API_KEY"),
    resolveSecret("ELEVENLABS_API_KEY"),
  ]);
  return { xai, anthropic, openai, elevenlabs };
}

export async function aiProvider(): Promise<"xai" | "anthropic" | "openai" | "gemini" | null> {
  const keys = await runtimeKeys();
  if (keys.xai) return "xai";
  if (keys.anthropic) return "anthropic";
  if (keys.openai) return "openai";
  if (await geminiConnection()) return "gemini";
  return null;
}

export async function ttsProvider(): Promise<"elevenlabs" | "openai" | null> {
  const keys = await runtimeKeys();
  if (keys.elevenlabs) return "elevenlabs";
  if (keys.openai) return "openai";
  return null;
}

export async function integrationStatus() {
  const [ai, tts] = await Promise.all([aiProvider(), ttsProvider()]);
  return {
    stripe: stripeConfigured() ? "connected" : "missing",
    ai: ai ?? "builtin",
    tts: tts ?? "browser",
  };
}
