// The Privacy Policy and Terms of Use, short and plain, in Hindi, Marathi and English.

import type { Lang } from "./types";

export const POLICY_DATE = { hi: "29 नवंबर 2026", mr: "29 नोव्हेंबर 2026", en: "29 November 2026" };
export const CONTACT_URL = "https://github.com/ketanabhishek8/shabd-saathi/issues";

type T = Record<Lang, string>;
export interface Section {
  id: string;
  title: T;
  body: T;
}

export const PRIVACY: Section[] = [
  {
    id: "short",
    title: { hi: "छोटे में", mr: "थोडक्यात", en: "In short" },
    body: {
      hi: "शब्द साथी में कोई खाता नहीं है और हमारा कोई सर्वर डेटाबेस नहीं है। आप जो भी डालते हैं, वह इसी फ़ोन के ब्राउज़र में रहता है। हम उसे देख नहीं सकते और किसी को नहीं देते। कोई विज्ञापन, ट्रैकिंग या कुकी नहीं।",
      mr: "शब्द साथीमध्ये कोणतेही खाते नाही आणि आमचा कोणताही सर्व्हर डेटाबेस नाही. तुम्ही जे काही टाकता ते याच फोनच्या ब्राउझरमध्ये राहते. आम्ही ते पाहू शकत नाही आणि कोणालाही देत नाही. जाहिराती, ट्रॅकिंग किंवा कुकी नाहीत.",
      en: "Shabd Saathi has no accounts and no server database. Everything you enter stays in this phone's browser. We can't see it and we don't share it. No ads, no tracking, no cookies.",
    },
  },
  {
    id: "stored",
    title: { hi: "इस फ़ोन पर क्या रहता है", mr: "या फोनवर काय राहते", en: "What is kept on this phone" },
    body: {
      hi: "मरीज़ और आपका नाम, आपकी जोड़ी फ़ोटो और रिकॉर्डिंग, और अभ्यास के नतीजे (कौन-सा शब्द, कितनी मदद लगी, और ऐप ने क्या सुना, लिखे शब्दों में)। ये सिर्फ़ अभ्यास और रिपोर्ट के लिए हैं।",
      mr: "रुग्णाचे आणि तुमचे नाव, तुम्ही जोडलेले फोटो आणि रेकॉर्डिंग, आणि सरावाचे निकाल (कोणता शब्द, किती मदत लागली, आणि ॲपने काय ऐकले, लिखित स्वरूपात). हे फक्त सराव आणि अहवालासाठी आहे.",
      en: "The patient's and your name, photos and recordings you add, and practice results (which word, how much help was needed, and what the app heard, as text). They're used only for practice and reports.",
    },
  },
  {
    id: "speech",
    title: { hi: "बोली पहचानना", mr: "बोलणे ओळखणे", en: "Speech recognition" },
    body: {
      hi: "अभ्यास में या बोलकर शब्द जोड़ते समय आवाज़ रिकॉर्ड या सहेजी नहीं जाती। फ़ोन का ब्राउज़र उसे पहचानता है: Chrome में यह Google की सेवा हो सकती है, जब तक फ़ोन पर ही पहचान उपलब्ध न हो। माइक की अनुमति न दें तो भी ऐप चलता है; तब देखभाल करने वाला बटन से जवाब दर्ज करता है।",
      mr: "सरावात किंवा बोलून शब्द जोडताना आवाज रेकॉर्ड किंवा जतन होत नाही. फोनचा ब्राउझर तो ओळखतो: Chrome मध्ये ही Google ची सेवा असू शकते, जोपर्यंत फोनवरच ओळख उपलब्ध नसेल. माइकची परवानगी न दिल्यासही ॲप चालते; मग काळजी घेणारे बटणाने उत्तर नोंदवतात.",
      en: "Speech during practice, or when you add a word by speaking, is not recorded or kept. Your browser recognises it: in Chrome that may be Google's service, unless on-device recognition is available. The app also works without microphone permission; the carer then marks answers with buttons.",
    },
  },
  {
    id: "delete",
    title: { hi: "डेटा मिटाना", mr: "डेटा पुसणे", en: "Deleting your data" },
    body: {
      hi: "प्रगति पेज पर 'सब मिटाकर नए सिरे से शुरू करें' से इस फ़ोन का सारा डेटा मिट जाता है। ब्राउज़र का साइट डेटा साफ़ करने से भी। कहीं और कॉपी नहीं है, इसलिए मिटाया हुआ वापस नहीं आता।",
      mr: "प्रगती पानावर 'सगळं पुसून नव्याने सुरू करा' ने या फोनवरचा सगळा डेटा पुसला जातो. ब्राउझरचा साइट डेटा साफ केल्यानेही. दुसरीकडे प्रत नाही, म्हणून पुसलेले परत मिळत नाही.",
      en: "'Erase everything and start over' on the Progress page deletes all data on this phone, and so does clearing the browser's site data. There's no other copy, so erased data can't be recovered.",
    },
  },
];

export const TERMS: Section[] = [
  {
    id: "what",
    title: { hi: "यह क्या है", mr: "हे काय आहे", en: "What this is" },
    body: {
      hi: "शब्द साथी स्ट्रोक के बाद घर पर शब्द-अभ्यास का एक मुफ़्त प्रोटोटाइप है। यह चिकित्सा उपकरण नहीं है: यह जाँच, निदान या इलाज नहीं करता और स्पीच थेरेपिस्ट की जगह नहीं लेता।",
      mr: "शब्द साथी हा स्ट्रोकनंतर घरी शब्द-सरावाचा मोफत प्रोटोटाइप आहे. हे वैद्यकीय उपकरण नाही: हे तपासणी, निदान किंवा उपचार करत नाही आणि स्पीच थेरपिस्टची जागा घेत नाही.",
      en: "Shabd Saathi is a free prototype for word practice at home after a stroke. It is not a medical device: it does not test, diagnose or treat, and it does not replace a speech therapist.",
    },
  },
  {
    id: "safety",
    title: { hi: "सुरक्षा", mr: "सुरक्षा", en: "Safety" },
    body: {
      hi: "अगर अचानक बोलना और बिगड़ जाए, चेहरा टेढ़ा हो या हाथ-पैर में कमज़ोरी हो, तो यह नया स्ट्रोक हो सकता है: तुरंत 108 या 112 पर कॉल करें। अभ्यास से मरीज़ परेशान हों तो रुकें।",
      mr: "बोलणे अचानक बिघडले, चेहरा वाकडा झाला किंवा हात-पाय कमकुवत झाले, तर तो नवा स्ट्रोक असू शकतो: लगेच 108 किंवा 112 वर कॉल करा. सरावाने रुग्ण अस्वस्थ झाल्यास थांबा.",
      en: "If speech suddenly gets worse, the face droops, or an arm or leg is weak, it may be a new stroke: call 108 or 112 at once. If practice upsets the patient, stop.",
    },
  },
  {
    id: "limits",
    title: { hi: "सीमाएँ", mr: "मर्यादा", en: "Limits" },
    body: {
      hi: "बोली पहचानना गलत हो सकता है, इसलिए देखभाल करने वाला हमेशा ऐप का फ़ैसला बदल सकता है। रिपोर्ट के आँकड़े घर के अभ्यास का अनुमान हैं। ऐप 'जैसा है' दिया गया है, बिना किसी गारंटी के।",
      mr: "बोलणे ओळखणे चुकू शकते, म्हणून काळजी घेणारे ॲपचा निर्णय नेहमी बदलू शकतात. अहवालातील आकडे घरच्या सरावाचा अंदाज आहेत. ॲप 'जसे आहे तसे' दिले आहे, कोणत्याही हमीशिवाय.",
      en: "Speech recognition can be wrong, so the carer can always overrule the app. Report numbers are estimates from home practice. The app is provided as is, without guarantees.",
    },
  },
];
