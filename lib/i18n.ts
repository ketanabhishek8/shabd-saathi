import type { Lang } from "./types";

const STRINGS = {
  appName: { hi: "शब्द साथी", mr: "शब्द साथी" },
  tagline: {
    hi: "लकवे (स्ट्रोक) के बाद शब्द वापस लाने का रोज़ का अभ्यास, घर पर",
    mr: "पक्षाघातानंतर (स्ट्रोक) शब्द परत आणण्याचा रोजचा सराव, घरी",
  },
  practice: { hi: "अभ्यास", mr: "सराव" },
  words: { hi: "शब्द", mr: "शब्द" },
  progress: { hi: "प्रगति", mr: "प्रगती" },
  start: { hi: "अभ्यास शुरू करें", mr: "सराव सुरू करा" },
  todayWords: { hi: "आज के शब्द", mr: "आजचे शब्द" },
  nothingDue: { hi: "आज के सारे शब्द हो गए। कल फिर मिलेंगे।", mr: "आजचे सगळे शब्द झाले. उद्या परत भेटू." },
  whatIsThis: { hi: "यह क्या है?", mr: "हे काय आहे?" },
  whatAction: { hi: "क्या हो रहा है?", mr: "काय चाललंय?" },
  listening: { hi: "सुन रहे हैं…", mr: "ऐकत आहोत…" },
  correct: { hi: "सही बोला", mr: "बरोबर" },
  notRight: { hi: "नहीं", mr: "नाही" },
  skip: { hi: "छोड़ें", mr: "सोडा" },
  wellDone: { hi: "बहुत बढ़िया!", mr: "छान!" },
  cue1: { hi: "वाक्य पूरा कीजिए", mr: "वाक्य पूर्ण करा" },
  cue2: { hi: "पहली आवाज़", mr: "पहिला आवाज" },
  cue3: { hi: "सुनिए और दोहराइए", mr: "ऐका आणि म्हणा" },
  carerOnly: {
    hi: "इस ब्राउज़र में आवाज़ पहचान नहीं है। सही/नहीं बटन से जवाब दर्ज करें।",
    mr: "या ब्राउझरमध्ये आवाज ओळख नाही. बरोबर/नाही बटणाने उत्तर नोंदवा.",
  },
  micDenied: {
    hi: "माइक की अनुमति नहीं मिली। सही/नहीं बटन से जवाब दर्ज करें।",
    mr: "माईकची परवानगी मिळाली नाही. बरोबर/नाही बटणाने उत्तर नोंदवा.",
  },
  endSession: { hi: "अभ्यास खत्म करें", mr: "सराव संपवा" },
  sessionDone: { hi: "आज का अभ्यास पूरा हुआ", mr: "आजचा सराव पूर्ण झाला" },
  level: { hi: "स्तर", mr: "पातळी" },
  addWord: { hi: "नया शब्द जोड़ें", mr: "नवीन शब्द जोडा" },
  save: { hi: "सहेजें", mr: "जतन करा" },
  delete: { hi: "हटाएँ", mr: "काढा" },
  photo: { hi: "फ़ोटो", mr: "फोटो" },
  word: { hi: "शब्द", mr: "शब्द" },
  variants: { hi: "और कैसे बोल सकते हैं (कॉमा से)", mr: "आणखी कसं म्हणू शकतात (स्वल्पविरामाने)" },
  sentence: { hi: "पूरा करने वाला वाक्य (शब्द की जगह ___)", mr: "पूर्ण करायचं वाक्य (शब्दाच्या जागी ___)" },
  recordWord: { hi: "अपनी आवाज़ में शब्द रिकॉर्ड करें", mr: "आपल्या आवाजात शब्द रेकॉर्ड करा" },
  recording: { hi: "रिकॉर्ड हो रहा है…", mr: "रेकॉर्ड होत आहे…" },
  report: { hi: "थेरेपिस्ट के लिए रिपोर्ट", mr: "थेरपिस्टसाठी अहवाल" },
  disclaimer: {
    hi: "यह अभ्यास का साधन है, इलाज या जाँच नहीं। स्पीच थेरेपिस्ट की सलाह के साथ इस्तेमाल करें।",
    mr: "हे सरावाचं साधन आहे, उपचार किंवा तपासणी नाही. स्पीच थेरपिस्टच्या सल्ल्याने वापरा.",
  },
} as const;

export type StringKey = keyof typeof STRINGS;

const EN: Record<StringKey, string> = {
  appName: "Shabd Saathi",
  tagline: "Daily practice at home to bring words back after a stroke",
  practice: "Practice",
  words: "Words",
  progress: "Progress",
  start: "Start practice",
  todayWords: "Today's words",
  nothingDue: "All of today's words are done. See you tomorrow.",
  whatIsThis: "What is this?",
  whatAction: "What is happening?",
  listening: "Listening…",
  correct: "Said it",
  notRight: "No",
  skip: "Skip",
  wellDone: "Well done!",
  cue1: "Finish the sentence",
  cue2: "First sound",
  cue3: "Listen and repeat",
  carerOnly: "This browser has no speech recognition. Mark each answer with the Said it / No buttons.",
  micDenied: "Microphone permission was not given. Mark each answer with the Said it / No buttons.",
  endSession: "End session",
  sessionDone: "Today's practice is done",
  level: "Level",
  addWord: "Add a word",
  save: "Save",
  delete: "Delete",
  photo: "Photo",
  word: "Word",
  variants: "Other ways to say it (comma separated)",
  sentence: "Sentence to complete (___ where the word goes)",
  recordWord: "Record the word in your own voice",
  recording: "Recording…",
  report: "Report for the therapist",
  disclaimer: "A practice tool, not a treatment or diagnosis. Use it with a speech therapist's advice.",
};

export function t(key: StringKey, lang: Lang): string {
  return lang === "en" ? EN[key] : STRINGS[key][lang];
}

/** Picks the text for the current language: pick(lang, hindi, marathi, english). */
export function pick(lang: Lang, hi: string, mr: string, en: string): string {
  return lang === "mr" ? mr : lang === "en" ? en : hi;
}

/** BCP-47 tag for dates, speech recognition and voices. */
export function langTag(lang: Lang): string {
  return lang === "mr" ? "mr-IN" : lang === "en" ? "en-IN" : "hi-IN";
}

/** Replaces "___" in a cue sentence with a visible blank. */
export function blank(sentence: string): string {
  return sentence.replace(/_{2,}/g, "……");
}
