// What the app heard, in words a carer and a therapist can use. Naming therapy
// sorts first-try mistakes into a sound mistake (a word that sounds like the
// target), a meaning mistake (another word from the same group) and the rest.
// Speech recognition turns non-words into real words, so these are estimates.

import { aksharas, devKey, editDistance, matchUtterance, normalize, wordKey } from "./match";
import { pick } from "./i18n";
import type { ErrorType, Lang, Word } from "./types";

/**
 * The kind of first-try mistake. A known word from the same group counts as a
 * related-word mistake even when it also sounds alike ("sleeping" for
 * "drinking"); otherwise a near spelling is a sound mistake.
 */
export function classifyMiss(heard: string, word: Word, all: Word[]): ErrorType {
  if (!heard.trim()) return "none";
  const related = all.filter((w) => w.id !== word.id && w.category === word.category && w.kind !== "category");
  if (related.some((w) => matchUtterance([heard], w).verdict === "match")) return "semantic";
  if (matchUtterance([heard], word).verdict === "close") return "phonemic";
  return "other";
}

const isDevanagari = (s: string) => /[ऀ-ॿ]/.test(s);

/** The single heard word closest to the target ("यह चाक है" → "चाक"). */
function closestWord(heard: string, target: string): string {
  const words = normalize(heard).split(" ").filter(Boolean);
  if (words.length < 2) return words[0] ?? "";
  const script = isDevanagari(target) && words.some(isDevanagari) ? "dev" : "lat";
  const t = wordKey(target, script);
  let best = words[0];
  let bestD = Infinity;
  for (const w of words) {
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
