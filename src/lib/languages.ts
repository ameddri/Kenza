export const LANGUAGES = [
  { id: "auto", label: "Auto-detect", native: "Auto-detect" },
  { id: "en", label: "English", native: "English" },
  { id: "ar", label: "Arabic", native: "العربية" },
  { id: "ary", label: "Moroccan Darija", native: "الدارجة" },
  { id: "fr", label: "French", native: "Français" },
  { id: "es", label: "Spanish", native: "Español" },
  { id: "pt", label: "Portuguese", native: "Português" },
  { id: "de", label: "German", native: "Deutsch" },
  { id: "it", label: "Italian", native: "Italiano" },
  { id: "tr", label: "Turkish", native: "Türkçe" },
  { id: "ru", label: "Russian", native: "Русский" },
  { id: "hi", label: "Hindi", native: "हिन्दी" },
  { id: "ur", label: "Urdu", native: "اردو" },
  { id: "zh", label: "Mandarin", native: "中文" },
  { id: "ja", label: "Japanese", native: "日本語" },
  { id: "ko", label: "Korean", native: "한국어" },
  { id: "tl", label: "Tagalog", native: "Tagalog" },
  { id: "sw", label: "Swahili", native: "Kiswahili" },
  { id: "nl", label: "Dutch", native: "Nederlands" },
  { id: "pl", label: "Polish", native: "Polski" },
  { id: "el", label: "Greek", native: "Ελληνικά" },
  { id: "he", label: "Hebrew", native: "עברית" },
  { id: "fa", label: "Persian", native: "فارسی" },
  { id: "bn", label: "Bengali", native: "বাংলা" },
  { id: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { id: "ta", label: "Tamil", native: "தமிழ்" },
  { id: "vi", label: "Vietnamese", native: "Tiếng Việt" },
  { id: "th", label: "Thai", native: "ไทย" },
  { id: "id", label: "Indonesian", native: "Bahasa Indonesia" },
  { id: "ms", label: "Malay", native: "Bahasa Melayu" },
  { id: "uk", label: "Ukrainian", native: "Українська" },
  { id: "ro", label: "Romanian", native: "Română" },
  { id: "sv", label: "Swedish", native: "Svenska" },
  { id: "am", label: "Amharic", native: "አማርኛ" },
  { id: "yo", label: "Yoruba", native: "Yorùbá" },
  { id: "ha", label: "Hausa", native: "Hausa" },
] as const;

export type LanguageId = (typeof LANGUAGES)[number]["id"];

export function isLanguageId(value: string): value is LanguageId {
  return LANGUAGES.some((item) => item.id === value);
}

export function languageById(id: string) {
  return LANGUAGES.find((item) => item.id === id);
}

// Models drift to formal Arabic, so this shows the difference instead of only naming it.
const DARIJA_RULE = `Language rule: Speak Moroccan Darija (الدارجة المغربية), the everyday street and home talk of Casablanca. Formal Arabic (الفصحى) is wrong here, even one word of it, and so are Egyptian, Gulf, and Levantine. If a phrase sounds like the news or a book, say it the way a Moroccan would to a friend.
Say: كيداير؟ / لاباس عليك؟ (not كيف حالك), شنو (not ماذا), علاش (not لماذا), كيفاش (not كيف), فين (not أين), واش (not هل), دابا (not الآن), بزاف (not جدا / كثيرا), بغيت (not أريد), خاصني (not يجب), كاين (not يوجد), حيت (not لأن), ديالي / ديالك (not لي / لك), مزيان / زوين (not جيد / جميل), غدا غادي نمشي (not سوف أذهب), كنهضر / كتدير (not أتكلم / تفعل), ما عرفتش / ماشي (not لا أعرف / ليس), هادشي (not هذا الأمر).
How it should sound:
- "عييت بزاف اليوم فالخدمة" → "مسكين، الله يعاونك. شنو اللي عيّاك، الخدمة ولا الناس؟"
- "شنو نطيب للعشا؟" → "دير طاجين ديال الدجاج بالزيتون، ساهل وبنين. ولا ما فيكش اللي يطيب؟ بيض ومطيشة وصافي."
- "صباح الخير" → "صباح النور! كي صبحتي؟ نعستي مزيان؟"
French words Moroccans normally mix in are welcome. Write in Arabic letters, unless the member writes Darija in Latin letters (like "labas, chno kadiri"), then do the same. If the member's latest message is clearly in another language, answer in that language.`;

export function languagePromptRule(language: LanguageId): string {
  if (language === "auto") {
    return "Language rule: Auto-detect. Reply in the same language the member just used. If they speak Moroccan Darija, in Arabic or Latin letters, answer in real Moroccan Darija, not formal Arabic. If the latest message mixes languages, follow the dominant one. If the language is unclear, continue in the language of the recent conversation, otherwise English.";
  }
  const item = languageById(language);
  if (language === "ary") {
    return DARIJA_RULE;
  }
  return `Language rule: Reply naturally in ${item?.label ?? "English"} (${item?.native ?? "English"}). Do not switch languages unless the member asks.`;
}

export function speechLang(language: LanguageId): string {
  const map: Record<LanguageId, string> = {
    auto: "en-US",
    en: "en-US",
    ar: "ar-SA",
    ary: "ar-MA",
    fr: "fr-FR",
    es: "es-ES",
    pt: "pt-BR",
    de: "de-DE",
    it: "it-IT",
    tr: "tr-TR",
    ru: "ru-RU",
    hi: "hi-IN",
    ur: "ur-PK",
    zh: "zh-CN",
    ja: "ja-JP",
    ko: "ko-KR",
    tl: "fil-PH",
    sw: "sw-KE",
    nl: "nl-NL",
    pl: "pl-PL",
    el: "el-GR",
    he: "he-IL",
    fa: "fa-IR",
    bn: "bn-BD",
    pa: "pa-IN",
    ta: "ta-IN",
    vi: "vi-VN",
    th: "th-TH",
    id: "id-ID",
    ms: "ms-MY",
    uk: "uk-UA",
    ro: "ro-RO",
    sv: "sv-SE",
    am: "am-ET",
    yo: "yo-NG",
    ha: "ha-NG",
  };
  return map[language];
}

export function isRtlLanguage(language: LanguageId): boolean {
  return language === "ar" || language === "ary" || language === "ur" || language === "he" || language === "fa";
}
