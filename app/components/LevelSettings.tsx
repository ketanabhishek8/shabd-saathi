"use client";

import { useState } from "react";
import { saveProfile } from "@/lib/db";
import { LEVELS } from "@/lib/levels";
import { pick } from "@/lib/i18n";
import type { Profile } from "@/lib/types";

/**
 * Who decides the level. Automatic: the app moves up or eases off from how many words were said
 * alone. Chosen: the carer or the speech therapist picks it, and the app keeps to it.
 * The order of the levels is this app's own structure, not a clinical sequence, so the person
 * who knows the patient can override it.
 */
export function LevelSettings({ profile, onSaved }: { profile: Profile; onSaved: (p: Profile) => void }) {
  const lang = profile.lang;
  const [manual, setManual] = useState(!!profile.levelLock);
  const [level, setLevel] = useState(profile.level);
  const [saved, setSaved] = useState(false);
  const changed = manual !== !!profile.levelLock || level !== profile.level;

  async function save() {
    const next: Profile = { ...profile, level, levelLock: manual };
    await saveProfile(next);
    onSaved(next);
    setSaved(true);
  }

  return (
    <div className="stack">
      <h2>{pick(lang, "अभ्यास का स्तर", "सरावाची पातळी", "Practice level")}</h2>
      <p className="muted">
        {pick(
          lang,
          "स्तरों का क्रम इस ऐप का अपना ढाँचा है, कोई प्रमाणित चिकित्सीय क्रम नहीं। हर व्यक्ति अलग होता है: किसी के लिए क्रिया वाले शब्द आसान हो सकते हैं। स्पीच थेरेपिस्ट या आप स्तर खुद चुन सकते हैं। मराठी में शब्दों का स्तर हिंदी के शब्द-प्रचलन आँकड़ों से लिया गया है।",
          "पातळ्यांचा क्रम या अॅपची स्वतःची रचना आहे, प्रमाणित वैद्यकीय क्रम नाही. प्रत्येक व्यक्ती वेगळी असते: कुणाला क्रियापदं सोपी वाटू शकतात. स्पीच थेरपिस्ट किंवा तुम्ही पातळी स्वतः निवडू शकता. मराठीत शब्दांची पातळी हिंदीच्या शब्द-वापर आकडेवारीवरून घेतली आहे.",
          "The order of the levels is this app's own structure, not a clinically validated sequence. People differ: for some, actions are easier than rarer objects. A speech therapist or you can choose the level. For Marathi, word levels come from Hindi word-frequency data.",
        )}
      </p>
      <div className="lang-options" role="radiogroup" aria-label={pick(lang, "स्तर कौन तय करे", "पातळी कोण ठरवेल", "Who sets the level")}>
        <button type="button" className="lang-option" aria-pressed={!manual} onClick={() => { setManual(false); setSaved(false); }}>
          <span>{pick(lang, "अपने आप", "आपोआप", "Automatic")}</span>
        </button>
        <button type="button" className="lang-option" aria-pressed={manual} onClick={() => { setManual(true); setSaved(false); }}>
          <span>{pick(lang, "मैं चुनूँगा", "मी निवडेन", "I choose")}</span>
        </button>
      </div>
      {manual && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8 }}>
          {LEVELS.map((l) => (
            <button type="button" key={l.id} className="lang-option" aria-pressed={level === l.id} style={{ textAlign: "left", width: "100%" }} onClick={() => { setLevel(l.id); setSaved(false); }}>
              <span><b>{l.id}. {l.name[lang]}</b><br /><small>{l.about[lang]}</small></span>
            </button>
          ))}
        </div>
      )}
      <button className="primary" disabled={!changed} onClick={() => void save()}>{pick(lang, "सहेजें", "जतन करा", "Save")}</button>
      {saved && <p className="muted" role="status">{pick(lang, "सहेज लिया।", "जतन केलं.", "Saved.")}</p>}
    </div>
  );
}
