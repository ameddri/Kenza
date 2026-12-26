import type { LanguageId } from "./languages";

const DARIJA_ARABIC = /(واش|ديال|بزاف|دابا|كيداير|شنو|مزيان|بغيت|واخا|زعما|حيت|علاش|لاباس|كيدايرة|كيفاش|شكون|شحال|كنبغي|عافاك|توحشت)/;
// Short words that also sit inside formal Arabic ones, so they only count standing alone.
const DARIJA_WORDS = new Set(["فين", "ماشي", "راني", "راك", "نتي", "نتا", "هاد", "كاين", "خويا", "ختي"]);
const DARIJA_LATIN = /\b(wach|dyal|bzaf|daba|chno|mzyan|bghit|wakha|labas|kif dayr|kidayr|kidayra|kidaira|kifach|chkoun|chhal|3lach|3afak|bghitek|bghiti|twahchtek|dyali|dyalek|mzyana|zwina|wa5a|chnou|chnahuwa|smiytek|smitek|ghadi|kayn|khoya|rani|kanbghik|hchouma)\b/i;

export function detectLanguage(text: string): Exclude<LanguageId, "auto"> {
  const value = text.trim();
  if (!value) return "en";

  if (/[\u3040-\u30ff]/.test(value)) return "ja";
  if (/[\uac00-\ud7af]/.test(value)) return "ko";
  if (/[\u4e00-\u9fff]/.test(value)) return "zh";
  if (/[\u0900-\u097f]/.test(value)) return "hi";
  if (/[\u0980-\u09ff]/.test(value)) return "bn";
  if (/[\u0a00-\u0a7f]/.test(value)) return "pa";
  if (/[\u0b80-\u0bff]/.test(value)) return "ta";
  if (/[\u0e00-\u0e7f]/.test(value)) return "th";
  if (/[\u1200-\u137f]/.test(value)) return "am";
  if (/[\u0590-\u05ff]/.test(value)) return "he";
  if (/[\u0370-\u03ff]/.test(value)) return "el";

  if (/[\u0600-\u06ff]/.test(value)) {
    if (DARIJA_ARABIC.test(value) || value.split(/[^\u0621-\u064a]+/).some((word) => DARIJA_WORDS.has(word))) return "ary";
    if (/[ےںٹڈڑھ]/.test(value)) return "ur";
    if (/[پچژگکی]/.test(value) && !/[ةى]/.test(value)) return "fa";
    return "ar";
  }

  if (/[\u0400-\u04ff]/.test(value)) {
    if (/[іїєґІЇЄҐ]/.test(value)) return "uk";
    return "ru";
  }

  const lower = value.toLowerCase();
  if (DARIJA_LATIN.test(lower)) return "ary";

  const scores: { id: Exclude<LanguageId, "auto">; words: string[] }[] = [
    { id: "fr", words: ["bonjour", "merci", "comment", "oui", "avec", "pour", "je", "tu", "vous", "salut", "ça", "très"] },
    { id: "es", words: ["hola", "gracias", "cómo", "como", "qué", "por", "para", "estoy", "buenos", "buenas"] },
    { id: "pt", words: ["olá", "obrigado", "obrigada", "você", "voce", "não", "nao", "como", "estou", "bom dia"] },
    { id: "de", words: ["hallo", "danke", "bitte", "ich", "und", "nicht", "wie", "guten", "schön"] },
    { id: "it", words: ["ciao", "grazie", "come", "sono", "perché", "buongiorno", "prego"] },
    { id: "tr", words: ["merhaba", "teşekkür", "nasıl", "evet", "ben", "çok", "günaydın"] },
    { id: "nl", words: ["hallo", "dank", "alsjeblieft", "hoe", "goedemorgen", "ik"] },
    { id: "pl", words: ["cześć", "dziękuję", "jak", "dzień", "dobry", "proszę"] },
    { id: "tl", words: ["kumusta", "salamat", "ako", "ikaw", "musta", "po"] },
    { id: "sw", words: ["habari", "asante", "jambo", "sawa", "tafadhali", "nzuri"] },
    { id: "vi", words: ["xin chào", "cảm ơn", "không", "tôi", "bạn", "được"] },
    { id: "id", words: ["halo", "terima kasih", "apa", "saya", "kamu", "selamat"] },
    { id: "ms", words: ["helo", "terima kasih", "apa khabar", "saya", "awak"] },
    { id: "ro", words: ["bună", "mulțumesc", "cum", "sunt", "te rog"] },
    { id: "sv", words: ["hej", "tack", "hur", "jag", "god morgon"] },
    { id: "yo", words: ["bawo", "e se", "pele", "mo", "o se"] },
    { id: "ha", words: ["sannu", "na gode", "yaya", "ina kwana"] },
  ];

  let best: Exclude<LanguageId, "auto"> = "en";
  let bestScore = 0;
  for (const entry of scores) {
    const score = entry.words.reduce((sum, word) => sum + (hasPhrase(lower, word) ? 1 : 0), 0);
    if (score > bestScore) {
      best = entry.id;
      bestScore = score;
    }
  }
  return bestScore > 0 ? best : "en";
}

function hasPhrase(text: string, phrase: string): boolean {
  if (phrase.includes(" ")) return text.includes(phrase);
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`, "iu").test(text);
}
