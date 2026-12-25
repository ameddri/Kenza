import type { CompanionProfile } from "./companion-catalog";
import {
  loadCompanionWindow,
  normalizeCompanion,
  saveCompanionWindow,
} from "./companion-windows";
import { sql, sqlOne } from "./db";
import { isLanguageId, type LanguageId } from "./languages";
import { cleanName } from "./validate";

export { normalizeCompanion };

export async function loadCompanionProfile(userId: string): Promise<CompanionProfile> {
  const window = await loadCompanionWindow(userId);
  return {
    name: window.name,
    nationality: window.nationality,
    shape: window.shape,
    shade: window.shade,
    tone: window.tone,
    look: window.look,
  };
}

export async function loadCompanionLanguage(userId: string): Promise<LanguageId> {
  try {
    const window = await loadCompanionWindow(userId);
    return isLanguageId(window.language) ? window.language : "auto";
  } catch {
    const row = await sqlOne<{ companion_language: string | null }>(
      "select companion_language from users where id = $1",
      [userId],
    );
    return row?.companion_language && isLanguageId(row.companion_language) ? row.companion_language : "auto";
  }
}

export async function saveCompanionLanguage(userId: string, language: string): Promise<LanguageId> {
  const next = isLanguageId(language) ? language : "auto";
  const window = await loadCompanionWindow(userId);
  await saveCompanionWindow(userId, window.id, { ...window, language: next });
  await sql("update users set companion_language = $1 where id = $2", [next, userId]);
  return next;
}

export async function saveCompanionProfile(
  userId: string,
  input: Partial<CompanionProfile>,
  companionId?: string | null,
): Promise<CompanionProfile> {
  if (!cleanName(input.name)) throw new Error("Give your companion a name");
  const saved = await saveCompanionWindow(userId, companionId, input);
  return {
    name: saved.name,
    nationality: saved.nationality,
    shape: saved.shape,
    shade: saved.shade,
    tone: saved.tone,
    look: saved.look,
  };
}
