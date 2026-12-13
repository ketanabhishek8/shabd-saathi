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
    // A recognizer often writes a lone "tea" as the letter "T" or as "tee"/"ti" (they sound the same).
    en: { text: "tea", variants: ["chai", "cup of tea", "t", "tee", "ti", "टी"], sentence: "In the morning we drink hot ___" } },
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

  { key: "rice", level: 1, kind: "noun", category: "food",
    hi: { text: "चावल", variants: ["भात", "rice"], sentence: "राजमा के साथ ___ खाते हैं" },
    mr: { text: "भात", variants: ["चावल", "rice"], sentence: "आमटीबरोबर ___ खातात" },
    en: { text: "rice", variants: [], sentence: "We eat rajma with ___" } },
  { key: "dal", level: 1, kind: "noun", category: "food",
    hi: { text: "दाल", variants: ["daal", "dal"], sentence: "रोटी के साथ पीली ___ खाते हैं" },
    mr: { text: "वरण", variants: ["डाळ", "आमटी", "दाल"], sentence: "भाताबरोबर गरम ___ घेतात" },
    en: { text: "dal", variants: ["daal", "lentils", "lentil soup"], sentence: "We eat rice with yellow ___" } },
  { key: "egg", level: 1, kind: "noun", category: "food",
    hi: { text: "अंडा", variants: ["अंडे", "egg"], sentence: "मुर्गी ___ देती है" },
    mr: { text: "अंडं", variants: ["अंडे", "अंडी", "अंडा", "egg"], sentence: "कोंबडी ___ देते" },
    en: { text: "egg", variants: ["eggs"], sentence: "The hen lays an ___" } },
  { key: "fan", level: 1, kind: "noun", category: "thing",
    hi: { text: "पंखा", variants: ["पंखे", "fan"], sentence: "गर्मी लगे तो ___ चलाइए" },
    mr: { text: "पंखा", variants: ["fan"], sentence: "उकडत असेल तर ___ लावा" },
    en: { text: "fan", variants: ["ceiling fan", "table fan"], sentence: "When it is hot, switch on the ___" } },
  { key: "salt", level: 1, kind: "noun", category: "food",
    hi: { text: "नमक", variants: ["salt"], sentence: "दाल में ___ कम है" },
    mr: { text: "मीठ", variants: ["salt"], sentence: "भाजीत ___ कमी आहे" },
    en: { text: "salt", variants: [], sentence: "There is too little ___ in the dal" } },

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

  { key: "spoon", level: 2, kind: "noun", category: "kitchen",
    hi: { text: "चम्मच", variants: ["चमचा", "spoon"], sentence: "खीर ___ से खाते हैं" },
    mr: { text: "चमचा", variants: ["चमचे", "spoon"], sentence: "खीर ___ने खातात" },
    en: { text: "spoon", variants: ["spoons"], sentence: "We eat kheer with a ___" } },
  { key: "comb", level: 2, kind: "noun", category: "bath",
    hi: { text: "कंघी", variants: ["कंघा", "comb"], sentence: "बाल ___ से बनाते हैं" },
    mr: { text: "कंगवा", variants: ["फणी", "comb"], sentence: "केस ___ने विंचरतात" },
    en: { text: "comb", variants: [], sentence: "We do our hair with a ___" } },
  { key: "towel", level: 2, kind: "noun", category: "bath",
    hi: { text: "तौलिया", variants: ["टॉवेल", "towel"], sentence: "नहाने के बाद ___ से पोंछिए" },
    mr: { text: "टॉवेल", variants: ["टॉवल", "पंचा", "towel"], sentence: "आंघोळीनंतर ___ने पुसा" },
    en: { text: "towel", variants: [], sentence: "After a bath, dry off with a ___" } },
  { key: "pillow", level: 2, kind: "noun", category: "furniture",
    hi: { text: "तकिया", variants: ["pillow"], sentence: "सोते समय सिर ___ पर रखते हैं" },
    mr: { text: "उशी", variants: ["pillow"], sentence: "झोपताना डोकं ___वर ठेवतात" },
    en: { text: "pillow", variants: ["pillows"], sentence: "At night your head rests on a ___" } },
  { key: "slippers", level: 2, kind: "noun", category: "thing",
    hi: { text: "चप्पल", variants: ["चप्पलें", "slippers"], sentence: "घर में ___ पहनिए" },
    mr: { text: "चप्पल", variants: ["slippers"], sentence: "घरात ___ घाला" },
    en: { text: "slippers", variants: ["slipper", "chappal", "chappals"], sentence: "Wear your ___ in the house" } },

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

  { key: "scissors", level: 3, kind: "noun", category: "thing",
    hi: { text: "कैंची", variants: ["scissors"], sentence: "कागज़ ___ से काटते हैं" },
    mr: { text: "कात्री", variants: ["scissors"], sentence: "कागद ___ने कापतात" },
    en: { text: "scissors", variants: ["scissor", "a pair of scissors"], sentence: "We cut paper with ___" } },
  { key: "wallet", level: 3, kind: "noun", category: "thing",
    hi: { text: "बटुआ", variants: ["पर्स", "wallet", "purse"], sentence: "पैसे ___ में रखते हैं" },
    mr: { text: "पाकीट", variants: ["पाकिट", "पर्स", "wallet"], sentence: "पैसे ___त ठेवतात" },
    en: { text: "wallet", variants: ["purse"], sentence: "We keep money in a ___" } },
  { key: "mirror", level: 3, kind: "noun", category: "furniture",
    hi: { text: "आईना", variants: ["शीशा", "mirror"], sentence: "बाल बनाते समय ___ देखते हैं" },
    mr: { text: "आरसा", variants: ["mirror"], sentence: "केस विंचरताना ___ बघतात" },
    en: { text: "mirror", variants: [], sentence: "We look in the ___ when we comb our hair" } },
  { key: "ladder", level: 3, kind: "noun", category: "thing",
    hi: { text: "सीढ़ी", variants: ["ladder"], sentence: "ऊपर चढ़ने के लिए ___ लगाइए" },
    mr: { text: "शिडी", variants: ["ladder"], sentence: "वर चढायला ___ लावा" },
    en: { text: "ladder", variants: [], sentence: "To climb up high, use a ___" } },
  { key: "calendar", level: 3, kind: "noun", category: "thing",
    hi: { text: "कैलेंडर", variants: ["calendar"], sentence: "आज की तारीख़ ___ में देखिए" },
    mr: { text: "कॅलेंडर", variants: ["दिनदर्शिका", "calendar"], sentence: "आजची तारीख ___वर बघा" },
    en: { text: "calendar", variants: [], sentence: "Look up today's date on the ___" } },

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

  { key: "read", level: 4, kind: "verb", category: "action",
    hi: { text: "पढ़ना", variants: ["पढ़", "पढ़ते", "पढ़ रहा", "पढ़ रही"], sentence: "चश्मा लगाकर अख़बार ___" },
    mr: { text: "वाचणे", variants: ["वाच", "वाचतो", "वाचते", "वाचत"], sentence: "चष्मा लावून पेपर ___" },
    en: { text: "reading", variants: ["read", "reads"], sentence: "He is ___ the newspaper" } },
  { key: "sit", level: 4, kind: "verb", category: "action",
    hi: { text: "बैठना", variants: ["बैठ", "बैठे", "बैठा", "बैठी"], sentence: "कुर्सी पर ___" },
    mr: { text: "बसणे", variants: ["बस", "बसला", "बसली", "बसतो"], sentence: "खुर्चीवर ___" },
    en: { text: "sitting", variants: ["sit", "sits", "seated"], sentence: "She is ___ on a chair" } },
  { key: "cut", level: 4, kind: "verb", category: "action",
    hi: { text: "काटना", variants: ["काट", "काटते", "काट रहा", "काट रही"], sentence: "चाकू से सब्ज़ी ___" },
    mr: { text: "कापणे", variants: ["काप", "कापतो", "कापते", "कापत"], sentence: "सुरीने भाजी ___" },
    en: { text: "cutting", variants: ["cut", "cuts", "chopping"], sentence: "He is ___ vegetables with a knife" } },
  { key: "laugh", level: 4, kind: "verb", category: "action",
    hi: { text: "हँसना", variants: ["हंसना", "हँस", "हँसते", "हँस रहा", "हँस रही"], sentence: "मज़ाक सुनकर ज़ोर से ___" },
    mr: { text: "हसणे", variants: ["हस", "हसतो", "हसते", "हसत"], sentence: "विनोद ऐकून मोठ्याने ___" },
    en: { text: "laughing", variants: ["laugh", "laughs"], sentence: "They are ___ at a joke" } },
  { key: "cook", level: 4, kind: "verb", category: "action",
    hi: { text: "पकाना", variants: ["पका", "पकाते", "पका रहा", "पका रही"], sentence: "रसोई में खाना ___" },
    mr: { text: "शिजवणे", variants: ["शिजव", "शिजवते", "स्वयंपाक"], sentence: "स्वयंपाकघरात जेवण ___" },
    en: { text: "cooking", variants: ["cook", "cooks", "making food"], sentence: "She is ___ food in the kitchen" } },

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
  { key: "colours", level: 5, kind: "category", category: "colour", answersWanted: 3,
    hi: { text: "रंग", variants: ["लाल", "पीला", "हरा", "नीला", "काला", "सफ़ेद"], sentence: "कोई तीन रंग बताइए" },
    mr: { text: "रंग", variants: ["लाल", "पिवळा", "हिरवा", "निळा", "काळा", "पांढरा"], sentence: "कोणतेही तीन रंग सांगा" },
    en: { text: "colours", variants: ["red", "yellow", "green", "blue", "black", "white"], sentence: "Name any three colours" } },
  { key: "body", level: 5, kind: "category", category: "body", answersWanted: 3,
    hi: { text: "शरीर के अंग", variants: ["हाथ", "पैर", "आँख", "कान", "नाक", "सिर"], sentence: "शरीर के कोई तीन अंग बताइए" },
    mr: { text: "शरीराचे अवयव", variants: ["हात", "पाय", "डोळा", "कान", "नाक", "डोकं"], sentence: "शरीराचे कोणतेही तीन अवयव सांगा" },
    en: { text: "body parts", variants: ["hand", "leg", "eye", "ear", "nose", "head"], sentence: "Name any three parts of the body" } },
  { key: "clothes", level: 5, kind: "category", category: "clothes", answersWanted: 3,
    hi: { text: "कपड़े", variants: ["कुर्ता", "साड़ी", "कमीज़", "पैंट", "स्वेटर", "टोपी"], sentence: "कोई तीन कपड़े बताइए" },
    mr: { text: "कपडे", variants: ["सदरा", "साडी", "शर्ट", "पँट", "स्वेटर", "टोपी"], sentence: "कोणतेही तीन कपडे सांगा" },
    en: { text: "clothes", variants: ["shirt", "saree", "trousers", "kurta", "sweater", "cap"], sentence: "Name any three clothes" } },
  { key: "vehicles", level: 5, kind: "category", category: "vehicle", answersWanted: 3,
    hi: { text: "गाड़ियाँ", variants: ["कार", "बस", "ट्रेन", "साइकिल", "स्कूटर", "ऑटो"], sentence: "कोई तीन गाड़ियाँ बताइए" },
    mr: { text: "वाहनं", variants: ["गाडी", "बस", "रेल्वे", "सायकल", "स्कूटर", "रिक्षा"], sentence: "कोणतीही तीन वाहनं सांगा" },
    en: { text: "vehicles", variants: ["car", "bus", "train", "bicycle", "scooter", "auto"], sentence: "Name any three vehicles" } },
  { key: "kitchen", level: 5, kind: "category", category: "kitchen", answersWanted: 3,
    hi: { text: "रसोई की चीज़ें", variants: ["थाली", "कटोरी", "गिलास", "चाकू", "तवा", "कुकर"], sentence: "रसोई की कोई तीन चीज़ें बताइए" },
    mr: { text: "स्वयंपाकघरातल्या वस्तू", variants: ["ताट", "वाटी", "ग्लास", "सुरी", "तवा", "कुकर"], sentence: "स्वयंपाकघरातल्या कोणत्याही तीन वस्तू सांगा" },
    en: { text: "kitchen things", variants: ["plate", "bowl", "glass", "knife", "pan", "cooker"], sentence: "Name any three things in a kitchen" } },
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

/** Starter words added on 13 Dec 2026 (five per level). Families set up before then get them once. */
export const ADDED_DEC_2026 = [
  "rice", "dal", "egg", "fan", "salt", "spoon", "comb", "towel", "pillow", "slippers",
  "scissors", "wallet", "mirror", "ladder", "calendar", "read", "sit", "cut", "laugh", "cook",
  "colours", "body", "clothes", "vehicles", "kitchen",
];

/**
 * The newer starter words a family is missing, if they started with the built-in words.
 * A family that added only their own words gets nothing.
 */
export function missingStarterWords(words: Word[], lang: Lang, now: number): Word[] {
  if (!words.some((w) => w.id.startsWith("starter-"))) return [];
  const have = new Set(words.map((w) => w.id));
  return starterWords(lang, now).filter((w) => ADDED_DEC_2026.includes(w.id.slice("starter-".length)) && !have.has(w.id));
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
  if (!s || word.kind === "category") return word;
  // Words are saved at setup, so a built-in word that wasn't edited also gets spellings added
  // since then ("T" for "tea") from its own language.
  const own = (["hi", "mr", "en"] as const).filter((l) => s[l].text === word.text);
  const extra = [
    ...own.flatMap((l) => s[l].variants ?? []),
    ...(langs ?? []).flatMap((l) => [s[l].text, ...(s[l].variants ?? [])]),
  ];
  const variants = [...new Set([...word.variants, ...extra])].filter((v) => v !== word.text);
  if (variants.length === word.variants.length && variants.every((v) => word.variants.includes(v))) return word;
  return { ...word, variants };
}
