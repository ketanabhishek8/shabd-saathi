import { describe, expect, it } from "vitest";
import { reduceWord, startWord, NOT_SAID, TOGETHER, type WordState } from "@/lib/session";
import { analyseSession, wilson, median } from "@/lib/analysis";
import { decideLevel } from "@/lib/levels";
import { newCard, planSession, reviewCard } from "@/lib/schedule";
import type { Attempt, Card, Word } from "@/lib/types";

describe("cue engine", () => {
  it("records 'said alone' with latency when matched at once", () => {
    let s = startWord("carer", 1000);
    s = reduceWord(s, { type: "heard", verdict: "match", heard: "चाय", at: 2500 });
    expect(s.phase).toEqual({ kind: "done", outcome: 0, source: "speech" });
    expect(s.latencyMs).toBe(1500);
  });

  it("times the answer from the end of the question, and only once per word", () => {
    let s = startWord("carer", 1000);
    s = reduceWord(s, { type: "ready", at: 2200 }); // the question took 1.2 s to play
    s = reduceWord(s, { type: "heard", verdict: "match", heard: "चाय", at: 3000 });
    expect(s.latencyMs).toBe(800);
    // "ready" after a cue (or after the word is done) changes nothing
    let t = reduceWord(startWord("carer", 0), { type: "silence", at: 1 });
    t = reduceWord(t, { type: "cueShown" });
    expect(reduceWord(t, { type: "ready", at: 99 })).toBe(t);
  });

  it("walks through every cue and a last 'say it with me', then gives up at 'not said'", () => {
    let s: WordState = startWord("carer", 0);
    s = reduceWord(s, { type: "heard", verdict: "close", heard: "चाक", at: 1 });
    expect(s.phase).toEqual({ kind: "cueing", cue: 1 });
    expect(s.firstError).toBe("phonemic");
    for (const cue of [1, 2, 3, TOGETHER]) {
      s = reduceWord(s, { type: "cueShown" });
      expect(s.phase).toEqual({ kind: "listening", cue });
      s = reduceWord(s, { type: "silence", at: 2 });
    }
    expect(s.phase).toEqual({ kind: "done", outcome: NOT_SAID, source: "speech" });
    expect(s.saidTogether).toBe(false);
    expect(s.firstError).toBe("phonemic"); // later misses don't overwrite the first
  });

  it("saying it together at the end still scores 'not said', but is kept", () => {
    const toLastTry = (mode: "carer" | "solo") => {
      let s: WordState = startWord(mode, 0);
      for (let cue = 0; cue <= 3; cue++) {
        s = reduceWord(s, { type: "silence", at: 1 });
        s = reduceWord(s, { type: "cueShown" });
      }
      expect(s.phase).toEqual({ kind: "listening", cue: TOGETHER });
      return s;
    };
    const bySpeech = reduceWord(toLastTry("solo"), { type: "heard", verdict: "match", heard: "चाय", at: 9 });
    expect(bySpeech.phase).toEqual({ kind: "done", outcome: NOT_SAID, source: "speech" });
    expect(bySpeech.saidTogether).toBe(true);
    expect(bySpeech.latencyMs).toBeUndefined();

    const byCarer = reduceWord(toLastTry("carer"), { type: "carer", correct: true, at: 9 });
    expect(byCarer.phase).toEqual({ kind: "done", outcome: NOT_SAID, source: "carer" });
    expect(byCarer.saidTogether).toBe(true);

    const carerNo = reduceWord(toLastTry("carer"), { type: "carer", correct: false, at: 9 });
    expect(carerNo.phase).toEqual({ kind: "done", outcome: NOT_SAID, source: "carer" });
    expect(carerNo.saidTogether).toBe(false);

    // Solo, an unclear last try still goes to the carer to review.
    const unclear = reduceWord(toLastTry("solo"), { type: "heard", verdict: "close", heard: "चाक", at: 9 });
    expect(unclear.phase).toEqual({ kind: "done", outcome: NOT_SAID, source: "unsure" });
  });

  it("a word said at an earlier cue never gets the last try", () => {
    let s: WordState = startWord("carer", 0);
    s = reduceWord(s, { type: "silence", at: 1 });
    s = reduceWord(s, { type: "cueShown" });
    s = reduceWord(s, { type: "heard", verdict: "match", heard: "चाय", at: 2 });
    expect(s.saidTogether).toBeUndefined();
  });

  it("finishes at the cue level where the word was said", () => {
    let s = startWord("carer", 0);
    s = reduceWord(s, { type: "silence", at: 1 });
    s = reduceWord(s, { type: "cueShown" });
    s = reduceWord(s, { type: "heard", verdict: "match", heard: "चाय", at: 9 });
    expect(s.phase).toEqual({ kind: "done", outcome: 1, source: "speech" });
    expect(s.latencyMs).toBeUndefined();
    expect(s.firstError).toBe("none");
  });

  it("lets the carer overrule the recognizer either way", () => {
    let s = startWord("carer", 0);
    s = reduceWord(s, { type: "carer", correct: true, at: 1 });
    expect(s.phase).toEqual({ kind: "done", outcome: 0, source: "carer" });

    let t = startWord("carer", 0);
    t = reduceWord(t, { type: "carer", correct: false, at: 1 });
    expect(t.phase).toEqual({ kind: "cueing", cue: 1 });
  });

  it("marks a skipped word so it isn't logged, and records no error type for a carer 'no'", () => {
    const s = reduceWord(startWord("carer", 0), { type: "skip" });
    expect(s.phase).toEqual({ kind: "done", outcome: NOT_SAID, source: "skipped" });
    const t = reduceWord(startWord("carer", 0), { type: "carer", correct: false, at: 1 });
    expect(t.firstError).toBeUndefined();
  });

  it("ignores carer taps in solo mode", () => {
    const s = startWord("solo", 0);
    expect(reduceWord(s, { type: "carer", correct: true, at: 1 })).toBe(s);
  });
});

describe("schedule", () => {
  const today = 100;

  it("moves a word up a box and spaces it out when said alone", () => {
    let c: Card = newCard("w", today);
    c = reviewCard(c, 0, today);
    expect(c).toMatchObject({ box: 1, due: today + 1 });
    c = reviewCard(c, 0, today + 1);
    expect(c).toMatchObject({ box: 2, due: today + 3 });
  });

  it("brings a word back tomorrow and drops it a box when it wasn't said", () => {
    const c = reviewCard({ wordId: "w", box: 3, due: today, lastSeen: 0 }, NOT_SAID, today);
    expect(c).toMatchObject({ box: 2, due: today + 1 });
  });

  const word = (id: string, level: number, personal = false): Word => ({
    id, text: id, variants: [], sentence: "", level, kind: "noun", category: "x", personal, createdAt: 0,
  });

  it("plans due words first, a few new ones, and never words above the level", () => {
    const words = [word("a", 1), word("b", 1), word("c", 1, true), word("d", 2)];
    const cards = new Map([["a", { wordId: "a", box: 1, due: today, lastSeen: 0 }]]);
    const plan = planSession({ words, cards, today, level: 1, sessionsDone: 1, easeOff: false, usedProbes: new Set() });
    expect(plan.map((p) => p.word.id)).toEqual(["a", "c", "b"]); // due, then personal new first
    expect(plan.some((p) => p.word.id === "d")).toBe(false);
  });

  it("adds untrained check words every 4th session", () => {
    const words = Array.from({ length: 20 }, (_, i) => word(`w${i}`, 1));
    const plan = planSession({ words, cards: new Map(), today, level: 1, sessionsDone: 3, easeOff: false, usedProbes: new Set() });
    expect(plan.filter((p) => p.probe)).toHaveLength(2);
  });
});

describe("levels", () => {
  it("unlocks the next level at 80% said alone over 2 sessions", () => {
    expect(decideLevel([{ level: 1, trainedN: 10, trainedAlone: 8 }, { level: 1, trainedN: 10, trainedAlone: 9 }], 1)).toBe("up");
  });
  it("eases off at 40% or less", () => {
    expect(decideLevel([{ level: 2, trainedN: 10, trainedAlone: 4 }, { level: 2, trainedN: 10, trainedAlone: 3 }], 2)).toBe("easeOff");
  });
  it("waits for enough data", () => {
    expect(decideLevel([{ level: 1, trainedN: 10, trainedAlone: 10 }], 1)).toBe("tooFew");
    expect(decideLevel([{ level: 1, trainedN: 2, trainedAlone: 2 }, { level: 1, trainedN: 2, trainedAlone: 2 }], 1)).toBe("tooFew");
  });
});

describe("analysis", () => {
  const attempt = (cueLevel: number, extra: Partial<Attempt> = {}): Attempt => ({
    id: Math.random().toString(), sessionId: "s", wordId: `w${cueLevel}`, level: 1, category: "x",
    probe: false, cueLevel, source: "speech", at: 0, ...extra,
  });

  it("computes the Wilson interval", () => {
    const ci = wilson(8, 10);
    expect(ci.low).toBeCloseTo(0.49, 2);
    expect(ci.high).toBeCloseTo(0.943, 2);
    expect(wilson(0, 0)).toEqual({ low: 0, high: 1 });
  });

  it("takes the median", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it("counts cues, errors, check words and latency", () => {
    const r = analyseSession(
      [
        attempt(0, { latencyMs: 1200 }),
        attempt(0, { latencyMs: 2000 }),
        attempt(2, { firstError: "phonemic" }),
        attempt(4, { firstError: "semantic" }),
        attempt(0, { probe: true }),
        attempt(1, { source: "carer", firstError: "none" }),
      ],
      [],
      1,
    );
    expect(r.trainedN).toBe(5);
    expect(r.trainedAlone).toBe(2);
    expect(r.cueCounts).toEqual([2, 1, 1, 0, 1]);
    expect(r.errors).toEqual({ none: 1, phonemic: 1, semantic: 1, other: 0 });
    expect(r.medianLatencyMs).toBe(1600);
    expect(r.probeN).toBe(1);
    expect(r.probeAlone).toBe(1);
    expect(r.carerDecided).toBe(1);
    expect(r.trend).toBe("tooEarly");
    expect(r.focusWords).toEqual(["w4", "w2"]);
  });

  it("only calls a trend when the change is bigger than chance", () => {
    const past = [1, 2, 3].map(() => ({ level: 1, trainedN: 10, trainedAlone: 2 }));
    const strong = analyseSession(Array.from({ length: 12 }, () => attempt(0)), past, 1);
    expect(strong.trend).toBe("improving");
    const small = analyseSession([attempt(0), attempt(4)], past, 1);
    expect(small.trend).toBe("steady");
  });

  it("flags the therapist after 3 sessions with nothing said alone", () => {
    const past = [{ level: 1, trainedN: 5, trainedAlone: 0 }, { level: 1, trainedN: 5, trainedAlone: 0 }];
    expect(analyseSession([attempt(4), attempt(3)], past, 1).tellTherapist).toBe(true);
  });
});

describe("the carer overrules a word the recognizer accepted", () => {
  it("reopens it at the next cue and records what was heard as the first try", () => {
    let s: WordState = startWord("carer", 0);
    s = reduceWord(s, { type: "heard", verdict: "match", heard: "tea", at: 5 });
    expect(s.phase).toEqual({ kind: "done", outcome: 0, source: "speech" });
    s = reduceWord(s, { type: "overrule", heard: "tea", error: "semantic", at: 6 });
    expect(s.phase).toEqual({ kind: "cueing", cue: 1 });
    expect(s.latencyMs).toBeUndefined();
    expect(s.firstHeard).toBe("tea");
    expect(s.firstError).toBe("semantic");
  });

  it("on the last try it ends as the carer's 'not said'", () => {
    let s: WordState = startWord("carer", 0);
    for (let cue = 0; cue <= 3; cue++) {
      s = reduceWord(s, { type: "silence", at: 1 });
      s = reduceWord(s, { type: "cueShown" });
    }
    s = reduceWord(s, { type: "heard", verdict: "match", heard: "tea", at: 2 });
    expect(s.saidTogether).toBe(true);
    s = reduceWord(s, { type: "overrule", heard: "tea", at: 3 });
    expect(s.phase).toEqual({ kind: "done", outcome: NOT_SAID, source: "carer" });
    expect(s.saidTogether).toBe(false);
  });

  it("can't reopen a carer's own decision or a miss", () => {
    const carer = reduceWord(startWord("carer", 0), { type: "carer", correct: true, at: 1 });
    expect(reduceWord(carer, { type: "overrule", heard: "x", at: 2 })).toBe(carer);
    const skipped = reduceWord(startWord("carer", 0), { type: "skip" });
    expect(reduceWord(skipped, { type: "overrule", heard: "x", at: 2 })).toBe(skipped);
  });
});
