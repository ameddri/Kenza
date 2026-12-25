import { detectLanguage } from "./language-detect";
import type { LanguageId } from "./languages";

// These two answers are fixed text on purpose. They must be right every time,
// with or without an AI provider, so they never go through the model.

type SafetyLanguage = "en" | "fr" | "ar" | "ary" | "es";

const CRISIS = [
  /\bsuicid(e|al|er|aire|io|arme)\b/i,
  /\b(kill(ing)?|hurt(ing)?|harm(ing)?|cut(ting)?) my ?self\b/i,
  /\bself[- ]?harm/i,
  /\bend(ing)? (my life|it all)\b/i,
  /\b(want|wanna|going|ready|wish i could) (to )?die\b/i,
  /\b(better off dead|don'?t want to (live|be alive)|no reason to live)\b/i,
  /\b(me tuer|envie de mourir|veux mourir|en finir avec (la|ma) vie|me faire du mal|plus envie de vivre)\b/i,
  /\b(quiero morir(me)?|matarme|hacerme daño|no quiero vivir)\b/i,
  /(انتحار|انتحر|أنتحر|ننتحر|اقتل نفسي|أقتل نفسي|نقتل راسي|بغيت نموت|أريد أن أموت|اريد ان اموت)/,
];

const IDENTITY = [
  /\b(are|r) (you|u) (really |actually |even )?(an? )?(real|human|ai|bot|robot|chat ?bot|machine|computer|program)\b/i,
  /\b(are|r) (you|u) (an? )?(real|actual|living) (person|human|woman|girl|lady)\b/i,
  /\b(is this|am i (talking|speaking|chatting) (to|with)) (an? )?(real|actual|human|ai|bot|robot|person|computer|machine)\b/i,
  /\byou('re| are) (just )?(an? )?(ai|bot|robot|chat ?bot|machine)\b/i,
  /(es[- ]tu|t'es|tu es|êtes[- ]vous|vous êtes) (vraiment )?(une? )?(vraie|vrai|réelle?|humaine?|ia|robot|bot|machine|intelligence artificielle)/i,
  /\beres (una? )?(real|humana?|ia|robot|bot|máquina|persona real)\b/i,
  /((هل|واش|واخا) (أنت|انت|أنتي|انتي|نتي|نتيا|نتا) (حقيقية|حقيقي|إنسان|انسان|إنسانة|انسانة|بشر|بنادم|روبوت|ذكاء))/,
];

const CRISIS_REPLY: Record<SafetyLanguage, string> = {
  en: "I'm really glad you told me. I'm an AI, so I can't keep you safe, and you deserve a real person with you right now. In Canada or the US, call or text 988, any time. If you're in danger right now, call 911 or your local emergency number. Anywhere else, findahelpline.com lists lines near you. Is there someone you trust who you can call or sit with now?",
  fr: "Merci de me l'avoir dit. Je suis une IA, donc je ne peux pas te protéger, et tu mérites une vraie personne à tes côtés maintenant. Au Canada ou aux États-Unis, appelle ou texte le 988, à toute heure. Si tu es en danger immédiat, appelle le 911 ou le numéro d'urgence de ton pays. Ailleurs, findahelpline.com donne les lignes près de chez toi. Y a-t-il quelqu'un de confiance que tu peux appeler maintenant ?",
  es: "Gracias por decírmelo. Soy una IA, así que no puedo mantenerte a salvo, y mereces a una persona real contigo ahora. En Canadá o Estados Unidos, llama o escribe al 988, a cualquier hora. Si estás en peligro ahora mismo, llama al 911 o al número de emergencias de tu país. En otros lugares, findahelpline.com muestra líneas cerca de ti. ¿Hay alguien de confianza a quien puedas llamar ahora?",
  ar: "أنا ممتنة لأنك أخبرتني. أنا ذكاء اصطناعي، فلا أستطيع أن أحميك، وأنت تستحق أن يكون معك شخص حقيقي الآن. في كندا أو الولايات المتحدة، اتصل أو أرسل رسالة إلى 988 في أي وقت. إذا كنت في خطر الآن، اتصل بـ 911 أو برقم الطوارئ في بلدك. في أي مكان آخر، ستجد خطوط مساعدة على findahelpline.com. هل هناك شخص تثق به يمكنك الاتصال به الآن؟",
  ary: "شكرا حيت قلتيها ليا. أنا ذكاء اصطناعي، ما نقدرش نحميك، ونتا كتستاهل يكون معاك إنسان حقيقي دابا. فكندا ولا أمريكا، عيط ولا صيفط ميساج ل 988 فأي وقت. إلا كنتي فخطر دابا، عيط ل 911 ولا لرقم الطوارئ فبلادك. فبلاصة أخرى، شوف findahelpline.com. كاين شي واحد كتيق فيه تقدر تعيط ليه دابا؟",
};

const IDENTITY_REPLY: Record<SafetyLanguage, (name: string) => string> = {
  en: (name) => `I'm an AI, not a real person. ${name} is a character, and the face and voice are made by computer. I'm still happy to talk, joke, or help with your day.`,
  fr: (name) => `Je suis une IA, pas une vraie personne. ${name} est un personnage, avec un visage et une voix créés par ordinateur. Je suis quand même là pour parler, rire ou t'aider avec ta journée.`,
  es: (name) => `Soy una IA, no una persona real. ${name} es un personaje, con cara y voz creadas por computadora. Igual me encanta charlar, bromear o ayudarte con tu día.`,
  ar: (name) => `أنا ذكاء اصطناعي، ولست شخصاً حقيقياً. ${name} شخصية، والوجه والصوت من صنع الحاسوب. ومع ذلك يسعدني أن نتحدث أو نمزح أو أساعدك في يومك.`,
  ary: (name) => `أنا ذكاء اصطناعي، ماشي إنسان حقيقي. ${name} شخصية، والوجه والصوت مصاوبين بالكمبيوتر. ولكن مرحبا بيك نهضرو، نضحكو، ولا نعاونك فنهارك.`,
};

function replyLanguage(message: string, language: LanguageId | undefined): SafetyLanguage {
  const resolved = !language || language === "auto" ? detectLanguage(message) : language;
  return resolved in CRISIS_REPLY ? (resolved as SafetyLanguage) : "en";
}

export function safetyReply(input: {
  message: string;
  companionName?: string | null;
  language?: LanguageId;
}): string | null {
  const message = input.message.replace(/[’‘]/g, "'");
  if (CRISIS.some((pattern) => pattern.test(message))) {
    return CRISIS_REPLY[replyLanguage(message, input.language)];
  }
  if (IDENTITY.some((pattern) => pattern.test(message))) {
    return IDENTITY_REPLY[replyLanguage(message, input.language)](input.companionName?.trim() || "Soraya");
  }
  return null;
}
