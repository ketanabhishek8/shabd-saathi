"use client";

import { useState } from "react";
import { saveProfile } from "@/lib/db";
import { pick } from "@/lib/i18n";
import type { Profile } from "@/lib/types";

/** Change the patient's and carer's names after setup. */
export function NameSettings({ profile, onSaved }: { profile: Profile; onSaved: (p: Profile) => void }) {
  const [patient, setPatient] = useState(profile.patientName);
  const [carer, setCarer] = useState(profile.carerName);
  const [saved, setSaved] = useState(false);
  const lang = profile.lang;
  const changed = patient.trim() !== profile.patientName || carer.trim() !== profile.carerName;

  async function save() {
    if (!patient.trim()) return;
    const next = { ...profile, patientName: patient.trim(), carerName: carer.trim() };
    await saveProfile(next);
    onSaved(next);
    setSaved(true);
  }

  return (
    <div className="stack">
      <div className="field">
        <label htmlFor="set-patient">{pick(lang, "मरीज़ का नाम", "रुग्णाचं नाव", "Patient's name")}</label>
        <input id="set-patient" maxLength={60} value={patient} autoComplete="off" onChange={(e) => { setPatient(e.target.value); setSaved(false); }} />
      </div>
      <div className="field">
        <label htmlFor="set-carer">{pick(lang, "आपका नाम", "तुमचं नाव", "Your name")}</label>
        <input id="set-carer" maxLength={60} value={carer} autoComplete="off" onChange={(e) => { setCarer(e.target.value); setSaved(false); }} />
      </div>
      <button className="primary" onClick={save} disabled={!changed || !patient.trim()}>
        {pick(lang, "नाम सहेजें", "नाव जतन करा", "Save names")}
      </button>
      {saved && !changed && <p className="voice-msg">✓ {pick(lang, "सहेज लिया", "जतन केलं", "Saved")}</p>}
    </div>
  );
}
