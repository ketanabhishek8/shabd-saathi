// Naming checks ("probes"), the way naming-therapy studies measure change:
// the same fixed set of words is named with no cues and no feedback, first
// before practice starts (baseline), then about once a week. Untrained control
// words are included and never practised, so improvement on practised words can
// be told apart from general recovery.

import type { Attempt, Card, ProbeResult, Word } from "./types";

export const PROBE_RULES = {
  trainedWords: 10,
  controlWords: 3,
  /** Days between weekly checks. */
  everyDays: 7,
};

export interface ProbeSet {
  trained: string[];
  control: string[];
}

/** Picks the words to check: ones that will be practised, plus untrained controls. */
export function chooseProbeSet(words: Word[], cards: Map<string, Card>, level: number, usedProbes: Set<string>): ProbeSet {
  const usable = words.filter((w) => w.kind !== "category" && !usedProbes.has(w.id));
  const byPriority = (a: Word, b: Word) =>
    Number(cards.has(b.id)) - Number(cards.has(a.id)) || Number(b.personal) - Number(a.personal) || a.level - b.level || a.createdAt - b.createdAt;
  const trained = usable.filter((w) => w.level <= level).sort(byPriority).slice(0, PROBE_RULES.trainedWords);
  const taken = new Set(trained.map((w) => w.id));
  // Controls: same or next level, never practised, not personal (personal words are always practised).
  const control = usable
    .filter((w) => !taken.has(w.id) && !cards.has(w.id) && !w.personal && w.level <= level + 1)
    .sort((a, b) => a.level - b.level || a.createdAt - b.createdAt)
    .slice(-PROBE_RULES.controlWords);
  return { trained: trained.map((w) => w.id), control: control.map((w) => w.id) };
}

export interface RoundSummary {
  round: number;
  at: number;
  baseline: boolean;
  trained: { correct: number; total: number };
  control: { correct: number; total: number };
}

export interface ProbeSummary {
  rounds: RoundSummary[];
  baselineRounds: number;
  /** Mean share correct on practised words in the baseline round(s). */
  baselineTrained: number | null;
  baselineControl: number | null;
  latest: RoundSummary | null;
  /** Latest minus baseline, in percentage points. */
  changeTrained: number | null;
  changeControl: number | null;
  /**
   * Effect size in the style of Beeson & Robey (2006): mean of post-baseline
   * rounds minus mean of baseline rounds, divided by the baseline SD. Only
   * computed with 2+ baseline rounds whose results vary.
   */
  effectSize: number | null;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
function sd(xs: number[]): number {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}

/** Rounds done before the first practice session count as baseline. */
export function summariseProbes(results: ProbeResult[], firstPracticeAt: number | null): ProbeSummary {
  const byRound = new Map<number, ProbeResult[]>();
  for (const r of results) byRound.set(r.round, [...(byRound.get(r.round) ?? []), r]);

  const rounds: RoundSummary[] = [...byRound.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([round, rs]) => {
      const at = Math.min(...rs.map((r) => r.at));
      const t = rs.filter((r) => !r.control);
      const c = rs.filter((r) => r.control);
      return {
        round,
        at,
        baseline: firstPracticeAt === null || at < firstPracticeAt,
        trained: { correct: t.filter((r) => r.correct).length, total: t.length },
        control: { correct: c.filter((r) => r.correct).length, total: c.length },
      };
    });

  const rate = (x: { correct: number; total: number }) => (x.total ? x.correct / x.total : 0);
  const base = rounds.filter((r) => r.baseline);
  const post = rounds.filter((r) => !r.baseline);
  const latest = post[post.length - 1] ?? null;

  const baselineTrained = base.length ? mean(base.map((r) => rate(r.trained))) : null;
  const baselineControl = base.length && base.some((r) => r.control.total) ? mean(base.map((r) => rate(r.control))) : null;

  let effectSize: number | null = null;
  if (base.length >= 2 && post.length) {
    const spread = sd(base.map((r) => r.trained.correct));
    if (spread > 0) effectSize = (mean(post.map((r) => r.trained.correct)) - mean(base.map((r) => r.trained.correct))) / spread;
  }

  return {
    rounds,
    baselineRounds: base.length,
    baselineTrained,
    baselineControl,
    latest,
    changeTrained: latest && baselineTrained !== null ? Math.round((rate(latest.trained) - baselineTrained) * 100) : null,
    changeControl:
      latest && baselineControl !== null && latest.control.total ? Math.round((rate(latest.control) - baselineControl) * 100) : null,
    effectSize: effectSize === null ? null : Math.round(effectSize * 10) / 10,
  };
}

export type CheckDue = "baseline" | "weekly" | null;

/** Whether the home screen should suggest a naming check today. */
export function checkDue(results: ProbeResult[], sessionTimes: number[], now = Date.now()): CheckDue {
  if (!results.length) return sessionTimes.length ? "weekly" : "baseline";
  const last = Math.max(...results.map((r) => r.at));
  const practisedSince = sessionTimes.some((t) => t > last);
  return practisedSince && now - last >= PROBE_RULES.everyDays * 86_400_000 ? "weekly" : null;
}

/**
 * Maintenance: of the times a word was said alone, how often it was still said
 * alone at its next practice at least 6 days later.
 */
export function maintenance(attempts: Attempt[]): { kept: number; total: number } {
  const byWord = new Map<string, Attempt[]>();
  for (const a of attempts) if (!a.probe) byWord.set(a.wordId, [...(byWord.get(a.wordId) ?? []), a]);
  let kept = 0;
  let total = 0;
  for (const list of byWord.values()) {
    list.sort((a, b) => a.at - b.at);
    for (let i = 0; i + 1 < list.length; i++) {
      if (list[i].cueLevel === 0 && list[i + 1].at - list[i].at >= 6 * 86_400_000) {
        total++;
        if (list[i + 1].cueLevel === 0) kept++;
      }
    }
  }
  return { kept, total };
}
