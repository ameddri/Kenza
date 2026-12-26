import type { Tier } from "./types";

export type UsageKind = "chat" | "voice" | "transcribe" | "plan";

// Per member, per UTC day. Voice counts characters spoken; the rest count requests.
const LIMITS: Record<"founding" | "inner", Record<UsageKind, number>> = {
  founding: { chat: 100, voice: 2000, transcribe: 40, plan: 10 },
  inner: { chat: 200, voice: 4000, transcribe: 80, plan: 10 },
};

export const CHAT_LIMIT_MESSAGE =
  "That's all the messages for today. Your chat opens again at midnight UTC.";

export function dailyLimit(tier: Tier, kind: UsageKind): number {
  return LIMITS[tier === "inner" ? "inner" : "founding"][kind];
}
