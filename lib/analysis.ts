// Turns one session's attempts into the report the carer sees afterwards.
// The measures follow naming-therapy research: naming accuracy with no help,
// how much cueing was needed, response time, the kind of mistake, and trained
// words vs untrained check words (does practice carry over?). Changes are only
// called "improving" or "slipping" when they are larger than chance.

import type { Attempt, ErrorType } from "./types";
import { NOT_SAID } from "./session";
import { decideLevel, type LevelDecision } from "./levels";

export interface Interval {
  low: number;
  high: number;
}

export type Trend = "improving" | "slipping" | "steady" | "tooEarly";

export interface SessionReport {
  trainedN: number;
  trainedAlone: number;
  /** Said-alone share of trained words, with its 95% Wilson interval. */
  aloneRate: number;
  aloneCI: Interval;
  /** How many words ended at each outcome 0–4. */
  cueCounts: number[];
  /** Average outcome over trained words (0 best … 4 worst). */
  meanCue: number;
  /** Median ms to a correct answer said alone, from speech timestamps. */
  medianLatencyMs: number | null;
  /** First-try mistakes by kind. */
  errors: Record<ErrorType, number>;
  /** Untrained check words. */
  probeN: number;
  probeAlone: number;
  /** Results the carer decided by tapping. */
  carerDecided: number;
  /** Of the words not said after every cue, how many were then said together with the app. */
  saidTogether?: number;
  /** Pooled said-alone share of the previous 3 sessions, if there were 3. */
  baselineRate: number | null;
  trend: Trend;
  level: number;
  levelDecision: LevelDecision;
  /** Words that needed the most help today (ids), hardest first. */
  focusWords: string[];
  /** Nothing said alone in this and the 2 sessions before. */
  tellTherapist: boolean;
}

/** 95% Wilson score interval for k successes out of n. */
export function wilson(k: number, n: number, z = 1.96): Interval {
  if (n === 0) return { low: 0, high: 1 };
  const p = k / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const centre = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return { low: Math.max(0, centre - half), high: Math.min(1, centre + half) };
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export interface PastSession {
  level: number;
  trainedN: number;
  trainedAlone: number;
}

/**
 * Builds the report. `past` is earlier sessions, oldest first, not including this one.
 */
export function analyseSession(attempts: Attempt[], past: PastSession[], level: number): SessionReport {
  const trained = attempts.filter((a) => !a.probe);
  const probes = attempts.filter((a) => a.probe);

  const cueCounts = [0, 0, 0, 0, 0];
  for (const a of trained) cueCounts[Math.min(a.cueLevel, NOT_SAID)]++;

  const trainedAlone = cueCounts[0];
  const trainedN = trained.length;
  const aloneRate = trainedN ? trainedAlone / trainedN : 0;

  const errors: Record<ErrorType, number> = { none: 0, phonemic: 0, semantic: 0, other: 0 };
  for (const a of trained) if (a.cueLevel > 0 && a.firstError) errors[a.firstError]++;

  const latencies = trained
    .filter((a) => a.cueLevel === 0 && a.source === "speech" && typeof a.latencyMs === "number")
    .map((a) => a.latencyMs!);

  const last3 = past.slice(-3);
  let baselineRate: number | null = null;
  let trend: Trend = "tooEarly";
  if (last3.length === 3 && trainedN > 0) {
    const n = last3.reduce((s, p) => s + p.trainedN, 0);
    const k = last3.reduce((s, p) => s + p.trainedAlone, 0);
    if (n > 0) {
      baselineRate = k / n;
      const ci = wilson(trainedAlone, trainedN);
      trend = ci.low > baselineRate ? "improving" : ci.high < baselineRate ? "slipping" : "steady";
    }
  }

  const withThis: PastSession[] = [...past, { level, trainedN, trainedAlone }];
  const levelDecision = decideLevel(withThis, level);

  const focusWords = [...trained]
    .filter((a) => a.cueLevel >= 2)
    .sort((a, b) => b.cueLevel - a.cueLevel)
    .slice(0, 3)
    .map((a) => a.wordId);

  const recentZero = withThis.slice(-3);
  const tellTherapist =
    recentZero.length === 3 && recentZero.every((s) => s.trainedN > 0 && s.trainedAlone === 0);

  return {
    trainedN,
    trainedAlone,
    aloneRate,
    aloneCI: wilson(trainedAlone, trainedN),
    cueCounts,
    meanCue: trainedN ? trained.reduce((s, a) => s + Math.min(a.cueLevel, NOT_SAID), 0) / trainedN : 0,
    medianLatencyMs: median(latencies),
    errors,
    probeN: probes.length,
    probeAlone: probes.filter((a) => a.cueLevel === 0).length,
    carerDecided: attempts.filter((a) => a.source === "carer").length,
    saidTogether: trained.filter((a) => a.saidTogether).length,
    baselineRate,
    trend,
    level,
    levelDecision,
    focusWords,
    tellTherapist,
  };
}
