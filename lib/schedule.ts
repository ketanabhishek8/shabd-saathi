// Spaced practice with Leitner boxes. Words said alone come back after longer
// and longer gaps; words that needed help come back tomorrow. Spacing and
// retrieval practice both help people with aphasia keep relearned words
// (Middleton et al. 2016; Fridriksson et al. 2005).

import type { Card, Word } from "./types";
import { NOT_SAID } from "./session";
import { RULES } from "./levels";

/** Days until the next review for each box. */
export const BOX_GAP_DAYS = [1, 1, 2, 4, 7];
export const TOP_BOX = BOX_GAP_DAYS.length - 1;

/** Local-time day number, so "today" changes at midnight where the family lives. */
export function dayNumber(ms: number): number {
  const d = new Date(ms);
  return Math.floor((ms - d.getTimezoneOffset() * 60_000) / 86_400_000);
}

export function newCard(wordId: string, today: number): Card {
  return { wordId, box: 0, due: today, lastSeen: 0 };
}

/** Moves a card after a practice outcome (0 = said alone … 4 = not said). */
export function reviewCard(card: Card, outcome: number, today: number): Card {
  let box = card.box;
  if (outcome === 0) box = Math.min(box + 1, TOP_BOX);
  else if (outcome === NOT_SAID || outcome === 3) box = Math.max(box - 1, 0);
  // Outcomes 1–2 (a small cue was enough) keep the box.
  const gap = outcome === 0 ? BOX_GAP_DAYS[box] : 1;
  return { ...card, box, due: today + gap, lastSeen: today };
}

export interface PlannedItem {
  word: Word;
  probe: boolean;
}

export interface PlanInput {
  words: Word[];
  cards: Map<string, Card>;
  today: number;
  level: number;
  /** Number of sessions done so far, to decide when check words come in. */
  sessionsDone: number;
  /** True when recent sessions were hard: mix in easier words. */
  easeOff: boolean;
  /** Word ids already used as check words (they must stay untrained). */
  usedProbes: Set<string>;
}

/** Builds today's list: due words first, then a few new ones, plus check words now and then. */
export function planSession(input: PlanInput): PlannedItem[] {
  const { words, cards, today, level, sessionsDone, easeOff, usedProbes } = input;
  const size = RULES.sessionSize;
  const ceiling = easeOff ? Math.max(1, level - 1) : level;

  const due = words
    .filter((w) => w.level <= level && cards.has(w.id) && cards.get(w.id)!.due <= today)
    .sort((a, b) => {
      const ca = cards.get(a.id)!;
      const cb = cards.get(b.id)!;
      return ca.due - cb.due || ca.box - cb.box || a.level - b.level;
    });

  const fresh = words
    .filter((w) => !cards.has(w.id) && !usedProbes.has(w.id) && w.level <= ceiling)
    .sort((a, b) => Number(b.personal) - Number(a.personal) || a.level - b.level || a.createdAt - b.createdAt);

  const picked: PlannedItem[] = [];
  const taken = new Set<string>();
  const take = (w: Word, probe = false) => {
    if (picked.length >= size || taken.has(w.id)) return;
    picked.push({ word: w, probe });
    taken.add(w.id);
  };

  // When it has been hard, start with easier due words so the session opens with success.
  const dueOrdered = easeOff ? [...due].sort((a, b) => a.level - b.level) : due;
  // Keep a few places for new words, then fill any room left with more new words.
  const newSlots = Math.min(RULES.newPerSession, fresh.length);
  dueOrdered.slice(0, size - newSlots).forEach((w) => take(w));
  fresh.forEach((w) => take(w));

  // Check words: untrained words of the current level, never shown before.
  const probeSession = sessionsDone > 0 && (sessionsDone + 1) % RULES.probeEvery === 0;
  if (probeSession) {
    const probes = words.filter(
      (w) => w.level === level && !cards.has(w.id) && !taken.has(w.id) && !usedProbes.has(w.id),
    );
    probes.slice(-RULES.probesPerSession).forEach((w) => {
      picked.push({ word: w, probe: true });
      taken.add(w.id);
    });
  }
  return picked;
}
