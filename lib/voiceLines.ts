// Every fixed line the app speaks, per language. The single source of truth for
// scripts/make-voice.py (through scripts/voice-lines.cjs) and for tests/voice.test.ts,
// which checks that each line has a clean clip.

import { STARTER } from "./starter";
import { firstAkshara } from "./match";
import { blank, t } from "./i18n";
import type { Lang } from "./types";

export type LineKind = "prompt" | "sentence" | "sound" | "word";

export interface VoiceLine {
  lang: Lang;
  /** The exact text the app passes to speak(). */
  key: string;
  kind: LineKind;
  /** What the voice model reads. */
  say: string;
}

// A lone syllable ("चा", "फ़ो") comes out garbled from a voice model, and therapists
// don't say it bare either: the first-sound cue is spoken inside a short phrase.
export const FIRST_SOUND: Record<Lang, (x: string) => string> = {
  hi: (x) => `यह शब्द ${x} से शुरू होता है।`,
  mr: (x) => `हा शब्द ${x} ने सुरू होतो.`,
  en: (x) => `It starts with ${x}.`,
};

/** Longest a clean clip of each kind should be; longer means the model kept talking. */
export const MAX_SECONDS: Record<LineKind, number> = { prompt: 2.5, word: 1.8, sound: 4.5, sentence: 8 };

export function voiceLines(): VoiceLine[] {
  const out: VoiceLine[] = [];
  for (const lang of ["hi", "mr", "en"] as const) {
    const seen = new Set<string>();
    const add = (key: string, kind: LineKind, say = key) => {
      key = key.trim();
      if (!key || seen.has(key)) return;
      seen.add(key);
      out.push({ lang, key, kind, say: (kind === "sound" ? FIRST_SOUND[lang](key) : say).trim() });
    };
    add(t("whatIsThis", lang), "prompt");
    add(t("whatAction", lang), "prompt");
    add(t("wellDone", lang), "prompt");
    add(t("together", lang), "prompt"); // the last try: "say it with me", then the word
    for (const s of STARTER) {
      const side = s[lang];
      // cue 1: the sentence with the word left out (the app removes the blank)
      add(blank(side.sentence).replace("……", ""), "sentence", side.sentence.replace(/_{2,}/g, "..."));
      if (s.kind === "category") {
        for (const v of side.variants ?? []) {
          add(firstAkshara(v), "sound");
          add(v, "word");
        }
      } else {
        add(firstAkshara(side.text), "sound"); // cue 2: first sound, inside a short phrase
        add(side.text, "word"); // cue 3: the whole word (starter words have no family recording)
      }
    }
  }
  return out;
}
