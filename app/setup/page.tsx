"use client";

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
  const mr = lang === "mr";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!patientName.trim()) return;
    setBusy(true);
    const now = Date.now();
    await saveProfile({ id: "me", patientName: patientName.trim(), carerName: carerName.trim(), lang, level: 1, createdAt: now });
    if (starter) for (const w of starterWords(lang, now)) await saveWord(w);
    router.replace("/words?welcome=1");
  }

  return (
    <main className="wrap stack">
      <h1>{mr ? "सुरुवात करूया" : "शुरू करते हैं"}</h1>
      <p className="muted">
        {mr
          ? "हे सगळं फक्त या फोनवर साठवलं जातं. कोणतंही खातं लागत नाही."
          : "सारी जानकारी सिर्फ़ इसी फ़ोन में रहती है। कोई खाता नहीं चाहिए।"}{" "}
        <span lang="en">Everything stays on this phone. No account needed.</span>
      </p>
      <form className="card stack" onSubmit={submit}>
        <fieldset className="row" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend style={{ fontWeight: 600, marginBottom: 6 }}>भाषा · Language</legend>
          {(["hi", "mr"] as const).map((l) => (
            <button type="button" key={l} className={lang === l ? "primary" : ""} aria-pressed={lang === l} onClick={() => setLang(l)}>
              {l === "hi" ? "हिंदी" : "मराठी"}
            </button>
          ))}
        </fieldset>
        <div>
          <label htmlFor="patient">{mr ? "रुग्णाचं नाव" : "मरीज़ का नाम"}</label>
          <input id="patient" value={patientName} onChange={(e) => setPatient(e.target.value)} required autoComplete="off" />
        </div>
        <div>
          <label htmlFor="carer">{mr ? "तुमचं नाव (काळजी घेणारे)" : "आपका नाम (देखभाल करने वाले)"}</label>
          <input id="carer" value={carerName} onChange={(e) => setCarer(e.target.value)} autoComplete="off" />
        </div>
        <label className="row" style={{ fontWeight: 400 }}>
          <input type="checkbox" checked={starter} onChange={(e) => setStarter(e.target.checked)} style={{ width: 24, height: 24 }} />
          {mr ? "सुरुवातीचे 28 शब्द जोडा (चित्रांसह, 5 पातळ्या)" : "शुरुआती 28 शब्द जोड़ें (तस्वीरों के साथ, 5 स्तर)"}
        </label>
        <button className="primary big" disabled={busy || !patientName.trim()}>
          {mr ? "पुढे" : "आगे"}
        </button>
      </form>
    </main>
  );
}
