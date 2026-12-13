// "Getting closer": how close the app heard first tries, per word and per week.
// Shown after practice (session summary) and in the therapist report, never during
// practice: a score on screen mid-session can discourage the patient.

import { closenessFor } from "./errors";
import { matchUtterance } from "./match";
import type { Attempt, ProbeResult, Word } from "./types";

const WEEK = 7 * 86_400_000;
/** Weeks shown, oldest first: 3 weeks ago … this week. */
export const CLOSER_WEEKS = 4;

/**
 * Closeness of a practice attempt's first try, or null when there's nothing fair to score:
 * a related-word mistake, a carer decision with nothing heard (no mic), or the recognizer
 * heard the word but the carer judged it not right.
 */
export function firstTryCloseness(a: Attempt, word: Word | undefined, all: Word[]): number | null {
  if (!word) return null;
  if (a.cueLevel === 0) return 100;
  if (!a.firstHeard?.trim()) return a.source === "speech" ? 0 : null;
  if (matchUtterance([a.firstHeard], word).verdict === "match") return null;
  return closenessFor(a.firstHeard, word, all);
}

/** Closeness of one naming-check try, with the same rules. */
export function probeCloseness(p: ProbeResult, word: Word | undefined, all: Word[]): number | null {
  if (!word) return null;
  if (p.correct) return 100;
  if (!p.heard?.trim()) return p.source === "speech" ? 0 : null;
  if (matchUtterance([p.heard], word).verdict === "match") return null;
  return closenessFor(p.heard, word, all);
}

export interface CloserWeek {
  /** Average closeness of first tries, 0–100, or null with no scored tries that week. */
  close: number | null;
  /** Average support needed (0 = said alone … 4 = not said), or null. */
  cue: number | null;
  n: number;
}

export interface CloserRow {
  item: string;
  tries: number;
  weeks: CloserWeek[];
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/**
 * Practised words with at least 3 scored first tries in the last few weeks and at least one
 * that wasn't said alone (words always said alone have nothing to show here). Most tries first, up to 10.
 */
export function gettingCloser(attempts: Attempt[], words: Word[], now = Date.now()): CloserRow[] {
  const byId = new Map(words.map((w) => [w.id, w]));
  const since = now - CLOSER_WEEKS * WEEK;
  const per = new Map<string, { at: number; close: number; cue: number }[]>();
  for (const a of attempts) {
    if (a.probe || a.at < since || a.at > now) continue;
    const close = firstTryCloseness(a, byId.get(a.wordId), words);
    if (close === null) continue;
    per.set(a.wordId, [...(per.get(a.wordId) ?? []), { at: a.at, close, cue: a.cueLevel }]);
  }
  const rows: CloserRow[] = [];
  for (const [id, xs] of per) {
    if (xs.length < 3 || xs.every((x) => x.cue === 0)) continue;
    const weeks: CloserWeek[] = Array.from({ length: CLOSER_WEEKS }, (_, i) => {
      // i = 0 is the oldest week; the last is the 7 days up to now.
      const from = now - (CLOSER_WEEKS - i) * WEEK;
      const inWeek = xs.filter((x) => x.at > from && x.at <= from + WEEK);
      const c = avg(inWeek.map((x) => x.close));
      const q = avg(inWeek.map((x) => x.cue));
      return { close: c === null ? null : Math.round(c), cue: q === null ? null : Math.round(q * 10) / 10, n: inWeek.length };
    });
    rows.push({ item: byId.get(id)!.text, tries: xs.length, weeks });
  }
  return rows.sort((a, b) => b.tries - a.tries || a.item.localeCompare(b.item)).slice(0, 10);
}
