"use client";

import { useRef, useState } from "react";
import { saveMood } from "@/lib/db";
import { pick } from "@/lib/i18n";
import type { Mood } from "@/lib/mood";
import type { Lang } from "@/lib/types";

const OPTIONS: { mood: Mood; label: [string, string, string] }[] = [
  { mood: 3, label: ["अच्छे", "छान", "Good"] },
  { mood: 2, label: ["ठीक-ठाक", "ठीक", "Okay"] },
  { mood: 1, label: ["उदास / थके", "उदास / थकलेले", "Low or tired"] },
];

/** Drawn faces, so they look the same on every phone (emoji differ by brand). */
function Face({ mood }: { mood: Mood }) {
  const mouth = mood === 3 ? "M14 25 Q20 31 26 25" : mood === 2 ? "M14 27 H26" : "M14 29 Q20 23 26 29";
  return (
    <svg className="face" viewBox="0 0 40 40" width="44" height="44" aria-hidden>
      <circle cx="20" cy="20" r="18" fill="var(--marigold)" />
      <circle cx="14.5" cy="16" r="2.4" fill="var(--ink)" />
      <circle cx="25.5" cy="16" r="2.4" fill="var(--ink)" />
      <path d={mouth} fill="none" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** One question for the carer after each session. Answered once; after that it is locked. */
export function MoodCheck({ sessionId, initial, lang, onChange }: { sessionId: string; initial?: Mood; lang: Lang; onChange: (m: Mood) => void }) {
  const [mood, setMood] = useState<Mood | undefined>(initial);
  const [status, setStatus] = useState<"" | "saved" | "failed">(initial ? "saved" : "");
  const saving = useRef(false); // guards a quick double tap

  const locked = status === "saved";

  async function choose(m: Mood) {
    if (locked || saving.current) return;
    saving.current = true;
    setMood(m);
    try {
      await saveMood(sessionId, m);
      setStatus("saved");
      onChange(m);
    } catch {
      setMood(undefined);
      setStatus("failed");
    } finally {
      saving.current = false;
    }
  }

  const title = pick(lang, "अभ्यास के बाद वे कैसे लग रहे हैं?", "सरावानंतर ते कसे वाटतात?", "How do they seem after practice?");
  return (
    <section>
      <div className="rekha">
        <h2 id="mood-q">{title}</h2>
      </div>
      <div className="moods" role="radiogroup" aria-labelledby="mood-q">
        {OPTIONS.map((o) => (
          <button
            key={o.mood}
            type="button"
            role="radio"
            aria-checked={mood === o.mood}
            className="mood"
            disabled={locked && mood !== o.mood}
            aria-disabled={locked}
            onClick={() => choose(o.mood)}
          >
            <Face mood={o.mood} />
            <span>{pick(lang, ...o.label)}</span>
          </button>
        ))}
      </div>
      <p className="mood-status" aria-live="polite">
        {status === "saved" && (
          <>
            <span className="tick" aria-hidden>✓</span>
            {pick(lang, "सहेज लिया। धन्यवाद।", "जतन केलं. धन्यवाद.", "Saved. Thank you.")}
          </>
        )}
        {status === "failed" && pick(lang, "सहेजा नहीं जा सका। फिर से चुनें।", "जतन झालं नाही. पुन्हा निवडा.", "Couldn't save. Tap again.")}
      </p>
    </section>
  );
}
