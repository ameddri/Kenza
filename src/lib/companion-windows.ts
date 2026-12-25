import {
  DEFAULT_COMPANION,
  isCompanionShape,
  isCompanionShade,
  isCompanionTone,
  nationalityById,
  type CompanionProfile,
} from "./companion-catalog";
import { newId } from "./crypto";
import { sql, sqlOne } from "./db";
import { isLanguageId, type LanguageId } from "./languages";
import { memberAddressName } from "./companion";
import { DEFAULT_LOOK, isSignatureLook } from "./portrait";
import type { CompanionWindow, Vibe } from "./types";
import { cleanName } from "./validate";

export const MAX_COMPANION_WINDOWS = 8;

const WINDOW_NAMES = ["Amira", "Leila", "Noor", "Camille", "Sofia", "Amina", "Elena", "Maya"];
const WINDOW_LOOKS = ["black", "arabian", "burgundy"] as const;
const WINDOW_NATIONS = ["moroccan", "italian", "japanese", "brazilian", "lebanese", "spanish", "indian", "kenyan"];
const VIBES = new Set<Vibe>(["warm", "playful", "deep", "hype"]);

type CompanionRow = {
  id: string;
  name: string;
  nationality: string;
  shape: string;
  shade: string;
  tone: string;
  look: string;
  language: string;
  vibe: string;
  nickname: string | null;
  voice_enabled: boolean | null;
  voice_speed: number | string | null;
  standing_notes: string | null;
};

export function normalizeCompanion(input: Partial<CompanionProfile> | null | undefined): CompanionProfile {
  const name = cleanName(input?.name) ?? DEFAULT_COMPANION.name;
  const nationality = input?.nationality && nationalityById(input.nationality) ? input.nationality : DEFAULT_COMPANION.nationality;
  const shape = input?.shape && isCompanionShape(input.shape) ? input.shape : DEFAULT_COMPANION.shape;
  const shade = input?.shade && isCompanionShade(input.shade) ? input.shade : DEFAULT_COMPANION.shade;
  const tone = input?.tone && isCompanionTone(input.tone) ? input.tone : DEFAULT_COMPANION.tone;
  const look = input?.look && isSignatureLook(input.look) ? input.look : DEFAULT_LOOK;
  return { name, nationality, shape, shade, tone, look };
}

function asVibe(value: string | null | undefined): Vibe {
  return value && VIBES.has(value as Vibe) ? (value as Vibe) : "warm";
}

function asLanguage(value: string | null | undefined): LanguageId {
  return value && isLanguageId(value) ? value : "auto";
}

function toWindow(row: CompanionRow, activeId: string | null): CompanionWindow {
  const profile = normalizeCompanion({
    name: row.name,
    nationality: row.nationality,
    shape: row.shape as CompanionProfile["shape"],
    shade: row.shade as CompanionProfile["shade"],
    tone: row.tone as CompanionProfile["tone"],
    look: row.look as CompanionProfile["look"],
  });
  return {
    ...profile,
    id: row.id,
    language: asLanguage(row.language),
    vibe: asVibe(row.vibe),
    active: row.id === activeId,
    nickname: row.nickname?.trim() ?? "",
    voiceEnabled: row.voice_enabled !== false,
    voiceSpeed: Math.min(1.4, Math.max(0.7, Number(row.voice_speed ?? 1) || 1)),
    standingNotes: row.standing_notes ?? "",
  } satisfies CompanionWindow;
}

async function syncUserFromWindow(userId: string, window: CompanionWindow) {
  await sql(
    `update users
     set active_companion_id = $1,
         companion_name = $2,
         companion_nationality = $3,
         companion_shape = $4,
         companion_shade = $5,
         companion_tone = $6,
         companion_look = $7,
         companion_language = $8,
         vibe = $9
     where id = $10`,
    [
      window.id,
      window.name,
      window.nationality,
      window.shape,
      window.shade,
      window.tone,
      window.look,
      window.language,
      window.vibe,
      userId,
    ],
  );
}

async function insertWelcome(userId: string, companionId: string, guestName: string, companionName: string) {
  const existing = await sqlOne<{ id: string }>(
    "select id from chat_messages where user_id = $1 and companion_id = $2 and room = 'lounge' limit 1",
    [userId, companionId],
  );
  if (existing) return;
  await sql(
    `insert into chat_messages (id, user_id, companion_id, sender, content, vibe)
     values ($1,$2,$3,'soraya',$4,'warm')`,
    [
      newId(),
      userId,
      companionId,
      `${memberAddressName(guestName, companionName) === "there" ? "Hey there" : `Hey ${memberAddressName(guestName, companionName)}`}. I saved you a seat. What's on your mind, or what are you in the mood for?`,
    ],
  );
}

export async function ensureCompanionWindows(userId: string): Promise<CompanionWindow[]> {
  const user = await sqlOne<{
    name: string;
    vibe: string;
    companion_name: string | null;
    companion_nationality: string | null;
    companion_shape: string | null;
    companion_shade: string | null;
    companion_tone: string | null;
    companion_look: string | null;
    companion_language: string | null;
    active_companion_id: string | null;
  }>(
    `select name, vibe, companion_name, companion_nationality, companion_shape, companion_shade,
            companion_tone, companion_look, companion_language, active_companion_id
     from users where id = $1`,
    [userId],
  );
  if (!user) return [];

  let rows = await sql<CompanionRow>(
    `select id, name, nationality, shape, shade, tone, look, language, vibe, nickname, voice_enabled, voice_speed, standing_notes
     from companions where user_id = $1 order by created_at asc`,
    [userId],
  );

  if (!rows.length) {
    const profile = normalizeCompanion({
      name: user.companion_name ?? DEFAULT_COMPANION.name,
      nationality: user.companion_nationality ?? DEFAULT_COMPANION.nationality,
      shape: (user.companion_shape as CompanionProfile["shape"] | null) ?? DEFAULT_COMPANION.shape,
      shade: (user.companion_shade as CompanionProfile["shade"] | null) ?? DEFAULT_COMPANION.shade,
      tone: (user.companion_tone as CompanionProfile["tone"] | null) ?? DEFAULT_COMPANION.tone,
      look: (user.companion_look as CompanionProfile["look"] | null) ?? DEFAULT_COMPANION.look,
    });
    const id = newId();
    await sql(
      `insert into companions (id, user_id, name, nationality, shape, shade, tone, look, language, vibe)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        id,
        userId,
        profile.name,
        profile.nationality,
        profile.shape,
        profile.shade,
        profile.tone,
        profile.look,
        asLanguage(user.companion_language),
        asVibe(user.vibe),
      ],
    );
    rows = await sql<CompanionRow>(
      `select id, name, nationality, shape, shade, tone, look, language, vibe, nickname, voice_enabled, voice_speed, standing_notes
       from companions where user_id = $1 order by created_at asc`,
      [userId],
    );
  }

  const activeId = rows.some((row) => row.id === user.active_companion_id)
    ? user.active_companion_id
    : rows[0]?.id ?? null;

  if (activeId) {
    await sql(
      `update chat_messages set companion_id = $1
       where user_id = $2 and companion_id is null`,
      [activeId, userId],
    );
  }

  const windows = rows.map((row) => toWindow(row, activeId));
  const active = windows.find((window) => window.active) ?? windows[0];
  if (active && (user.active_companion_id !== active.id || user.companion_name !== active.name || user.companion_look !== active.look)) {
    await syncUserFromWindow(userId, active);
  }
  return windows.map((window) => ({ ...window, active: window.id === active?.id }));
}

export async function listCompanionWindows(userId: string): Promise<CompanionWindow[]> {
  return ensureCompanionWindows(userId);
}

export async function loadCompanionWindow(userId: string, companionId?: string | null): Promise<CompanionWindow> {
  const windows = await ensureCompanionWindows(userId);
  const match = companionId ? windows.find((window) => window.id === companionId) : windows.find((window) => window.active);
  if (!match) throw new Error("That companion window is closed");
  return match;
}

export async function switchCompanionWindow(userId: string, companionId: string): Promise<CompanionWindow> {
  const window = await loadCompanionWindow(userId, companionId);
  await syncUserFromWindow(userId, { ...window, active: true });
  return { ...window, active: true };
}

export async function createCompanionWindow(userId: string): Promise<CompanionWindow> {
  const windows = await ensureCompanionWindows(userId);
  if (windows.length >= MAX_COMPANION_WINDOWS) {
    throw new Error("The lounge can hold eight companion windows");
  }
  const used = new Set(windows.map((window) => window.name.toLowerCase()));
  const name = WINDOW_NAMES.find((item) => !used.has(item.toLowerCase())) ?? `Companion ${windows.length + 1}`;
  const look = WINDOW_LOOKS[windows.length % WINDOW_LOOKS.length];
  const nationality = WINDOW_NATIONS[windows.length % WINDOW_NATIONS.length];
  const profile = normalizeCompanion({
    ...DEFAULT_COMPANION,
    name,
    look,
    nationality,
    tone: windows.length % 2 === 0 ? "playful" : "warm",
  });
  const id = newId();
  await sql(
    `insert into companions (id, user_id, name, nationality, shape, shade, tone, look, language, vibe)
     values ($1,$2,$3,$4,$5,$6,$7,$8,'auto','warm')`,
    [id, userId, profile.name, profile.nationality, profile.shape, profile.shade, profile.tone, profile.look],
  );
  const user = await sqlOne<{ name: string }>("select name from users where id = $1", [userId]);
  await insertWelcome(userId, id, user?.name || "you", profile.name);
  const created = await loadCompanionWindow(userId, id);
  await syncUserFromWindow(userId, { ...created, active: true });
  return { ...created, active: true };
}

export async function saveCompanionWindow(
  userId: string,
  companionId: string | null | undefined,
  input: Partial<CompanionProfile> & { language?: string; vibe?: string },
): Promise<CompanionWindow> {
  const current = await loadCompanionWindow(userId, companionId);
  const profile = normalizeCompanion({ ...current, ...input });
  if (!input.name && input.name !== undefined) throw new Error("Give your companion a name");
  const language = input.language !== undefined ? asLanguage(input.language) : current.language;
  const vibe = input.vibe !== undefined ? asVibe(input.vibe) : current.vibe;
  await sql(
    `update companions
     set name = $1, nationality = $2, shape = $3, shade = $4, tone = $5, look = $6,
         language = $7, vibe = $8, updated_at = now()
     where id = $9 and user_id = $10`,
    [profile.name, profile.nationality, profile.shape, profile.shade, profile.tone, profile.look, language, vibe, current.id, userId],
  );
  const saved = await loadCompanionWindow(userId, current.id);
  if (saved.active || current.active) await syncUserFromWindow(userId, { ...saved, active: true });
  return saved;
}

export async function loadCompanionMessages(
  userId: string,
  companionId: string,
  limit = 200,
  room: "lounge" | "parlor" = "lounge",
) {
  return sql<{
    id: string;
    sender: string;
    content: string;
    vibe: Vibe;
    created_at: string;
    card_kind: string | null;
    card_ref: string | null;
    card_title: string | null;
  }>(
    // Newest `limit` messages, returned oldest first.
    `select * from (
       select id, sender, content, vibe, created_at, card_kind, card_ref, card_title from chat_messages
       where user_id = $1 and companion_id = $2 and room = $4
       order by created_at desc limit $3
     ) recent order by created_at asc`,
    [userId, companionId, limit, room],
  );
}
