// Listening: the app says a word, the patient touches the matching picture out of three.
// It checks understanding of spoken words (comprehension), which naming practice does not, and
// it needs no speech from the patient, so it works when speaking is hard or the mic fails.
//
// Plain logic, no AI: one target, one distractor from the same category (a related word, the
// hardest kind) and one from another category. Chance is 1 in 3, so the report says so.

import type { Word } from "./types";

export interface Round {
  target: Word;
  /** The target and two distractors, in the order shown. */
  options: Word[];
}

/** Words that can be a picture choice: a single word with a picture. */
export function pointable(words: Word[]): Word[] {
  return words.filter((w) => w.kind !== "category" && !!w.photo && w.text.trim());
}

function shuffle<T>(a: T[], rng: () => number): T[] {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * `size` rounds. Targets are spread over the levels the patient has reached, and each target
 * gets a distractor of the same kind (nouns with nouns, actions with actions).
 */
export function buildRounds(words: Word[], size: number, maxLevel: number, rng: () => number = Math.random): Round[] {
  const pool = pointable(words);
  const reachable = pool.filter((w) => w.level <= maxLevel);
  const targets = shuffle(reachable.length >= 3 ? reachable : pool, rng).slice(0, size);
  const rounds: Round[] = [];
  for (const target of targets) {
    const sameKind = pool.filter((w) => w.id !== target.id && w.kind === target.kind);
    const same = shuffle(sameKind.filter((w) => w.category === target.category), rng)[0];
    const other = shuffle(sameKind.filter((w) => w.category !== target.category && w.id !== same?.id), rng)[0];
    const distractors = [same, other].filter(Boolean) as Word[];
    // Fill from the same kind first (actions with actions), then from anything, so there are always three pictures.
    for (const w of [...shuffle(sameKind, rng), ...shuffle(pool.filter((w) => w.id !== target.id), rng)]) {
      if (distractors.length >= 2) break;
      if (!distractors.includes(w)) distractors.push(w);
    }
    if (distractors.length < 2) continue;
    rounds.push({ target, options: shuffle([target, ...distractors], rng) });
  }
  return rounds;
}

/** What a wrong touch was: the same category (a related word) or something unrelated. */
export function wrongKind(target: Word, picked: Word): "related" | "unrelated" {
  return picked.category === target.category ? "related" : "unrelated";
}

export interface ListenEntry {
  id: string;
  at: number;
  wordId: string;
  /** Right on the first touch. */
  correct: boolean;
  /** How many touches it took. */
  touches: number;
  /** What a wrong first touch was, if it was wrong. */
  wrong?: "related" | "unrelated";
}

export const LISTEN_KEEP = 400;

export interface ListenSummary {
  tried: number;
  correct: number;
  /** Share right on the first touch; chance is 1/3. */
  share: number;
  related: number;
}

export function summariseListen(entries: ListenEntry[], sinceMs = 0): ListenSummary {
  const e = entries.filter((x) => x.at >= sinceMs);
  const correct = e.filter((x) => x.correct).length;
  return { tried: e.length, correct, share: e.length ? correct / e.length : 0, related: e.filter((x) => x.wrong === "related").length };
}
