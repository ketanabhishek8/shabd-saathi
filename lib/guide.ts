// Tips for the family member who practises with the patient. Based on Supported
// Conversation for Adults with Aphasia (Kagan 2001) and the dosage findings of the
// RELEASE Collaboration (Stroke 2022). Written for this app in plain words.

import type { Lang } from "./types";

type T = Record<Lang, string>;

export const GUIDE_TIPS: { title: T; body: T }[] = [
  {
    title: { hi: "समय दीजिए", mr: "वेळ द्या", en: "Give time" },
    body: {
      hi: "मदद करने से पहले कम से कम 10 सेकंड रुकिए। शब्द ढूँढने में समय लगता है।",
      mr: "मदत करण्यापूर्वी किमान 10 सेकंद थांबा. शब्द शोधायला वेळ लागतो.",
      en: "Wait at least 10 seconds before helping. Finding a word takes time.",
    },
  },
  {
    title: { hi: "शब्द पूरा मत कीजिए", mr: "शब्द पूर्ण करू नका", en: "Don't finish the word" },
    body: {
      hi: "उनके लिए शब्द मत बोलिए। ऐप धीरे-धीरे मदद देता है, पहले वाक्य, फिर पहली आवाज़।",
      mr: "त्यांच्यासाठी शब्द बोलू नका. ॲप हळूहळू मदत देतं, आधी वाक्य, मग पहिला आवाज.",
      en: "Don't say it for them. The app gives help in steps: the sentence first, then the first sound.",
    },
  },
  {
    title: { hi: "कोशिश की तारीफ़ कीजिए", mr: "प्रयत्नाचं कौतुक करा", en: "Praise the effort" },
    body: {
      hi: "सिर्फ़ सही जवाब पर नहीं, हर कोशिश पर हौसला बढ़ाइए।",
      mr: "फक्त बरोबर उत्तरावर नाही, प्रत्येक प्रयत्नावर प्रोत्साहन द्या.",
      en: "Encourage every attempt, not only the right answers.",
    },
  },
  {
    title: { hi: "बड़ों की तरह बात कीजिए", mr: "मोठ्यांसारखं बोला", en: "Talk to them as an adult" },
    body: {
      hi: "वे जानते हैं कि क्या कहना है, बस शब्द नहीं मिल रहा। बच्चों जैसी बात मत कीजिए।",
      mr: "त्यांना काय म्हणायचं ते माहीत आहे, फक्त शब्द सापडत नाही. लहान मुलासारखं बोलू नका.",
      en: "They know what they want to say; the word just won't come. Never talk down to them.",
    },
  },
  {
    title: { hi: "छोटा और नियमित", mr: "थोडं आणि नियमित", en: "Short and regular" },
    body: {
      hi: "एक बार में 10–15 मिनट काफ़ी है। हफ़्ते में 3–5 दिन अभ्यास कीजिए। थकान या उदासी दिखे तो रुक जाइए।",
      mr: "एका वेळी 10–15 मिनिटं पुरेशी. आठवड्यातून 3–5 दिवस सराव करा. थकवा किंवा उदासी दिसली तर थांबा.",
      en: "10–15 minutes at a time is enough. Practise on 3–5 days a week. Stop if they are tired or upset.",
    },
  },
  {
    title: { hi: "शांत जगह", mr: "शांत जागा", en: "A quiet place" },
    body: {
      hi: "टीवी बंद कीजिए, एक समय पर एक ही बात। इससे ऐप भी ठीक से सुन पाता है।",
      mr: "टीव्ही बंद करा, एका वेळी एकच गोष्ट. यामुळे ॲपलाही नीट ऐकू येतं.",
      en: "Turn the TV off and do one thing at a time. It also helps the app hear clearly.",
    },
  },
  {
    title: { hi: "बोलने के और तरीके", mr: "बोलण्याचे इतर मार्ग", en: "Other ways to talk" },
    body: {
      hi: "अभ्यास के बाहर इशारे, लिखना, तस्वीर दिखाना, सब चलता है। बात समझना ज़्यादा ज़रूरी है।",
      mr: "सरावाबाहेर हातवारे, लिहिणं, चित्र दाखवणं, सगळं चालतं. बोलणं समजणं जास्त महत्त्वाचं.",
      en: "Outside practice, gestures, writing and pointing at pictures all count. Being understood matters most.",
    },
  },
  {
    title: { hi: "थेरेपिस्ट से मिलते रहिए", mr: "थेरपिस्टकडे जात राहा", en: "Keep seeing a therapist" },
    body: {
      hi: "यह ऐप स्पीच थेरेपी की जगह नहीं है। हर हफ़्ते की रिपोर्ट अपने स्पीच थेरेपिस्ट को दिखाइए।",
      mr: "हे ॲप स्पीच थेरपीची जागा घेत नाही. दर आठवड्याचा अहवाल तुमच्या स्पीच थेरपिस्टना दाखवा.",
      en: "This app does not replace speech therapy. Show the weekly report to your speech therapist.",
    },
  },
];

/** Where families in India can find a qualified speech-language pathologist. */
export const FIND_THERAPIST: { name: T; url: string }[] = [
  {
    name: {
      hi: "इंडियन स्पीच एंड हियरिंग एसोसिएशन (ISHA)",
      mr: "इंडियन स्पीच अँड हिअरिंग असोसिएशन (ISHA)",
      en: "Indian Speech and Hearing Association (ISHA)",
    },
    url: "https://www.ishaindia.org.in/",
  },
  {
    name: {
      hi: "भारतीय पुनर्वास परिषद (RCI): पंजीकृत थेरेपिस्ट",
      mr: "भारतीय पुनर्वसन परिषद (RCI): नोंदणीकृत थेरपिस्ट",
      en: "Rehabilitation Council of India (RCI): registered professionals",
    },
    url: "https://rehabcouncil.nic.in/",
  },
  {
    name: {
      hi: "अखिल भारतीय वाक् एवं श्रवण संस्थान (AIISH), मैसूर",
      mr: "अखिल भारतीय वाचा व श्रवण संस्था (AIISH), म्हैसूर",
      en: "All India Institute of Speech and Hearing (AIISH), Mysuru",
    },
    url: "https://aiishmysore.in/",
  },
];

/** How long the app waits for an answer before offering help. */
export const WAIT_OPTIONS = [8, 15, 25] as const;
export const DEFAULT_WAIT = 8;
