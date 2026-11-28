"use client";

import { useState } from "react";
import { saveMood } from "@/lib/db";
import { pick } from "@/lib/i18n";
import type { Mood } from "@/lib/mood";
import type { Lang } from "@/lib/types";

const OPTIONS: { mood: Mood; face: string; label: [string, string, string] }[] = [
  { mood: 3, face: "🙂", label: ["अच्छे", "छान", "Good"] },
  { mood: 2, face: "😐", label: ["ठीक-ठाक", "ठीक", "Okay"] },
  { mood: 1, face: "😟", label: ["उदास / थके", "उदास / थकलेले", "Low or tired"] },
];

/** One question for the carer after each session. */
export function MoodCheck({ sessionId, initial, lang, onChange }: { sessionId: string; initial?: Mood; lang: Lang; onChange: (m: Mood) => void }) {
  const [mood, setMood] = useState<Mood | undefined>(initial);
  async function choose(m: Mood) {
    setMood(m);
    await saveMood(sessionId, m);
    onChange(m);
  }
  return (
    <section className="card stack">
      <h2>{pick(lang, "अभ्यास के बाद वे कैसे लग रहे हैं?", "सरावानंतर ते कसे वाटतात?", "How do they seem after practice?")}</h2>
      <div className="moods">
        {OPTIONS.map((o) => (
          <button key={o.mood} type="button" className="mood" aria-pressed={mood === o.mood} onClick={() => choose(o.mood)}>
            <span className="face" aria-hidden>{o.face}</span>
            <span>{pick(lang, ...o.label)}</span>
          </button>
        ))}
      </div>
      {mood !== undefined && (
        <small>{pick(lang, "सहेज लिया। धन्यवाद।", "जतन केलं. धन्यवाद.", "Saved. Thank you.")}</small>
      )}
    </section>
  );
}
