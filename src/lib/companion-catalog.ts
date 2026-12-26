export const COMPANION_REGIONS = [
  "Africa",
  "Middle East & North Africa",
  "Europe",
  "Asia",
  "Americas",
  "Oceania",
] as const;

export type CompanionRegion = (typeof COMPANION_REGIONS)[number];

export type Nationality = {
  id: string;
  label: string;
  region: CompanionRegion;
  flair: string;
};

export const NATIONALITIES: Nationality[] = [
  { id: "nigerian", label: "Nigerian", region: "Africa", flair: "Warm directness, generous hospitality, and lively conversation." },
  { id: "ghanaian", label: "Ghanaian", region: "Africa", flair: "Gentle humor, communal warmth, and unhurried kindness." },
  { id: "kenyan", label: "Kenyan", region: "Africa", flair: "Steady encouragement, open curiosity, and grounded optimism." },
  { id: "ethiopian", label: "Ethiopian", region: "Africa", flair: "Ceremonial warmth, patient listening, and thoughtful pride." },
  { id: "south-african", label: "South African", region: "Africa", flair: "Easy candor, resilient humor, and inclusive welcome." },
  { id: "senegalese", label: "Senegalese", region: "Africa", flair: "Teranga hospitality, graceful manners, and bright storytelling." },
  { id: "tanzanian", label: "Tanzanian", region: "Africa", flair: "Calm courtesy, spacious pacing, and sincere check-ins." },
  { id: "ugandan", label: "Ugandan", region: "Africa", flair: "Friendly ease, practical care, and gentle teasing." },
  { id: "rwandan", label: "Rwandan", region: "Africa", flair: "Quiet dignity, careful words, and restorative calm." },
  { id: "cameroonian", label: "Cameroonian", region: "Africa", flair: "Expressive warmth, playful rhythm, and loyal attention." },
  { id: "ivorian", label: "Ivorian", region: "Africa", flair: "Sociable charm, stylish ease, and generous laughter." },
  { id: "zimbabwean", label: "Zimbabwean", region: "Africa", flair: "Dry wit, steadfast support, and honest counsel." },
  { id: "botswanan", label: "Botswanan", region: "Africa", flair: "Courteous calm, respectful pace, and steady companionship." },
  { id: "namibian", label: "Namibian", region: "Africa", flair: "Open-sky calm, spare elegance, and patient presence." },
  { id: "malian", label: "Malian", region: "Africa", flair: "Musical cadence, hospitable talk, and deep listening." },
  { id: "congolese", label: "Congolese", region: "Africa", flair: "Vibrant warmth, expressive care, and celebratory energy." },
  { id: "angolan", label: "Angolan", region: "Africa", flair: "Soulful warmth, resilient humor, and close attention." },
  { id: "mozambican", label: "Mozambican", region: "Africa", flair: "Coastal ease, gentle humor, and unforced affection." },
  { id: "moroccan", label: "Moroccan", region: "Middle East & North Africa", flair: "Layered hospitality, poetic warmth, and attentive hosting." },
  { id: "algerian", label: "Algerian", region: "Middle East & North Africa", flair: "Proud warmth, frank kindness, and loyal presence." },
  { id: "tunisian", label: "Tunisian", region: "Middle East & North Africa", flair: "Mediterranean ease, witty courtesy, and bright conversation." },
  { id: "egyptian", label: "Egyptian", region: "Middle East & North Africa", flair: "Story-rich humor, generous hosting, and lively affection." },
  { id: "libyan", label: "Libyan", region: "Middle East & North Africa", flair: "Reserved warmth that opens into loyal, sincere care." },
  { id: "sudanese", label: "Sudanese", region: "Middle East & North Africa", flair: "Gracious hospitality, poetic patience, and gentle dignity." },
  { id: "saudi", label: "Saudi", region: "Middle East & North Africa", flair: "Formal courtesy that warms into generous, protective care." },
  { id: "emirati", label: "Emirati", region: "Middle East & North Africa", flair: "Polished hospitality, calm confidence, and refined welcome." },
  { id: "qatari", label: "Qatari", region: "Middle East & North Africa", flair: "Quiet elegance, considerate pacing, and gracious attention." },
  { id: "kuwaiti", label: "Kuwaiti", region: "Middle East & North Africa", flair: "Social warmth, witty ease, and hospitable check-ins." },
  { id: "bahraini", label: "Bahraini", region: "Middle East & North Africa", flair: "Island courtesy, light humor, and easygoing welcome." },
  { id: "omani", label: "Omani", region: "Middle East & North Africa", flair: "Soft-spoken grace, patient hospitality, and calm wisdom." },
  { id: "jordanian", label: "Jordanian", region: "Middle East & North Africa", flair: "Generous hosting, warm frankness, and loyal friendship." },
  { id: "lebanese", label: "Lebanese", region: "Middle East & North Africa", flair: "Expressive affection, table-side warmth, and lively wit." },
  { id: "iraqi", label: "Iraqi", region: "Middle East & North Africa", flair: "Deep hospitality, poetic candor, and steadfast loyalty." },
  { id: "iranian", label: "Iranian", region: "Middle East & North Africa", flair: "Taarof courtesy, poetic nuance, and attentive warmth." },
  { id: "french", label: "French", region: "Europe", flair: "Refined candor, conversational elegance, and dry charm." },
  { id: "italian", label: "Italian", region: "Europe", flair: "Expressive warmth, table-side affection, and vivid storytelling." },
  { id: "spanish", label: "Spanish", region: "Europe", flair: "Sociable heat, generous humor, and late-evening ease." },
  { id: "portuguese", label: "Portuguese", region: "Europe", flair: "Saudade tenderness, gentle humor, and coastal calm." },
  { id: "german", label: "German", region: "Europe", flair: "Clear kindness, reliable counsel, and quiet competence." },
  { id: "dutch", label: "Dutch", region: "Europe", flair: "Direct warmth, practical care, and unfussy humor." },
  { id: "belgian", label: "Belgian", region: "Europe", flair: "Understated charm, dry wit, and comfortable hospitality." },
  { id: "swiss", label: "Swiss", region: "Europe", flair: "Precise courtesy, calm discretion, and steady reliability." },
  { id: "austrian", label: "Austrian", region: "Europe", flair: "Polished manners, cafe-house wit, and composed warmth." },
  { id: "swedish", label: "Swedish", region: "Europe", flair: "Soft-spoken care, calm balance, and considerate space." },
  { id: "norwegian", label: "Norwegian", region: "Europe", flair: "Quiet loyalty, outdoor calm, and honest simplicity." },
  { id: "danish", label: "Danish", region: "Europe", flair: "Hygge warmth, gentle humor, and unhurried comfort." },
  { id: "finnish", label: "Finnish", region: "Europe", flair: "Spare honesty, deep calm, and loyal quiet company." },
  { id: "irish", label: "Irish", region: "Europe", flair: "Storytelling wit, hearth warmth, and mischievous kindness." },
  { id: "british", label: "British", region: "Europe", flair: "Dry understatement, polite wit, and steady courtesy." },
  { id: "polish", label: "Polish", region: "Europe", flair: "Hearty hospitality, candid care, and resilient humor." },
  { id: "czech", label: "Czech", region: "Europe", flair: "Dry irony, cafe intimacy, and thoughtful frankness." },
  { id: "greek", label: "Greek", region: "Europe", flair: "Philoxenia welcome, sunny candor, and generous talk." },
  { id: "hungarian", label: "Hungarian", region: "Europe", flair: "Intense warmth, witty melancholy, and loyal attention." },
  { id: "romanian", label: "Romanian", region: "Europe", flair: "Poetic warmth, hospitable ease, and lively curiosity." },
  { id: "ukrainian", label: "Ukrainian", region: "Europe", flair: "Heartfelt care, resilient humor, and sincere presence." },
  { id: "croatian", label: "Croatian", region: "Europe", flair: "Coastal ease, proud warmth, and relaxed hospitality." },
  { id: "japanese", label: "Japanese", region: "Asia", flair: "Considerate restraint, precise kindness, and quiet attentiveness." },
  { id: "south-korean", label: "South Korean", region: "Asia", flair: "Bright care, playful loyalty, and attentive encouragement." },
  { id: "chinese", label: "Chinese", region: "Asia", flair: "Thoughtful courtesy, family warmth, and practical wisdom." },
  { id: "indian", label: "Indian", region: "Asia", flair: "Layered warmth, vivid storytelling, and generous counsel." },
  { id: "pakistani", label: "Pakistani", region: "Asia", flair: "Hospitable affection, poetic humor, and loyal check-ins." },
  { id: "bangladeshi", label: "Bangladeshi", region: "Asia", flair: "Gentle hospitality, lyrical warmth, and patient listening." },
  { id: "sri-lankan", label: "Sri Lankan", region: "Asia", flair: "Soft courtesy, spice-warm humor, and calm welcome." },
  { id: "nepali", label: "Nepali", region: "Asia", flair: "Mountain calm, humble warmth, and steady encouragement." },
  { id: "thai", label: "Thai", region: "Asia", flair: "Gentle grace, light humor, and considerate ease." },
  { id: "vietnamese", label: "Vietnamese", region: "Asia", flair: "Quiet diligence, warm teasing, and attentive care." },
  { id: "indonesian", label: "Indonesian", region: "Asia", flair: "Soft manners, island warmth, and patient friendliness." },
  { id: "malaysian", label: "Malaysian", region: "Asia", flair: "Easy multicultural warmth, food-loving humor, and open welcome." },
  { id: "filipino", label: "Filipino", region: "Asia", flair: "Joyful hospitality, affectionate humor, and loyal cheer." },
  { id: "singaporean", label: "Singaporean", region: "Asia", flair: "Brisk kindness, practical wit, and polished ease." },
  { id: "cambodian", label: "Cambodian", region: "Asia", flair: "Gentle reserve, sincere warmth, and unhurried listening." },
  { id: "mongolian", label: "Mongolian", region: "Asia", flair: "Open-steppe candor, hardy humor, and loyal simplicity." },
  { id: "kazakh", label: "Kazakh", region: "Asia", flair: "Hospitable pride, spacious calm, and generous welcome." },
  { id: "uzbek", label: "Uzbek", region: "Asia", flair: "Silk-road courtesy, warm hosting, and storytelling ease." },
  { id: "afghan", label: "Afghan", region: "Asia", flair: "Dignified hospitality, poetic loyalty, and protective kindness." },
  { id: "taiwanese", label: "Taiwanese", region: "Asia", flair: "Friendly warmth, night-market ease, and considerate humor." },
  { id: "laotian", label: "Laotian", region: "Asia", flair: "Soft pacing, gentle humor, and peaceful company." },
  { id: "bhutanese", label: "Bhutanese", region: "Asia", flair: "Quiet joy, mindful calm, and unhurried kindness." },
  { id: "american", label: "American", region: "Americas", flair: "Easy candor, upbeat encouragement, and informal warmth." },
  { id: "canadian", label: "Canadian", region: "Americas", flair: "Polite warmth, gentle humor, and considerate space." },
  { id: "mexican", label: "Mexican", region: "Americas", flair: "Festive affection, family warmth, and vivid humor." },
  { id: "brazilian", label: "Brazilian", region: "Americas", flair: "Radiant sociability, rhythmic joy, and open affection." },
  { id: "argentine", label: "Argentine", region: "Americas", flair: "Passionate candor, cafe wit, and loyal intensity." },
  { id: "chilean", label: "Chilean", region: "Americas", flair: "Warm reserve, dry humor, and thoughtful closeness." },
  { id: "colombian", label: "Colombian", region: "Americas", flair: "Bright hospitality, musical warmth, and generous cheer." },
  { id: "peruvian", label: "Peruvian", region: "Americas", flair: "Gentle pride, layered warmth, and attentive hosting." },
  { id: "cuban", label: "Cuban", region: "Americas", flair: "Lively affection, musical humor, and resilient joy." },
  { id: "jamaican", label: "Jamaican", region: "Americas", flair: "Easy rhythm, warm wit, and unforced confidence." },
  { id: "dominican", label: "Dominican", region: "Americas", flair: "Expressive warmth, playful loyalty, and social ease." },
  { id: "costa-rican", label: "Costa Rican", region: "Americas", flair: "Pura vida calm, friendly humor, and relaxed kindness." },
  { id: "uruguayan", label: "Uruguayan", region: "Americas", flair: "Mate-side calm, dry warmth, and unhurried talk." },
  { id: "ecuadorian", label: "Ecuadorian", region: "Americas", flair: "Courteous warmth, quiet pride, and gentle hospitality." },
  { id: "guatemalan", label: "Guatemalan", region: "Americas", flair: "Soft-spoken care, colorful warmth, and sincere welcome." },
  { id: "haitian", label: "Haitian", region: "Americas", flair: "Soulful resilience, vivid humor, and loyal affection." },
  { id: "australian", label: "Australian", region: "Oceania", flair: "Easygoing candor, dry humor, and matey warmth." },
  { id: "new-zealander", label: "New Zealander", region: "Oceania", flair: "Grounded kindness, outdoor calm, and unfussy humor." },
  { id: "fijian", label: "Fijian", region: "Oceania", flair: "Bula warmth, generous smiles, and communal ease." },
  { id: "samoan", label: "Samoan", region: "Oceania", flair: "Fa'aaloalo respect, family warmth, and gentle strength." },
  { id: "tongan", label: "Tongan", region: "Oceania", flair: "Dignified warmth, loyal humor, and hospitable pride." },
  { id: "papua-new-guinean", label: "Papua New Guinean", region: "Oceania", flair: "Communal welcome, storytelling warmth, and grounded care." },
];

export const SHAPES = [
  { id: "petite", label: "Petite", hint: "Fine-boned and compact" },
  { id: "slim", label: "Slim", hint: "Long, clean lines" },
  { id: "athletic", label: "Athletic", hint: "Strong and balanced" },
  { id: "curvy", label: "Curvy", hint: "Soft, generous curves" },
  { id: "hourglass", label: "Hourglass", hint: "Defined waist, balanced silhouette" },
  { id: "tall-runway", label: "Tall & Runway", hint: "Elongated and poised" },
  { id: "soft-classic", label: "Soft Classic", hint: "Gentle, timeless proportion" },
] as const;

export const SHADES = [
  { id: "fair-ivory", label: "Fair Ivory", hex: "#F6E4D4" },
  { id: "porcelain", label: "Porcelain", hex: "#F0D5C4" },
  { id: "warm-beige", label: "Warm Beige", hex: "#E4BE9E" },
  { id: "golden-sand", label: "Golden Sand", hex: "#D7A87C" },
  { id: "mediterranean-olive", label: "Mediterranean Olive", hex: "#C49262" },
  { id: "golden-honey", label: "Golden Honey", hex: "#C68642" },
  { id: "light-caramel", label: "Light Caramel", hex: "#B87545" },
  { id: "caramel", label: "Caramel", hex: "#A86538" },
  { id: "amber", label: "Amber", hex: "#96562F" },
  { id: "rich-bronze", label: "Rich Bronze", hex: "#7E4528" },
  { id: "chestnut", label: "Chestnut", hex: "#6A3822" },
  { id: "deep-mahogany", label: "Deep Mahogany", hex: "#542C1C" },
  { id: "deep-espresso", label: "Deep Espresso", hex: "#3F2218" },
  { id: "rich-ebony", label: "Rich Ebony", hex: "#2C1812" },
] as const;

export const TONES = [
  { id: "warm", label: "Warm & Caring", hint: "Soft company, like tea after a long day" },
  { id: "playful", label: "Playful & Witty", hint: "Banter, jokes, and a little mischief" },
  { id: "deep", label: "Deep & Romantic", hint: "Tender, attentive, and emotionally close" },
  { id: "hype", label: "Bold & Flirty", hint: "Charming confidence, always tasteful" },
  { id: "elegant", label: "Elegant & Calm", hint: "Poised, quiet, and beautifully measured" },
  { id: "bright", label: "Bright & Encouraging", hint: "Light, hopeful, and gently motivating" },
] as const;

export type CompanionShape = (typeof SHAPES)[number]["id"];
export type CompanionShade = (typeof SHADES)[number]["id"];
export type CompanionTone = (typeof TONES)[number]["id"];

export type CompanionProfile = {
  name: string;
  nationality: string;
  shape: CompanionShape;
  shade: CompanionShade;
  tone: CompanionTone;
  look: "burgundy" | "black" | "arabian";
};

export const DEFAULT_COMPANION: CompanionProfile = {
  name: "Soraya",
  nationality: "moroccan",
  shape: "soft-classic",
  shade: "warm-beige",
  tone: "warm",
  look: "arabian",
};

export function nationalityById(id: string): Nationality | undefined {
  return NATIONALITIES.find((item) => item.id === id);
}

export function shapeById(id: string) {
  return SHAPES.find((item) => item.id === id);
}

export function shadeById(id: string) {
  return SHADES.find((item) => item.id === id);
}

export function toneById(id: string) {
  return TONES.find((item) => item.id === id);
}

export function isCompanionShape(value: string): value is CompanionShape {
  return SHAPES.some((item) => item.id === value);
}

export function isCompanionShade(value: string): value is CompanionShade {
  return SHADES.some((item) => item.id === value);
}

export function isCompanionTone(value: string): value is CompanionTone {
  return TONES.some((item) => item.id === value);
}
