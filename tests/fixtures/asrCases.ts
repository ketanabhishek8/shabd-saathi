// Labelled "what the recognizer might write" cases for measuring the matcher.
// Built from the starter words in Hindi, Marathi and English. These are
// constructed transcripts, not recordings of people with aphasia: they test the
// matcher's rules (spelling tolerance vs. strictness), not the recognizer.

import { starterWords } from "@/lib/starter";
import type { ErrorType, Lang, Word } from "@/lib/types";

export type Expected = "match" | ErrorType;
export interface Case {
  lang: Lang;
  word: Word;
  heard: string;
  /** What kind of case this is, for the report. */
  kind: string;
  expect: Expected;
}

const CARRIER: Record<Lang, (w: string) => string> = { hi: (w) => `यह ${w} है`, mr: (w) => `हे ${w} आहे`, en: (w) => `it's ${w}` };
const FILLER: Record<Lang, string> = { hi: "अं", mr: "अं", en: "umm" };

// Ways recognizers spell the same Devanagari word differently.
const SPELLINGS: [string, (s: string) => string][] = [
  ["nukta dropped", (s) => s.replace(/़/g, "")],
  ["long/short vowel", (s) => (s.includes("ी") ? s.replace("ी", "ि") : s.includes("ि") ? s.replace("ि", "ी") : s.includes("ू") ? s.replace("ू", "ु") : s.replace("ु", "ू"))],
  ["chandrabindu/anusvara", (s) => (s.includes("ँ") ? s.replace("ँ", "ं") : s.replace("ं", "ँ"))],
  ["श/ष/स", (s) => s.replace(/[शष]/, "स")],
];

// Latin spellings Indian recognizers produce for these words.
const LATIN: Partial<Record<Lang, Record<string, string[]>>> = {
  hi: { tea: ["chai"], water: ["pani"], milk: ["doodh"], roti: ["roti"], phone: ["phone", "mobile"], toothbrush: ["toothbrush", "brush"], thermometer: ["thermometer"], bucket: ["balti"] },
  mr: { tea: ["chaha"], water: ["pani"], phone: ["phone", "mobile"], toothbrush: ["toothbrush", "brush"], thermometer: ["thermometer"] },
};

// Real words that differ from the target by about one sound (what a recognizer
// writes for a sound error).
const NEIGHBOURS: Record<Lang, Record<string, string[]>> = {
  hi: { tea: ["चाक", "चार"], milk: ["दूर"], roti: ["मोटी", "रोटा"], phone: ["फ़ोम"], key: ["चाची"], umbrella: ["छाती"], banana: ["मेला"], apple: ["सेम"], bed: ["पतंग"], clock: ["घड़ा"], water: ["पाना"] },
  mr: { tea: ["चला"], medicine: ["गोडी"], bed: ["पतंग"], water: ["पाणा"], chair: ["खुर्चा"] },
  // ("tee" was here, but it sounds exactly like "tea": recognizers write it for a correct "tea", so it is now a listed variant.)
  en: { tea: ["sea"], key: ["knee"], clock: ["click", "clog"], chair: ["cheer"], soap: ["soup"], bed: ["bad", "red"], milk: ["silk"], water: ["waiter"], phone: ["bone", "foam"], bucket: ["basket"], glasses: ["classes"], banana: ["bandana"] },
};

// A made-up word: the first consonant swapped for one made elsewhere in the mouth.
const SWAP: Record<string, string> = {
  क: "प", ग: "ब", च: "ट", ज: "ड", त: "क", द: "ग", प: "क", ब: "ग", म: "न", न: "म", र: "ल", ल: "र", स: "ह", ह: "स", छ: "ठ", घ: "भ", थ: "फ", ख: "फ", ट: "प", भ: "घ",
};

// Swapping a plain sound for its breathy partner (क/ख, द/ध): the matcher's rough
// Latin spelling merges these on purpose, so it is reported as its own row.
const ASPIRATE: Record<string, string> = { क: "ख", ख: "क", ग: "घ", घ: "ग", च: "छ", छ: "च", ज: "झ", ट: "ठ", ड: "ढ", त: "थ", थ: "त", द: "ध", ध: "द", प: "फ", ब: "भ", भ: "ब" };

export function buildCases(): Case[] {
  const out: Case[] = [];
  for (const lang of ["hi", "mr", "en"] as const) {
    const words = starterWords(lang, 0).filter((w) => w.kind !== "category");
    const key = (w: Word) => w.id.replace("starter-", "");
    for (const word of words) {
      const t = word.text;
      const add = (heard: string, kind: string, expect: Expected) => out.push({ lang, word, heard, kind, expect });

      // Should be accepted
      add(t, "exact", "match");
      for (const v of word.variants) add(v, "listed variant", "match");
      add(CARRIER[lang](t), "in a sentence", "match");
      add(`${FILLER[lang]} ${t}`, "after a filler", "match");
      if (lang !== "en") {
        for (const [kind, f] of SPELLINGS) {
          const s = f(t);
          if (s !== t) add(s, `spelling: ${kind}`, "match");
        }
      }
      for (const l of LATIN[lang]?.[key(word)] ?? []) add(l, "Latin spelling", "match");

      // Should be refused, and sorted into the right kind of mistake
      for (const other of words) {
        if (other.id !== word.id && other.category === word.category && other.text !== t) add(other.text, "related word (same group)", "semantic");
      }
      const unrelated = words.filter((o) => o.category !== word.category);
      for (const o of [unrelated[(t.length * 7) % unrelated.length], unrelated[(t.length * 13 + 3) % unrelated.length]]) add(o.text, "unrelated word", "other");
      for (const n of NEIGHBOURS[lang][key(word)] ?? []) add(n, "sound error: real word", "phonemic");
      if (lang !== "en" && SWAP[t[0]]) add(SWAP[t[0]] + t.slice(1), "sound error: made-up word", "phonemic");
      if (lang !== "en" && ASPIRATE[t[0]]) add(ASPIRATE[t[0]] + t.slice(1), "breathy/plain swap", "phonemic");
      add("", "nothing heard", "none");
    }
  }
  return out;
}
