// What the app heard, in words a carer and a therapist can use. Naming therapy
// sorts first-try mistakes into a sound mistake (a word that sounds like the
// target), a meaning mistake (another word from the same group) and the rest.
// Speech recognition turns non-words into real words, so these are estimates.

import { aksharas, devKey, editDistance, matchUtterance, normalize, wordKey } from "./match";
import { pick } from "./i18n";
import type { ErrorType, Lang, Word } from "./types";
import { RELATED } from "./related";
import { STARTER } from "./starter";

/**
 * The kind of first-try mistake. A known word from the same group counts as a
 * related-word mistake even when it also sounds alike ("sleeping" for
 * "drinking"); otherwise a near spelling is a sound mistake.
 */
export function classifyMiss(heard: string, word: Word, all: Word[]): ErrorType {
  if (!heard.trim()) return "none";
  const related = all.filter((w) => w.id !== word.id && w.category === word.category && w.kind !== "category");
  if (related.some((w) => matchUtterance([heard], w).verdict === "match")) return "semantic";
  // The group's name or a common neighbour that isn't in the family's list ("coffee" for milk).
  // The picture's own name in another language is left out: that's the right word, not a related one.
  const own = ownForms(word);
  const extra = (RELATED[word.category] ?? []).filter((r) => !own.has(r));
  if (extra.some((r) => matchUtterance([heard], { text: r }).verdict === "match")) return "semantic";
  if (matchUtterance([heard], word).verdict === "close") return "phonemic";
  return "other";
}

/** Every built-in spelling of a word, in all three languages (empty for a family's own word). */
function ownForms(word: Word): Set<string> {
  const entry = STARTER.find((s) => [s.hi, s.mr, s.en].some((side) => side.text === word.text));
  if (!entry) return new Set();
  return new Set([entry.hi, entry.mr, entry.en].flatMap((side) => [side.text, ...(side.variants ?? [])]));
}

const isDevanagari = (s: string) => /[ऀ-ॿ]/.test(s);

/**
 * The heard word closest to the target ("यह चाक है" → "चाक"). Two or three neighbouring
 * words joined count too, because a recognizer may split one word ("med is scene" → "medisscene").
 */
function closestWord(heard: string, target: string): string {
  const words = normalize(heard).split(" ").filter(Boolean);
  if (words.length < 2) return words[0] ?? "";
  const script = isDevanagari(target) && words.some(isDevanagari) ? "dev" : "lat";
  const t = wordKey(target, script);
  const candidates = [...words];
  for (let size = 2; size <= 3; size++)
    for (let i = 0; i + size <= words.length; i++) candidates.push(words.slice(i, i + size).join(""));
  let best = words[0];
  let bestD = Infinity;
  for (const w of candidates) {
    const d = editDistance(t, wordKey(w, script));
    if (d < bestD) [best, bestD] = [w, d];
  }
  return best;
}

/** Whether the heard word starts and ends with the same sound as the target. */
export function compareSounds(heard: string, target: string): { sameStart: boolean; sameEnd: boolean } {
  const h = closestWord(heard, target);
  if (!h || !target.trim()) return { sameStart: false, sameEnd: false };
  if (isDevanagari(h) && isDevanagari(target)) {
    const a = aksharas(h).map(devKey);
    const b = aksharas(target).map(devKey);
    return { sameStart: a[0] === b[0], sameEnd: a.length > 1 && b.length > 1 && a[a.length - 1] === b[b.length - 1] };
  }
  // Mixed scripts or English: compare the rough Latin spelling.
  const a = wordKey(h, "lat");
  const b = wordKey(target, "lat");
  if (!a || !b) return { sameStart: false, sameEnd: false };
  return { sameStart: a[0] === b[0], sameEnd: a.length > 1 && b.length > 1 && a[a.length - 1] === b[b.length - 1] };
}

/**
 * How close the app heard a try to the target, from 0 to 100 (rounded to 5).
 * It measures what the recognizer wrote, not how well the person spoke: unclear
 * speech often comes back as another real word or as nothing.
 *   right word → 100 · nothing heard → 0
 *   otherwise 60 × shared sounds + 20 if the first sound is right + 20 if the last is, capped at 95
 * Compared letter by letter (rough Latin spelling) and, in Devanagari, also akshara by akshara
 * (चाक vs चाय: [चा, क] vs [चा, य]); the better of the two counts. Shown in the session summary and the therapist report, never during practice.
 */
export function closeness(heard: string, target: string): number {
  if (!heard.trim() || !target.trim()) return 0;
  if (matchUtterance([heard], { text: target }).verdict === "match") return 100;
  const h = closestWord(heard, target);
  if (!h) return 0;
  // Letter level always (rough Latin spelling); in Devanagari also by aksharas. The better one counts,
  // so a rhyme like सोना/फ़ोन still gets credit for its shared vowel and consonant.
  let best = unitScore([...wordKey(h, "lat")], [...wordKey(target, "lat")]);
  if (isDevanagari(h) && isDevanagari(target)) best = Math.max(best, unitScore(aksharas(h).map(devKey), aksharas(target).map(devKey)));
  return Math.min(95, Math.round(best / 5) * 5);
}

/** 60 × share of sound units in common (by edit distance) + 20 if the first matches + 20 if the last does. */
function unitScore(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  // Give each distinct unit one character, then reuse editDistance.
  const code = new Map<string, string>();
  const enc = (xs: string[]) => xs.map((x) => code.get(x) ?? (code.set(x, String.fromCharCode(0xe000 + code.size)), code.get(x)!)).join("");
  const shared = 1 - editDistance(enc(a), enc(b)) / Math.max(a.length, b.length);
  const start = a[0] === b[0] ? 20 : 0;
  const end = a.length > 1 && b.length > 1 && a[a.length - 1] === b[b.length - 1] ? 20 : 0;
  return 60 * shared + start + end;
}

/**
 * Closeness for a try at a word, or null where sound closeness means nothing:
 * another word from the same group (दूध for चाय is a meaning mistake, not a near miss).
 */
export function closenessFor(heard: string | undefined, word: Word, all: Word[]): number | null {
  if (!heard?.trim()) return 0;
  if (matchUtterance([heard], word).verdict === "match") return 100; // also counts accepted variants (चहा, chai)
  if (classifyMiss(heard, word, all) === "semantic") return null;
  return closeness(heard, word.text);
}

/** One short line about a first-try mistake: "पहली आवाज़ सही, आख़िर अलग". */
export function explainMiss(heard: string, target: string, type: ErrorType, lang: Lang): string {
  if (type === "none" || !heard.trim()) return pick(lang, "कुछ नहीं सुना", "काही ऐकू आलं नाही", "Nothing heard");
  if (type === "semantic") return pick(lang, "उसी समूह का दूसरा शब्द", "त्याच गटातला दुसरा शब्द", "Another word from the same group");
  // The recognizer wrote the right word, but the carer said it wasn't right (often a distorted word
  // the recognizer tidied up). Comparing sounds would be meaningless here.
  if (target.trim() && matchUtterance([heard], { text: target }).verdict === "match") {
    return pick(lang, "ऐप ने सही शब्द सुना, पर देखभाल करने वाले ने गलत माना", "ॲपने बरोबर शब्द ऐकला, पण काळजी घेणाऱ्यांनी चूक मानलं", "Heard as the word, but the carer judged it not right");
  }
  // For a different word, start/end details help only when whole syllables match (गाय for चाय);
  // single English letters match by chance too often ("zebra" and "water" both end in a vowel sound).
  const syllables = isDevanagari(target) && isDevanagari(closestWord(heard, target));
  if (type !== "phonemic" && !syllables) return pick(lang, "अलग शब्द", "वेगळा शब्द", "A different word");
  const { sameStart, sameEnd } = compareSounds(heard, target);
  if (sameStart && sameEnd) return pick(lang, "शुरू और आख़िर सही, बीच अलग", "सुरुवात आणि शेवट बरोबर, मधला भाग वेगळा", "Start and end right, middle different");
  if (sameStart) return pick(lang, "पहली आवाज़ सही, आख़िर अलग", "पहिला आवाज बरोबर, शेवट वेगळा", "First sound right, ending different");
  if (sameEnd) return pick(lang, "आख़िरी आवाज़ सही, शुरुआत अलग", "शेवटचा आवाज बरोबर, सुरुवात वेगळी", "Ending right, first sound different");
  return type === "phonemic"
    ? pick(lang, "मिलती-जुलती आवाज़", "मिळताजुळता आवाज", "A similar sound")
    : pick(lang, "अलग शब्द", "वेगळा शब्द", "A different word");
}
