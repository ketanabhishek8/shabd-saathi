// Decides whether what the recognizer heard is the word we were waiting for.
//
// We never transcribe freely: we know the target word, so the question is only
// "was it said?". Recognizers spell Hindi and Marathi inconsistently (nukta,
// chandrabindu, long/short vowels, English loanwords in Latin script), so both
// sides are reduced to a loose phonetic key before comparing.

export type Verdict = "match" | "close" | "no";

export interface MatchResult {
  verdict: Verdict;
  /** The transcript alternative that gave the best result ("" if nothing heard). */
  heard: string;
  /** Edit distance between keys for the best candidate (0 for a match). */
  distance: number;
}

const ZERO_WIDTH = /[​-‍﻿]/g;
const NUKTA = /़/g;
const DEV_PUNCT = /[।॥]/g; // । ॥

// Letter and sign merges that recognizers (and people) mix up freely.
const KEY_MAP: Record<string, string> = {
  "ँ": "ं", // chandrabindu → anusvara
  "ी": "ि", // ी → ि
  "ू": "ु", // ू → ु
  "ै": "े", // ै → े
  "ौ": "ो", // ौ → ो
  "ई": "इ", // ई → इ
  "ऊ": "उ", // ऊ → उ
  "ऐ": "ए", // ऐ → ए
  "औ": "ओ", // औ → ओ
  "श": "स", // श → स
  "ष": "स", // ष → स
  "ण": "न", // ण → न
  "ळ": "ल", // ळ (Marathi) → ल
  // व and ब are NOT merged: वन/बन and वाल/बाल are different words, and b-for-v is a sound error to count.
};

/** NFC, lower case, no zero-width chars, nukta or punctuation; single spaces. */
export function normalize(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(ZERO_WIDTH, "")
    .replace(NUKTA, "")
    .replace(DEV_PUNCT, " ")
    // An apostrophe joins a word ("don't" → "dont"), so it can't leave a stray letter like "t" (= tea).
    .replace(/['’‘]/g, "")
    .replace(/[.,!?;:"()\-–—…]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Loose phonetic key for comparing Devanagari words. */
export function devKey(word: string): string {
  let out = "";
  for (const ch of normalize(word).replace(/\s/g, "")) out += KEY_MAP[ch] ?? ch;
  // A trailing halant or anusvara is often dropped by recognizers.
  return out.replace(/[्ं]+$/u, "");
}

// --- Devanagari → rough Latin, so "फ़ोन" can match a recognizer's "phone" ---

const VOWELS: Record<string, string> = {
  "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ए": "e", "ऐ": "e",
  "ओ": "o", "औ": "o", "ऋ": "ri", "ऑ": "o",
};
const MATRAS: Record<string, string> = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u",
  "े": "e", "ै": "e", "ो": "o", "ौ": "o", "ृ": "ri",
  "ॉ": "o", "ॅ": "e",
};
const CONSONANTS: Record<string, string> = {
  "क": "k", "ख": "k", "ग": "g", "घ": "g", "ङ": "n", "च": "ch", "छ": "ch",
  "ज": "j", "झ": "j", "ञ": "n", "ट": "t", "ठ": "t", "ड": "d", "ढ": "d",
  "ण": "n", "त": "t", "थ": "t", "द": "d", "ध": "d", "न": "n", "प": "p",
  "फ": "f", "ब": "b", "भ": "b", "म": "m", "य": "y", "र": "r", "ल": "l",
  "ळ": "l", "व": "v", "श": "s", "ष": "s", "स": "s", "ह": "h",
};

/** Rough Devanagari → Latin; good enough to compare loanwords. */
export function toLatin(word: string): string {
  const s = normalize(word);
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const next = s[i + 1];
    if (CONSONANTS[ch]) {
      out += CONSONANTS[ch];
      // Inherent "a" unless a matra or halant follows, or at the end of a word.
      const endOfWord = next === undefined || next === " ";
      if (next !== undefined && (MATRAS[next] || next === "्")) continue;
      if (!endOfWord) out += "a";
    } else if (MATRAS[ch]) out += MATRAS[ch];
    else if (VOWELS[ch]) out += VOWELS[ch];
    else if (ch === "ं" || ch === "ँ") out += "n";
    else if (ch === "्") continue;
    else out += ch;
  }
  return out;
}

/** Loose key for Latin text: f/ph, v/w, doubled letters, silent h after consonants. */
export function latinKey(word: string): string {
  return normalize(word)
    .replace(/[^a-z]/g, "")
    .replace(/ph/g, "f")
    .replace(/w/g, "v")
    .replace(/([bcdgjkpt])h/g, "$1")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/(.)\1+/g, "$1")
    .replace(/([^aeiou])e$/, "$1") // English silent e: "phone"
    .replace(/a$/, "");
}

const isDevanagari = (s: string) => /[ऀ-ॿ]/.test(s);

/** Comparable key for any word, in either script. */
export function wordKey(word: string, script: "dev" | "lat"): string {
  if (script === "dev") return isDevanagari(word) ? devKey(word) : "";
  if (isDevanagari(word)) return latinKey(toLatin(word));
  // English soft c sounds like s ("medicine", "rice"); checked before "ch" becomes "c".
  return latinKey(word.toLowerCase().replace(/c(?=[eiy])/g, "s"));
}

/** Levenshtein distance over code points. */
export function editDistance(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  if (!x.length) return y.length;
  if (!y.length) return x.length;
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[y.length];
}

/** How far a near miss may be and still count as "close": about a third of the word. */
export function closeLimit(keyLength: number): number {
  return Math.max(1, Math.floor(keyLength / 3));
}

/** Spans of 1..n consecutive words from a transcript. */
function windows(text: string, maxWords: number): string[] {
  const words = normalize(text).split(" ").filter(Boolean);
  const out: string[] = [];
  for (let size = 1; size <= maxWords; size++) {
    for (let i = 0; i + size <= words.length; i++) out.push(words.slice(i, i + size).join(" "));
  }
  // A recognizer may split one long or slowly said word into pieces ("med is scene" for
  // "medicine"): also try 2–3 neighbouring pieces joined together.
  for (let size = 2; size <= 3; size++) {
    for (let i = 0; i + size <= words.length; i++) out.push(words.slice(i, i + size).join(""));
  }
  return out;
}

export interface Target {
  text: string;
  /** Other accepted ways of saying it (चाय / चहा / chai). */
  variants?: string[];
}

/**
 * Compares every alternative the recognizer offered against the target and its
 * variants. "match" as soon as any span of any alternative has the same key;
 * otherwise "close" if a span is within closeLimit(); otherwise "no".
 */
export function matchUtterance(alternatives: string[], target: Target): MatchResult {
  const forms = [target.text, ...(target.variants ?? [])].map((f) => f.trim()).filter(Boolean);
  const heardAny = alternatives.map((a) => a.trim()).filter(Boolean);
  if (!heardAny.length) return { verdict: "no", heard: "", distance: Infinity };

  let best: MatchResult = { verdict: "no", heard: heardAny[0], distance: Infinity };
  for (const alt of heardAny) {
    for (const form of forms) {
      const maxWords = normalize(form).split(" ").length;
      for (const span of windows(alt, maxWords)) {
        for (const script of ["dev", "lat"] as const) {
          const a = wordKey(form, script);
          const b = wordKey(span, script);
          if (!a || !b) continue;
          // A one-letter form ("t", how a recognizer may write a lone "tea") must be heard exactly:
          // by rough spelling "the" would also become "t".
          if ([...a].length === 1) {
            if (normalize(span) === normalize(form)) return { verdict: "match", heard: alt, distance: 0 };
            continue;
          }
          const d = editDistance(a, b);
          if (d === 0) return { verdict: "match", heard: alt, distance: 0 };
          if (d < best.distance) {
            best = { verdict: d <= closeLimit([...a].length) ? "close" : "no", heard: alt, distance: d };
          }
        }
      }
    }
  }
  return best;
}

// Sounds people make before a word while they search for it.
const FILLERS = new Set(["अं", "अंम", "अम्म", "हं", "हम्म", "उम", "umm", "um", "uh", "er", "hmm"]);

/** Tidies dictated text for a form field: no filler at the start, no closing punctuation, single spaces. */
export function cleanDictation(text: string): string {
  const words = text.normalize("NFC").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  while (words.length > 1 && FILLERS.has(words[0].toLowerCase().replace(/[.,…]+$/, ""))) words.shift();
  return words.join(" ").replace(/[\s।॥.!?,;:…]+$/u, "").trim();
}

/**
 * Puts "___" where the word is in a cue sentence, even when the sentence spells it a
 * little differently ("सुबह गरम चाइ पीते हैं" for चाय) or adds an ending (Marathi
 * "पलंगावर" → "___वर"). If the word isn't in the sentence, the blank goes at the end.
 */
export function blankWord(sentence: string, word: string): string {
  const s = sentence.normalize("NFC").replace(/\s+/g, " ").trim();
  const target = word.trim();
  if (!s || !target) return s;
  if (s.includes("___")) return s;
  const tokens = s.split(" ");
  const size = normalize(target).split(" ").length;
  const keyOf = (text: string) => ({ dev: wordKey(text, "dev"), lat: wordKey(text, "lat") });
  const want = keyOf(target);
  const replace = (i: number, n: number, blank: string) => [...tokens.slice(0, i), blank, ...tokens.slice(i + n)].join(" ");

  // 1. The same word (same key), possibly spelt differently.
  for (let i = 0; i + size <= tokens.length; i++) {
    const got = keyOf(tokens.slice(i, i + size).join(" "));
    if ((want.dev && got.dev === want.dev) || (want.lat && got.lat === want.lat)) return replace(i, size, "___");
  }
  // 2. The word with an ending attached (common in Marathi): keep the ending.
  const bare = normalize(target);
  if (size === 1 && [...bare].length >= 2) {
    for (let i = 0; i < tokens.length; i++) {
      const t = normalize(tokens[i]);
      if (t.startsWith(bare) && t.length > bare.length && t.length - bare.length <= 4) {
        // A vowel sign can't stand after a blank ("___ावर"), so drop it: "___वर", as the starter sentences write it.
        return replace(i, 1, "___" + t.slice(bare.length).replace(/^[\u093E-\u094D\u0962\u0963]+/u, ""));
      }
    }
  }
  // 3. A near spelling, within the same tolerance the matcher uses for "close".
  let best: { i: number; d: number } | null = null;
  for (let i = 0; i + size <= tokens.length; i++) {
    const got = keyOf(tokens.slice(i, i + size).join(" "));
    for (const script of ["dev", "lat"] as const) {
      const a = want[script];
      const b = got[script];
      if (!a || !b) continue;
      const d = editDistance(a, b);
      if (d <= closeLimit([...a].length) && (!best || d < best.d)) best = { i, d };
    }
  }
  if (best) return replace(best.i, size, "___");
  return `${s} ___`;
}

/**
 * English words whose opening letters don't show how they start get their own
 * first-sound cue: "pillow" would share "pi" with pineapple ("pie"), "cooking" "co" with cow.
 * Each value is shown on screen and is the key of its own voice clip.
 */
export const EN_FIRST_SOUND: Record<string, string> = { pillow: "pil", cooking: "coo", calendar: "cal" };

/** The first-sound cue for a word: an English override if there is one, else the first akshara. */
export function firstSound(word: string): string {
  return EN_FIRST_SOUND[word.trim().toLowerCase()] ?? firstAkshara(word);
}

/**
 * The first akshara of a word (consonant cluster plus its vowel sign), used as
 * the "first sound" cue: "चश्मा" → "च", "स्टूल" → "स्टू", "आम" → "आ".
 */
export function firstAkshara(word: string): string {
  const chars = [...word.normalize("NFC").trim()];
  if (!chars.length) return "";
  // English: the opening consonants plus the first vowel ("phone" → "pho", "tea" → "te").
  if (!isDevanagari(chars[0])) return (word.trim().match(/^[^aeiouy\s]*[aeiouy]?/i)?.[0] || chars[0]).toLowerCase();
  let out = chars[0];
  let i = 1;
  while (i < chars.length) {
    const c = chars[i];
    if (c === "्" && chars[i + 1]) {
      out += c + chars[i + 1];
      i += 2;
    } else if (/[़ा-ौँ-ः]/.test(c)) {
      out += c;
      i++;
    } else break;
  }
  return out;
}

/**
 * Splits a Devanagari word into aksharas (spoken syllable units), with the same
 * rules as firstAkshara: "चश्मा" → ["च", "श्मा"], "दवाई" → ["द", "वा", "ई"].
 */
export function aksharas(word: string): string[] {
  const chars = [...normalize(word).replace(/\s/g, "")];
  const out: string[] = [];
  let i = 0;
  while (i < chars.length) {
    let unit = chars[i++];
    while (i < chars.length) {
      const c = chars[i];
      if (c === "्" && chars[i + 1]) {
        unit += c + chars[i + 1];
        i += 2;
      } else if (/[़ा-ौँ-ः]/.test(c)) {
        unit += c;
        i++;
      } else break;
    }
    out.push(unit);
  }
  return out;
}
