export type UsageKind = "chat" | "voice" | "transcribe" | "plan" | "live";

// Per member, per UTC day. Voice counts characters spoken; the rest count requests (live = calls).
const LIMITS: Record<UsageKind, number> = { chat: 100, voice: 1500, transcribe: 40, plan: 10, live: 2 };

export const CHAT_LIMIT_MESSAGE =
  "That's all the messages for today. Your chat opens again at midnight UTC.";

export function dailyLimit(kind: UsageKind): number {
  return LIMITS[kind];
}
