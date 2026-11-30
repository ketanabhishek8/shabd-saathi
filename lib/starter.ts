// Built-in starter words, written by us (not taken from any naming test).
// Pictures are photos from Pexels (Pexels License), stored in public/photos/<key>.webp
// and credited in public/photos/CREDITS.md. Families should add their own photos too:
// practice helps most with the words that matter to the person.

import type { Lang, Word, WordKind } from "./types";

interface Side {
  text: string;
  variants?: string[];
  sentence: string;
}

interface StarterWord {
  key: string;
  level: number;
  kind: WordKind;
  category: string;
  answersWanted?: number;
  hi: Side;
  mr: Side;
  en: Side;
}

export const STARTER: StarterWord[] = [
  // Level 1: very common, short
  { key: "tea", level: 1, kind: "noun", category: "drink",
    hi: { text: "चाय", variants: ["चहा", "chai"], sentence: "सुबह गरम ___ पीते हैं" },
    mr: { text: "चहा", variants: ["चाय", "chai"], sentence: "सकाळी गरम ___ घेतात" },
    en: { text: "tea", variants: ["chai", "cup of tea"], sentence: "In the morning we drink hot ___" } },
  { key: "water", level: 1, kind: "noun", category: "drink",
    hi: { text: "पानी", variants: ["पाणी"], sentence: "प्यास लगी है, ___ दीजिए" },
    mr: { text: "पाणी", variants: ["पानी"], sentence: "तहान लागली, ___ द्या" },
    en: { text: "water", variants: [], sentence: "I'm thirsty, please give me some ___" } },
  { key: "milk", level: 1, kind: "noun", category: "drink",
    hi: { text: "दूध", sentence: "गाय ___ देती है" },
    mr: { text: "दूध", sentence: "गाय ___ देते" },
    en: { text: "milk", variants: [], sentence: "The cow gives us ___" } },
  { key: "medicine", level: 1, kind: "noun", category: "health",
    hi: { text: "दवाई", variants: ["दवा", "गोली", "tablet"], sentence: "रोज़ सुबह की ___ खानी है" },
    mr: { text: "गोळी", variants: ["औषध", "tablet"], sentence: "रोज सकाळची ___ घ्यायची" },
    en: { text: "medicine", variants: ["tablet", "tablets", "pill", "pills", "medicines"], sentence: "Take your morning ___" } },
  { key: "roti", level: 1, kind: "noun", category: "food",
    hi: { text: "रोटी", variants: ["चपाती"], sentence: "दाल के साथ ___ खाते हैं" },
    mr: { text: "पोळी", variants: ["चपाती", "भाकरी"], sentence: "भाजीबरोबर ___ खातात" },
    en: { text: "roti", variants: ["chapati", "bread", "flatbread"], sentence: "We eat dal with ___" } },
  { key: "phone", level: 1, kind: "noun", category: "thing",
    hi: { text: "फ़ोन", variants: ["मोबाइल", "mobile"], sentence: "बेटे से ___ पर बात करो" },
    mr: { text: "फोन", variants: ["मोबाईल", "mobile"], sentence: "मुलाशी ___वर बोला" },
    en: { text: "phone", variants: ["mobile", "mobile phone"], sentence: "Talk to your son on the ___" } },

  // Level 2: everyday objects, two or three syllables
  { key: "glasses", level: 2, kind: "noun", category: "thing",
    hi: { text: "चश्मा", variants: ["ऐनक"], sentence: "पढ़ने के लिए ___ लगाइए" },
    mr: { text: "चष्मा", sentence: "वाचायला ___ लावा" },
    en: { text: "glasses", variants: ["spectacles", "specs"], sentence: "To read, put on your ___" } },
  { key: "key", level: 2, kind: "noun", category: "thing",
    hi: { text: "चाबी", variants: ["चाभी"], sentence: "ताला ___ से खुलता है" },
    mr: { text: "किल्ली", variants: ["चावी"], sentence: "कुलूप ___ने उघडतं" },
    en: { text: "key", variants: ["keys"], sentence: "The lock opens with a ___" } },
  { key: "clock", level: 2, kind: "noun", category: "thing",
    hi: { text: "घड़ी", sentence: "समय देखने के लिए ___ देखिए" },
    mr: { text: "घड्याळ", sentence: "वेळ बघायला ___ बघा" },
    en: { text: "clock", variants: ["alarm clock", "watch"], sentence: "To see the time, look at the ___" } },
  { key: "chair", level: 2, kind: "noun", category: "furniture",
    hi: { text: "कुर्सी", sentence: "बैठने के लिए ___ लाइए" },
    mr: { text: "खुर्ची", sentence: "बसायला ___ आणा" },
    en: { text: "chair", variants: [], sentence: "Bring a ___ to sit on" } },
  { key: "umbrella", level: 2, kind: "noun", category: "thing",
    hi: { text: "छाता", variants: ["छतरी"], sentence: "बारिश में ___ ले जाइए" },
    mr: { text: "छत्री", sentence: "पावसात ___ घ्या" },
    en: { text: "umbrella", variants: [], sentence: "Take an ___ when it rains" } },
  { key: "soap", level: 2, kind: "noun", category: "bath",
    hi: { text: "साबुन", sentence: "हाथ ___ से धोइए" },
    mr: { text: "साबण", sentence: "हात ___ने धुवा" },
    en: { text: "soap", variants: [], sentence: "Wash your hands with ___" } },
  { key: "banana", level: 2, kind: "noun", category: "fruit",
    hi: { text: "केला", sentence: "पीला, लंबा फल है ___" },
    mr: { text: "केळं", variants: ["केळ", "केळी"], sentence: "पिवळं, लांब फळ आहे ___" },
    en: { text: "banana", variants: ["bananas"], sentence: "A long yellow fruit is a ___" } },
  { key: "apple", level: 2, kind: "noun", category: "fruit",
    hi: { text: "सेब", sentence: "लाल, गोल फल है ___" },
    mr: { text: "सफरचंद", sentence: "लाल, गोल फळ आहे ___" },
    en: { text: "apple", variants: ["apples"], sentence: "A round red fruit is an ___" } },

  // Level 3: longer or less common
  { key: "thermometer", level: 3, kind: "noun", category: "health",
    hi: { text: "थर्मामीटर", variants: ["thermometer"], sentence: "बुखार ___ से नापते हैं" },
    mr: { text: "थर्मामीटर", variants: ["thermometer"], sentence: "ताप ___ने मोजतात" },
    en: { text: "thermometer", variants: [], sentence: "We check a fever with a ___" } },
  { key: "toothbrush", level: 3, kind: "noun", category: "bath",
    hi: { text: "टूथब्रश", variants: ["ब्रश", "brush", "toothbrush"], sentence: "दाँत ___ से साफ़ करते हैं" },
    mr: { text: "टूथब्रश", variants: ["ब्रश", "brush", "toothbrush"], sentence: "दात ___ने घासतात" },
    en: { text: "toothbrush", variants: ["brush", "tooth brush"], sentence: "We clean our teeth with a ___" } },
  { key: "bucket", level: 3, kind: "noun", category: "bath",
    hi: { text: "बाल्टी", sentence: "नहाने का पानी ___ में भरिए" },
    mr: { text: "बादली", sentence: "आंघोळीचं पाणी ___त भरा" },
    en: { text: "bucket", variants: [], sentence: "Fill the bath water in the ___" } },
  { key: "pineapple", level: 3, kind: "noun", category: "fruit",
    hi: { text: "अनानास", sentence: "काँटेदार छिलके वाला फल है ___" },
    mr: { text: "अननस", sentence: "काटेरी सालीचं फळ आहे ___" },
    en: { text: "pineapple", variants: [], sentence: "A spiky fruit with a crown is a ___" } },
  { key: "bed", level: 3, kind: "noun", category: "furniture",
    hi: { text: "पलंग", variants: ["बिस्तर"], sentence: "रात को ___ पर सोते हैं" },
    mr: { text: "पलंग", variants: ["बिछाना"], sentence: "रात्री ___वर झोपतात" },
    en: { text: "bed", variants: [], sentence: "At night we sleep on the ___" } },

  // Level 4: actions
  { key: "drink", level: 4, kind: "verb", category: "action",
    hi: { text: "पीना", variants: ["पी", "पीते", "पी रहे", "पी रहा", "पी रही"], sentence: "गिलास से पानी ___" },
    mr: { text: "पिणे", variants: ["पितो", "पिते", "पित आहे", "पी"], sentence: "ग्लासातून पाणी ___" },
    en: { text: "drinking", variants: ["drink", "drinks", "sipping"], sentence: "He is ___ water from a glass" } },
  { key: "sleep", level: 4, kind: "verb", category: "action",
    hi: { text: "सोना", variants: ["सो", "सोते", "सो रहा", "सो रही"], sentence: "रात को बिस्तर पर ___" },
    mr: { text: "झोपणे", variants: ["झोप", "झोपला", "झोपली", "झोपतो"], sentence: "रात्री अंथरुणावर ___" },
    en: { text: "sleeping", variants: ["sleep", "sleeps", "asleep"], sentence: "At night she is ___ in bed" } },
  { key: "bathe", level: 4, kind: "verb", category: "action",
    hi: { text: "नहाना", variants: ["नहा", "नहा रहा", "नहा रही"], sentence: "सुबह गरम पानी से ___" },
    mr: { text: "आंघोळ", variants: ["आंघोळ करणे", "अंघोळ"], sentence: "सकाळी गरम पाण्याने ___" },
    en: { text: "bathing", variants: ["bath", "taking a bath", "bathe", "washing"], sentence: "In the morning he is ___ with hot water" } },
  { key: "walk", level: 4, kind: "verb", category: "action",
    hi: { text: "चलना", variants: ["चल", "चलते", "चल रहा", "चल रही"], sentence: "सुबह बगीचे में ___" },
    mr: { text: "चालणे", variants: ["चाल", "चालतो", "चालते", "चालत"], sentence: "सकाळी बागेत ___" },
    en: { text: "walking", variants: ["walk", "walks"], sentence: "In the morning they are ___ in the park" } },
  { key: "write", level: 4, kind: "verb", category: "action",
    hi: { text: "लिखना", variants: ["लिख", "लिखते", "लिख रहा", "लिख रही"], sentence: "कलम से चिट्ठी ___" },
    mr: { text: "लिहिणे", variants: ["लिही", "लिहितो", "लिहिते", "लिहित"], sentence: "पेनाने पत्र ___" },
    en: { text: "writing", variants: ["write", "writes"], sentence: "She is ___ a letter with a pen" } },
  { key: "eat", level: 4, kind: "verb", category: "action",
    hi: { text: "खाना", variants: ["खा", "खाते", "खा रहे", "खा रहा"], sentence: "थाली में ___" },
    mr: { text: "जेवणे", variants: ["जेव", "जेवतो", "खाणे", "खातो"], sentence: "ताटात ___" },
    en: { text: "eating", variants: ["eat", "eats", "having food", "having lunch"], sentence: "He is ___ food from the plate" } },

  // Level 5: naming from a category, no picture
  { key: "fruits", level: 5, kind: "category", category: "fruit", answersWanted: 3,
    hi: { text: "फल", variants: ["आम", "केला", "सेब", "अंगूर", "संतरा", "पपीता", "अनार", "चीकू", "अमरूद", "तरबूज"], sentence: "कोई तीन फल बताइए" },
    mr: { text: "फळं", variants: ["आंबा", "केळं", "सफरचंद", "द्राक्ष", "संत्रं", "पपई", "डाळिंब", "चिकू", "पेरू", "कलिंगड"], sentence: "कोणतीही तीन फळं सांगा" },
    en: { text: "fruits", variants: ["mango", "banana", "apple", "grapes", "orange", "papaya", "pomegranate", "chikoo", "guava", "watermelon"], sentence: "Name any three fruits" } },
  { key: "animals", level: 5, kind: "category", category: "animal", answersWanted: 3,
    hi: { text: "जानवर", variants: ["गाय", "कुत्ता", "बिल्ली", "घोड़ा", "बकरी", "शेर", "हाथी", "बंदर", "भैंस", "ऊँट"], sentence: "कोई तीन जानवर बताइए" },
    mr: { text: "प्राणी", variants: ["गाय", "कुत्रा", "मांजर", "घोडा", "शेळी", "सिंह", "हत्ती", "माकड", "म्हैस", "उंट"], sentence: "कोणतेही तीन प्राणी सांगा" },
    en: { text: "animals", variants: ["cow", "dog", "cat", "horse", "goat", "lion", "elephant", "monkey", "buffalo", "camel"], sentence: "Name any three animals" } },
  { key: "vegetables", level: 5, kind: "category", category: "vegetable", answersWanted: 3,
    hi: { text: "सब्ज़ी", variants: ["आलू", "प्याज़", "टमाटर", "भिंडी", "गोभी", "बैंगन", "पालक", "मटर", "गाजर", "लौकी"], sentence: "कोई तीन सब्ज़ियाँ बताइए" },
    mr: { text: "भाज्या", variants: ["बटाटा", "कांदा", "टोमॅटो", "भेंडी", "कोबी", "वांगं", "पालक", "वाटाणा", "गाजर", "दुधी"], sentence: "कोणत्याही तीन भाज्या सांगा" },
    en: { text: "vegetables", variants: ["potato", "onion", "tomato", "okra", "bhindi", "cabbage", "cauliflower", "brinjal", "spinach", "peas", "carrot"], sentence: "Name any three vegetables" } },
];

/** Turns the starter list into Word records for the family's language. */
export function starterWords(lang: Lang, now: number): Word[] {
  return STARTER.map((s, i) => {
    const side = s[lang];
    return {
      id: `starter-${s.key}`,
      text: side.text,
      variants: side.variants ?? [],
      sentence: side.sentence,
      level: s.level,
      kind: s.kind,
      category: s.category,
      personal: false,
      photo: s.kind === "category" ? undefined : `/photos/${s.key}.webp`,
      answersWanted: s.answersWanted,
      createdAt: now + i,
    };
  });
}

/** Moves words saved by an early version (which used drawings in /starter/) to the photos. */
export function upgradedPhoto(word: Word): string | undefined {
  if (!word.id.startsWith("starter-") || !word.photo?.startsWith("/starter/")) return undefined;
  const key = word.id.slice("starter-".length);
  return STARTER.some((s) => s.key === key && s.kind !== "category") ? `/photos/${key}.webp` : undefined;
}

/** The starter key of a built-in word ("starter-tea" → "tea"), or null for the family's own words. */
function starterEntry(word: Word): StarterWord | undefined {
  if (!word.id.startsWith("starter-")) return undefined;
  const key = word.id.slice("starter-".length);
  return STARTER.find((s) => s.key === key);
}

/**
 * Converts built-in words to another language when the family switches language.
 * Progress is kept (same ids). A built-in word the family edited, and their own
 * words, stay exactly as they are.
 */
export function convertWords(words: Word[], from: Lang, to: Lang): Word[] {
  if (from === to) return [];
  const changed: Word[] = [];
  for (const w of words) {
    const s = starterEntry(w);
    if (!s || w.text !== s[from].text) continue; // the family's own or edited word: leave it
    const side = s[to];
    changed.push({ ...w, text: side.text, variants: side.variants ?? [], sentence: side.sentence });
  }
  return changed;
}

/**
 * For people who switch between languages: a built-in word also accepts its name
 * in the other chosen languages ("tea" for चाय). Category questions are left alone,
 * so "केला" and "banana" can't count as two different fruits.
 */
export function withOtherLanguages(word: Word, langs: Lang[] | undefined): Word {
  const s = starterEntry(word);
  if (!s || !langs?.length || word.kind === "category") return word;
  const extra = langs.flatMap((l) => [s[l].text, ...(s[l].variants ?? [])]);
  const variants = [...new Set([...word.variants, ...extra])].filter((v) => v !== word.text);
  return { ...word, variants };
}
