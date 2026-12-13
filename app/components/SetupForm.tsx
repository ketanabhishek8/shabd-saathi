"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { pick } from "@/lib/i18n";
import { keepData, saveProfile, saveWord } from "@/lib/db";
import { starterWords } from "@/lib/starter";
import type { Lang } from "@/lib/types";

/** The three lines that say how the app works; shown on Welcome and on /setup. */
export function setupSteps(lang: Lang): string[] {
  return [
      pick(lang, "घर के लोगों और रोज़ की चीज़ों की फ़ोटो जोड़िए", "घरच्या माणसांचे आणि रोजच्या वस्तूंचे फोटो जोडा", "Add photos of family and everyday things"),
      pick(lang, "मरीज़ फ़ोटो देखकर शब्द बोलते हैं, ज़रूरत हो तो मदद मिलती है", "रुग्ण फोटो पाहून शब्द बोलतात, गरज असेल तर मदत मिळते", "The patient says the word; help comes only if needed"),
      pick(lang, "हर अभ्यास के बाद आपको आसान रिपोर्ट मिलती है", "प्रत्येक सरावानंतर तुम्हाला सोपा अहवाल मिळतो", "After each session you get a simple report"),
  ];
}

/** The setup form, shared by the Welcome screen (inside its sheet) and the /setup page. */
export function SetupForm({ lang, setLang, flat }: { lang: Lang; setLang: (l: Lang) => void; flat?: boolean }) {
  const router = useRouter();
  const [patientName, setPatient] = useState("");
  const [carerName, setCarer] = useState("");
  const [starter, setStarter] = useState(true);
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [testing, setTesting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!patientName.trim() || !agreed) return;
    setBusy(true);
    const now = Date.now();
    await saveProfile({ id: "me", patientName: patientName.trim(), carerName: carerName.trim(), lang, level: 1, createdAt: now, consentAt: now });
    if (starter) for (const w of starterWords(lang, now)) await saveWord(w);
    void keepData(); // ask the browser not to clear this phone's practice history
    // Testing mode shows the demo day buttons (instrumentation-client.ts listens for this).
    if (testing) window.dispatchEvent(new CustomEvent("shabd:testing", { detail: true }));
    router.replace("/");
  }

  return (
    <>
      <form className={flat ? "setup-form flat" : "card setup-form"} onSubmit={submit}>
        <fieldset className="field">
          <legend>{pick(lang, "भाषा", "भाषा", "Language")}</legend>
          <div className="lang-options">
            {(["hi", "mr", "en"] as const).map((l) => (
              <button type="button" key={l} className="lang-option" aria-pressed={lang === l} onClick={() => setLang(l)}>
                <span className="glyph" aria-hidden>{l === "en" ? "Aa" : l === "mr" ? "ळ" : "अ"}</span>
                <span>{l === "hi" ? "हिंदी" : l === "mr" ? "मराठी" : "English"}</span>
              </button>
            ))}
          </div>
          <small>
            {pick(
              lang,
              "वह भाषा चुनिए जो वे स्ट्रोक से पहले सबसे ज़्यादा बोलते थे। दूसरी भाषा के शब्द भी सही माने जा सकते हैं।",
              "स्ट्रोकपूर्वी ते सर्वात जास्त जी भाषा बोलायचे ती निवडा. दुसऱ्या भाषेतले शब्दही बरोबर मानता येतात.",
              "Choose the language they spoke most before the stroke. Words in another language can still count as right.",
            )}
          </small>
        </fieldset>
        <div className="field">
          <label htmlFor="patient">{pick(lang, "मरीज़ का नाम", "रुग्णाचं नाव", "Patient's name")}</label>
          <input id="patient" maxLength={60} value={patientName} onChange={(e) => setPatient(e.target.value)} required autoComplete="off" placeholder={pick(lang, "जैसे: रमेश काका", "उदा. रमेश काका", "e.g. Ramesh")} />
        </div>
        <div className="field">
          <label htmlFor="carer">{pick(lang, "आपका नाम", "तुमचं नाव", "Your name")}</label>
          <input id="carer" maxLength={60} value={carerName} onChange={(e) => setCarer(e.target.value)} autoComplete="off" placeholder={pick(lang, "देखभाल करने वाले", "काळजी घेणारे", "The person helping")} />
        </div>
        <label className="check-row">
          <input type="checkbox" checked={starter} onChange={(e) => setStarter(e.target.checked)} />
          <span>
            <b>{pick(lang, "शुरुआती 53 शब्द जोड़ें", "सुरुवातीचे 53 शब्द जोडा", "Add 53 starter words")}</b>
            <small>{pick(lang, "तस्वीरों के साथ, 5 स्तर। बाद में अपने शब्द भी जोड़ सकते हैं।", "फोटोंसह, 5 पातळ्या. नंतर स्वतःचे शब्दही जोडता येतील.", "With photos, in 5 levels. You can add your own words later.")}</small>
          </span>
        </label>
        <label className="check-row">
          <input type="checkbox" checked={testing} onChange={(e) => setTesting(e.target.checked)} />
          <span>
            <b>{pick(lang, "टेस्टिंग मोड", "टेस्टिंग मोड", "Testing mode")}</b>
            <small>{pick(lang, "सिर्फ़ डेमो के लिए: कोने में दिन बदलने के बटन (−1, +1, +7) दिखते हैं।", "फक्त डेमोसाठी: कोपऱ्यात दिवस बदलण्याची बटणे (−1, +1, +7) दिसतात.", "For demos only: shows buttons in the corner to move the app's date (−1, +1, +7).")}</small>
          </span>
        </label>
        <label className="check-row consent">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} required />
          <span>
            <b>{pick(lang, "जानकारी के बारे में", "माहितीबद्दल", "About your data")}</b>
            <small>
              {pick(
                lang,
                "नाम, फ़ोटो, आवाज़ की रिकॉर्डिंग और अभ्यास के नतीजे सिर्फ़ इसी फ़ोन में रहेंगे, किसी सर्वर पर नहीं। Chrome में आवाज़ पहचानने के लिए आवाज़ Google को जा सकती है। आप कभी भी सब मिटा सकते हैं। मैं मरीज़ की ओर से इसके लिए सहमति देता/देती हूँ।",
                "नाव, फोटो, आवाजाचे रेकॉर्डिंग आणि सरावाचे निकाल फक्त या फोनवर राहतील, कोणत्याही सर्व्हरवर नाही. Chrome मध्ये आवाज ओळखण्यासाठी आवाज Google कडे जाऊ शकतो. तुम्ही कधीही सगळं पुसू शकता. मी रुग्णाच्या वतीने याला संमती देतो/देते.",
                "Names, photos, voice recordings and practice results stay only on this phone, not on any server. In Chrome, speech may be sent to Google to be recognised. You can erase everything at any time. I agree to this on the patient's behalf.",
              )}{" "}
              <a href="/privacy">{pick(lang, "गोपनीयता नीति", "गोपनीयता धोरण", "Privacy Policy")}</a>
              {" · "}
              <a href="/terms">{pick(lang, "उपयोग की शर्तें", "वापराच्या अटी", "Terms of Use")}</a>
            </small>
          </span>
        </label>
        <button className="primary big" disabled={busy || !patientName.trim() || !agreed}>
          {pick(lang, "शुरू करें", "सुरू करा", "Continue")}
        </button>
      </form>
      <p className="muted privacy">
        {pick(lang, "सारी जानकारी सिर्फ़ इसी फ़ोन में रहती है। कोई खाता नहीं चाहिए।", "हे सगळं फक्त या फोनवर साठवलं जातं. कोणतंही खातं लागत नाही.", "Everything stays on this phone. No account needed.")}
      </p>
    </>
  );
}
