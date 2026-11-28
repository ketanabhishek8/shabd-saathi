// Built-in starter words, written by us (not taken from any naming test).
// Pictures are OpenMoji (CC BY-SA 4.0, https://openmoji.org), stored in
// public/starter/<code>.svg. Families should add their own photos too:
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
  emoji?: string; // OpenMoji file code
  answersWanted?: number;
  hi: Side;
  mr: Side;
}

export const STARTER: StarterWord[] = [
  // Level 1: very common, short
  { key: "tea", level: 1, kind: "noun", category: "drink", emoji: "2615",
    hi: { text: "चाय", variants: ["चहा", "chai"], sentence: "सुबह गरम ___ पीते हैं" },
    mr: { text: "चहा", variants: ["चाय", "chai"], sentence: "सकाळी गरम ___ घेतात" } },
  { key: "water", level: 1, kind: "noun", category: "drink", emoji: "1F4A7",
    hi: { text: "पानी", variants: ["पाणी"], sentence: "प्यास लगी है, ___ दीजिए" },
    mr: { text: "पाणी", variants: ["पानी"], sentence: "तहान लागली, ___ द्या" } },
  { key: "milk", level: 1, kind: "noun", category: "drink", emoji: "1F95B",
    hi: { text: "दूध", sentence: "गाय ___ देती है" },
    mr: { text: "दूध", sentence: "गाय ___ देते" } },
  { key: "medicine", level: 1, kind: "noun", category: "health", emoji: "1F48A",
    hi: { text: "दवाई", variants: ["दवा", "गोली", "tablet"], sentence: "रोज़ सुबह की ___ खानी है" },
    mr: { text: "गोळी", variants: ["औषध", "tablet"], sentence: "रोज सकाळची ___ घ्यायची" } },
  { key: "roti", level: 1, kind: "noun", category: "food", emoji: "1FAD3",
    hi: { text: "रोटी", variants: ["चपाती"], sentence: "दाल के साथ ___ खाते हैं" },
    mr: { text: "पोळी", variants: ["चपाती", "भाकरी"], sentence: "भाजीबरोबर ___ खातात" } },
  { key: "phone", level: 1, kind: "noun", category: "thing", emoji: "1F4F1",
    hi: { text: "फ़ोन", variants: ["मोबाइल", "mobile"], sentence: "बेटे से ___ पर बात करो" },
    mr: { text: "फोन", variants: ["मोबाईल", "mobile"], sentence: "मुलाशी ___वर बोला" } },

  // Level 2: everyday objects, two or three syllables
  { key: "glasses", level: 2, kind: "noun", category: "thing", emoji: "1F453",
    hi: { text: "चश्मा", variants: ["ऐनक"], sentence: "पढ़ने के लिए ___ लगाइए" },
    mr: { text: "चष्मा", sentence: "वाचायला ___ लावा" } },
  { key: "key", level: 2, kind: "noun", category: "thing", emoji: "1F511",
    hi: { text: "चाबी", variants: ["चाभी"], sentence: "ताला ___ से खुलता है" },
    mr: { text: "किल्ली", variants: ["चावी"], sentence: "कुलूप ___ने उघडतं" } },
  { key: "clock", level: 2, kind: "noun", category: "thing", emoji: "23F0",
    hi: { text: "घड़ी", sentence: "समय देखने के लिए ___ देखिए" },
    mr: { text: "घड्याळ", sentence: "वेळ बघायला ___ बघा" } },
  { key: "chair", level: 2, kind: "noun", category: "furniture", emoji: "1FA91",
    hi: { text: "कुर्सी", sentence: "बैठने के लिए ___ लाइए" },
    mr: { text: "खुर्ची", sentence: "बसायला ___ आणा" } },
  { key: "umbrella", level: 2, kind: "noun", category: "thing", emoji: "2602",
    hi: { text: "छाता", variants: ["छतरी"], sentence: "बारिश में ___ ले जाइए" },
    mr: { text: "छत्री", sentence: "पावसात ___ घ्या" } },
  { key: "soap", level: 2, kind: "noun", category: "bath", emoji: "1F9FC",
    hi: { text: "साबुन", sentence: "हाथ ___ से धोइए" },
    mr: { text: "साबण", sentence: "हात ___ने धुवा" } },
  { key: "banana", level: 2, kind: "noun", category: "fruit", emoji: "1F34C",
    hi: { text: "केला", sentence: "पीला, लंबा फल है ___" },
    mr: { text: "केळं", variants: ["केळ", "केळी"], sentence: "पिवळं, लांब फळ आहे ___" } },
  { key: "apple", level: 2, kind: "noun", category: "fruit", emoji: "1F34E",
    hi: { text: "सेब", sentence: "लाल, गोल फल है ___" },
    mr: { text: "सफरचंद", sentence: "लाल, गोल फळ आहे ___" } },

  // Level 3: longer or less common
  { key: "thermometer", level: 3, kind: "noun", category: "health", emoji: "1F321",
    hi: { text: "थर्मामीटर", sentence: "बुखार ___ से नापते हैं" },
    mr: { text: "थर्मामीटर", sentence: "ताप ___ने मोजतात" } },
  { key: "toothbrush", level: 3, kind: "noun", category: "bath", emoji: "1FAA5",
    hi: { text: "टूथब्रश", variants: ["ब्रश", "brush"], sentence: "दाँत ___ से साफ़ करते हैं" },
    mr: { text: "टूथब्रश", variants: ["ब्रश", "brush"], sentence: "दात ___ने घासतात" } },
  { key: "bucket", level: 3, kind: "noun", category: "bath", emoji: "1FAA3",
    hi: { text: "बाल्टी", sentence: "नहाने का पानी ___ में भरिए" },
    mr: { text: "बादली", sentence: "आंघोळीचं पाणी ___त भरा" } },
  { key: "pineapple", level: 3, kind: "noun", category: "fruit", emoji: "1F34D",
    hi: { text: "अनानास", sentence: "काँटेदार छिलके वाला फल है ___" },
    mr: { text: "अननस", sentence: "काटेरी सालीचं फळ आहे ___" } },
  { key: "bed", level: 3, kind: "noun", category: "furniture", emoji: "1F6CF",
    hi: { text: "पलंग", variants: ["बिस्तर"], sentence: "रात को ___ पर सोते हैं" },
    mr: { text: "पलंग", variants: ["बिछाना"], sentence: "रात्री ___वर झोपतात" } },

  // Level 4: actions
  { key: "drink", level: 4, kind: "verb", category: "action", emoji: "1F964",
    hi: { text: "पीना", variants: ["पी", "पीते", "पी रहे", "पी रहा", "पी रही"], sentence: "गिलास से पानी ___" },
    mr: { text: "पिणे", variants: ["पितो", "पिते", "पित आहे", "पी"], sentence: "ग्लासातून पाणी ___" } },
  { key: "sleep", level: 4, kind: "verb", category: "action", emoji: "1F6CC",
    hi: { text: "सोना", variants: ["सो", "सोते", "सो रहा", "सो रही"], sentence: "रात को बिस्तर पर ___" },
    mr: { text: "झोपणे", variants: ["झोप", "झोपला", "झोपली", "झोपतो"], sentence: "रात्री अंथरुणावर ___" } },
  { key: "bathe", level: 4, kind: "verb", category: "action", emoji: "1F6C0",
    hi: { text: "नहाना", variants: ["नहा", "नहा रहा", "नहा रही"], sentence: "सुबह गरम पानी से ___" },
    mr: { text: "आंघोळ", variants: ["आंघोळ करणे", "अंघोळ"], sentence: "सकाळी गरम पाण्याने ___" } },
  { key: "walk", level: 4, kind: "verb", category: "action", emoji: "1F6B6",
    hi: { text: "चलना", variants: ["चल", "चलते", "चल रहा", "चल रही"], sentence: "सुबह बगीचे में ___" },
    mr: { text: "चालणे", variants: ["चाल", "चालतो", "चालते", "चालत"], sentence: "सकाळी बागेत ___" } },
  { key: "write", level: 4, kind: "verb", category: "action", emoji: "270D",
    hi: { text: "लिखना", variants: ["लिख", "लिखते", "लिख रहा", "लिख रही"], sentence: "कलम से चिट्ठी ___" },
    mr: { text: "लिहिणे", variants: ["लिही", "लिहितो", "लिहिते", "लिहित"], sentence: "पेनाने पत्र ___" } },
  { key: "eat", level: 4, kind: "verb", category: "action", emoji: "1F37D",
    hi: { text: "खाना", variants: ["खा", "खाते", "खा रहे", "खा रहा"], sentence: "थाली में ___" },
    mr: { text: "जेवणे", variants: ["जेव", "जेवतो", "खाणे", "खातो"], sentence: "ताटात ___" } },

  // Level 5: naming from a category, no picture
  { key: "fruits", level: 5, kind: "category", category: "fruit", answersWanted: 3,
    hi: { text: "फल", variants: ["आम", "केला", "सेब", "अंगूर", "संतरा", "पपीता", "अनार", "चीकू", "अमरूद", "तरबूज"], sentence: "कोई तीन फल बताइए" },
    mr: { text: "फळं", variants: ["आंबा", "केळं", "सफरचंद", "द्राक्ष", "संत्रं", "पपई", "डाळिंब", "चिकू", "पेरू", "कलिंगड"], sentence: "कोणतीही तीन फळं सांगा" } },
  { key: "animals", level: 5, kind: "category", category: "animal", answersWanted: 3,
    hi: { text: "जानवर", variants: ["गाय", "कुत्ता", "बिल्ली", "घोड़ा", "बकरी", "शेर", "हाथी", "बंदर", "भैंस", "ऊँट"], sentence: "कोई तीन जानवर बताइए" },
    mr: { text: "प्राणी", variants: ["गाय", "कुत्रा", "मांजर", "घोडा", "शेळी", "सिंह", "हत्ती", "माकड", "म्हैस", "उंट"], sentence: "कोणतेही तीन प्राणी सांगा" } },
  { key: "vegetables", level: 5, kind: "category", category: "vegetable", answersWanted: 3,
    hi: { text: "सब्ज़ी", variants: ["आलू", "प्याज़", "टमाटर", "भिंडी", "गोभी", "बैंगन", "पालक", "मटर", "गाजर", "लौकी"], sentence: "कोई तीन सब्ज़ियाँ बताइए" },
    mr: { text: "भाज्या", variants: ["बटाटा", "कांदा", "टोमॅटो", "भेंडी", "कोबी", "वांगं", "पालक", "वाटाणा", "गाजर", "दुधी"], sentence: "कोणत्याही तीन भाज्या सांगा" } },
];

export const STARTER_EMOJI = STARTER.filter((s) => s.emoji).map((s) => s.emoji!);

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
      photo: s.emoji ? `/starter/${s.emoji}.svg` : undefined,
      answersWanted: s.answersWanted,
      createdAt: now + i,
    };
  });
}
