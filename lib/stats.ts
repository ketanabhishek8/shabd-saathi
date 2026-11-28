// Per-word and per-week summaries for the progress page and therapist report.

import type { Attempt, Word } from "./types";
import { NOT_SAID } from "./session";
import { wilson, type Interval } from "./analysis";

export interface WordStat {
  word: Word;
  tries: number;
  alone: number;
  meanCue: number;
  /** Last outcomes, oldest first (0 best … 4 not said). */
  recent: number[];
}

export function wordStats(words: Word[], attempts: Attempt[]): WordStat[] {
  const byWord = new Map<string, Attempt[]>();
  for (const a of attempts) {
    if (a.probe) continue;
    const list = byWord.get(a.wordId) ?? [];
    list.push(a);
    byWord.set(a.wordId, list);
  }
  return words
    .filter((w) => byWord.has(w.id))
    .map((w) => {
      const list = byWord.get(w.id)!.sort((x, y) => x.at - y.at);
      return {
        word: w,
        tries: list.length,
        alone: list.filter((a) => a.cueLevel === 0).length,
        meanCue: list.reduce((s, a) => s + Math.min(a.cueLevel, NOT_SAID), 0) / list.length,
        recent: list.slice(-8).map((a) => a.cueLevel),
      };
    })
    .sort((a, b) => b.meanCue - a.meanCue);
}

export interface Pooled {
  n: number;
  alone: number;
  rate: number;
  ci: Interval;
  cueCounts: number[];
  errors: Record<string, number>;
  probeN: number;
  probeAlone: number;
}

export function pool(attempts: Attempt[]): Pooled {
  const trained = attempts.filter((a) => !a.probe);
  const probes = attempts.filter((a) => a.probe);
  const cueCounts = [0, 0, 0, 0, 0];
  const errors: Record<string, number> = { none: 0, phonemic: 0, semantic: 0, other: 0 };
  for (const a of trained) {
    cueCounts[Math.min(a.cueLevel, NOT_SAID)]++;
    if (a.cueLevel > 0 && a.firstError) errors[a.firstError]++;
  }
  const alone = cueCounts[0];
  return {
    n: trained.length,
    alone,
    rate: trained.length ? alone / trained.length : 0,
    ci: wilson(alone, trained.length),
    cueCounts,
    errors,
    probeN: probes.length,
    probeAlone: probes.filter((a) => a.cueLevel === 0).length,
  };
}

/** CSV of every attempt, for the therapist's own records. */
export function attemptsCsv(attempts: Attempt[], words: Map<string, Word>): string {
  const head = ["date", "time", "word", "level", "category", "check_word", "outcome", "first_heard", "first_error", "latency_ms", "decided_by"];
  // Quote every cell, and neutralise text that a spreadsheet would run as a formula.
  const esc = (v: unknown) => {
    let text = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const pad = (n: number) => String(n).padStart(2, "0");
  const rows = [...attempts]
    .sort((a, b) => a.at - b.at)
    .map((a) => {
      const d = new Date(a.at);
      return [
        `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, `${pad(d.getHours())}:${pad(d.getMinutes())}`,
        words.get(a.wordId)?.text ?? a.wordId, a.level,
        a.category, a.probe ? "yes" : "no", a.cueLevel, a.firstHeard ?? "", a.firstError ?? "", a.latencyMs ?? "", a.source,
      ].map(esc).join(",");
    });
  return [head.join(","), ...rows].join("\n");
}

/** Practice time as shown to people: never "0 min" for a session that happened. */
export function minutesLabel(ms: number, sessions: number): string {
  if (!sessions) return "0 min";
  const min = Math.round(ms / 60000);
  return min < 1 ? "< 1 min" : `${min} min`;
}
