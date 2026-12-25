import type { LanguageId } from "./languages";

export type Tier = "none" | "founding" | "inner";
export type Role = "member" | "founder";
export type Vibe = "warm" | "playful" | "deep" | "hype";
export type TaskCategory = "work" | "life" | "selfcare" | "goals";
export type Slot = "morning" | "afternoon" | "evening";
export type GameId = "trivia" | "wyr" | "mystery";

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  tier: Tier;
  memberNumber: number | null;
  xp: number;
  streak: number;
  vibe: Vibe;
  isSample: boolean;
  subscriptionStatus: string | null;
  emailVerified: boolean;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  hasBillingAccount: boolean;
};

export type ChatMessage = {
  id: string;
  sender: "member" | "soraya";
  content: string;
  vibe: Vibe;
  createdAt: string;
  card?: {
    kind: "task" | "file";
    id: string;
    title: string;
  };
};

export type CompanionWindow = {
  id: string;
  name: string;
  nationality: string;
  shape: "petite" | "slim" | "athletic" | "curvy" | "hourglass" | "tall-runway" | "soft-classic";
  shade:
    | "fair-ivory"
    | "porcelain"
    | "warm-beige"
    | "golden-sand"
    | "mediterranean-olive"
    | "golden-honey"
    | "light-caramel"
    | "caramel"
    | "amber"
    | "rich-bronze"
    | "chestnut"
    | "deep-mahogany"
    | "deep-espresso"
    | "rich-ebony";
  tone: "warm" | "playful" | "deep" | "hype" | "elegant" | "bright";
  look: "burgundy" | "black" | "arabian";
  language: LanguageId;
  vibe: Vibe;
  active: boolean;
  nickname: string;
  voiceEnabled: boolean;
  voiceSpeed: number;
  standingNotes: string;
};

export type Task = {
  id: string;
  title: string;
  category: TaskCategory;
  isPriority: boolean;
  completed: boolean;
};

export type ScheduleBlock = {
  id: string;
  day: string;
  slot: Slot;
  title: string;
  completed: boolean;
};

export type Habit = {
  id: string;
  name: string;
  doneToday: boolean;
  streak: number;
};

export type MoodCheckin = {
  mood: string;
  energy: number;
};

export const FOUNDING_CAP = 500;

export const VIBES: { id: Vibe; label: string; hint: string }[] = [
  { id: "warm", label: "Warm & Caring", hint: "Soft company, like tea after a long day" },
  { id: "playful", label: "Playful & Witty", hint: "Banter, jokes, and a little mischief" },
  { id: "deep", label: "Deep & Romantic", hint: "Tender, attentive, and emotionally close" },
  { id: "hype", label: "Bold & Flirty", hint: "Charming confidence, always tasteful" },
];

export function isPaid(tier: string): boolean {
  return tier === "founding" || tier === "inner";
}

export function hasClubAccess(user: {
  role: string;
  tier: string;
  subscriptionStatus?: string | null;
}): boolean {
  if (user.role === "founder") return true;
  if (!isPaid(user.tier)) return false;
  return user.subscriptionStatus === "active" || user.subscriptionStatus === "trialing";
}

export function tierLabel(tier: string): string {
  if (tier === "inner") return "Inner Circle";
  if (tier === "founding") return "Founding Member";
  return "Guest";
}

export function formatMemberNumber(n: number | null): string {
  if (!n) return "—";
  return `#${String(n).padStart(3, "0")}`;
}

/** Whole days left before a trial ends (0 on the last day, null when there is no trial). */
export function trialDaysLeft(trialEndsAt: string | null | undefined, now = Date.now()): number | null {
  if (!trialEndsAt) return null;
  const end = new Date(trialEndsAt).getTime();
  if (Number.isNaN(end)) return null;
  return Math.max(0, Math.ceil((end - now) / 86_400_000));
}
