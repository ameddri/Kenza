import { detectLanguage } from "./language-detect";
import type { LanguageId } from "./languages";

// Said when no AI could answer. Plain and honest: an unrelated ready-made line reads as nonsense.
const OFFLINE: Partial<Record<LanguageId, string>> & { en: string } = {
  en: "I can't think straight right now, my connection dropped. Try me again in a minute.",
  ary: "سمح ليا، الكونيكسيون تقطعات عندي ومقدرتش نجاوبك دابا. عاود جرب من هنا شي دقيقة.",
  ar: "عذرًا، انقطع الاتصال عندي ولا أستطيع الرد الآن. جرّب مرة أخرى بعد دقيقة.",
  fr: "Désolée, ma connexion a coupé et je ne peux pas te répondre. Réessaie dans une minute.",
};
const LINES = new Set(Object.values(OFFLINE));

export function offlineReply(language: LanguageId, message: string): string {
  return OFFLINE[language === "auto" ? detectLanguage(message) : language] ?? OFFLINE.en;
}

export function isOfflineReply(text: string): boolean {
  return LINES.has(text.trim());
}
