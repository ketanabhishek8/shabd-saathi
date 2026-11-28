"use client";

import { pick, t } from "@/lib/i18n";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveProfile, saveWord } from "@/lib/db";
import { starterWords } from "@/lib/starter";
import type { Lang } from "@/lib/types";

export default function Setup() {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("hi");
  const [patientName, setPatient] = useState("");
  const [carerName, setCarer] = useState("");
  const [starter, setStarter] = useState(true);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!patientName.trim()) return;
    setBusy(true);
    const now = Date.now();
    await saveProfile({ id: "me", patientName: patientName.trim(), carerName: carerName.trim(), lang, level: 1, createdAt: now });
    if (starter) for (const w of starterWords(lang, now)) await saveWord(w);
    router.replace("/words?welcome=1");
  }

  const steps = [
    pick(lang, "घर के लोगों और रोज़ की चीज़ों की फ़ोटो जोड़िए", "घरच्या माणसांचे आणि रोजच्या वस्तूंचे फोटो जोडा", "Add photos of family and everyday things"),
    pick(lang, "मरीज़ फ़ोटो देखकर शब्द बोलते हैं, ज़रूरत हो तो मदद मिलती है", "रुग्ण फोटो पाहून शब्द बोलतात, गरज असेल तर मदत मिळते", "The patient says the word; help comes only if needed"),
    pick(lang, "हर अभ्यास के बाद आपको आसान रिपोर्ट मिलती है", "प्रत्येक सरावानंतर तुम्हाला सोपा अहवाल मिळतो", "After each session you get a simple report"),
  ];

  return (
    <main className="wrap setup">
      <header className="setup-hero">
        <span className="brand-mark big" aria-hidden>
          <span><i /><i /><i /></span>
        </span>
        <h1>{lang === "en" ? "Shabd Saathi" : "शब्द साथी"}</h1>
        <p>{t("tagline", lang)}</p>
      </header>

      <ol className="how">
        {steps.map((s, i) => (
          <li key={i}>
            <span className="num">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>

      <form className="card setup-form" onSubmit={submit}>
        <fieldset className="field">
          <legend>{pick(lang, "भाषा", "भाषा", "Language")}</legend>
          <div className="lang-options">
            {(["hi", "mr", "en"] as const).map((l) => (
              <button type="button" key={l} className="lang-option" aria-pressed={lang === l} onClick={() => setLang(l)}>
                <span className="glyph">{l === "en" ? "Aa" : l === "mr" ? "ळ" : "अ"}</span>
                <span>{l === "hi" ? "हिंदी" : l === "mr" ? "मराठी" : "English"}</span>
              </button>
            ))}
          </div>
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
            <b>{pick(lang, "शुरुआती 28 शब्द जोड़ें", "सुरुवातीचे 28 शब्द जोडा", "Add 28 starter words")}</b>
            <small>{pick(lang, "तस्वीरों के साथ, 5 स्तर। बाद में अपने शब्द भी जोड़ सकते हैं।", "फोटोंसह, 5 पातळ्या. नंतर स्वतःचे शब्दही जोडता येतील.", "With photos, in 5 levels. You can add your own words later.")}</small>
          </span>
        </label>
        <button className="primary big" disabled={busy || !patientName.trim()}>
          {pick(lang, "शुरू करें", "सुरू करा", "Continue")}
        </button>
      </form>
      <p className="muted privacy">
        {pick(lang, "सारी जानकारी सिर्फ़ इसी फ़ोन में रहती है। कोई खाता नहीं चाहिए।", "हे सगळं फक्त या फोनवर साठवलं जातं. कोणतंही खातं लागत नाही.", "Everything stays on this phone. No account needed.")}
      </p>
    </main>
  );
}
