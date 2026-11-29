import { describe, expect, it } from "vitest";
import { checkDue, chooseProbeSet, maintenance, summariseProbes } from "@/lib/probes";
import type { Attempt, Card, ProbeResult, Word } from "@/lib/types";

const DAY = 86_400_000;
const word = (id: string, level: number, personal = false, createdAt = 0): Word => ({
  id, text: id, variants: [], sentence: "", level, kind: "noun", category: "x", personal, createdAt,
});
const probe = (round: number, wordId: string, correct: boolean, at: number, control = false): ProbeResult => ({
  id: `${round}-${wordId}`, round, wordId, control, correct, source: "carer", at,
});

describe("choosing the check words", () => {
  it("takes practised words first, then untrained non-personal controls", () => {
    const words = [
      ...Array.from({ length: 12 }, (_, i) => word(`t${i}`, 1, i < 2, i)),
      word("c1", 2, false, 20), word("c2", 2, false, 21), word("c3", 2, false, 22), word("c4", 2, false, 23),
    ];
    const set = chooseProbeSet(words, new Map<string, Card>(), 1, new Set());
    expect(set.trained).toHaveLength(10);
    expect(set.trained.slice(0, 2)).toEqual(["t0", "t1"]); // personal first
    expect(set.control).toHaveLength(3);
    expect(set.control.every((id) => id.startsWith("t") || id.startsWith("c"))).toBe(true);
    expect(set.control.some((id) => set.trained.includes(id))).toBe(false);
  });
});

describe("same-word progress", () => {
  it("compares the latest check with the baseline on the same words", () => {
    const start = 1_000 * DAY;
    const results = [
      ...["a", "b", "c", "d"].map((w, i) => probe(0, w, i < 1, start)), // baseline 1/4
      probe(0, "x", false, start, true),
      ...["a", "b", "c", "d"].map((w, i) => probe(1, w, i < 3, start + 8 * DAY)), // 3/4
      probe(1, "x", false, start + 8 * DAY, true),
    ];
    const s = summariseProbes(results, start + DAY);
    expect(s.baselineRounds).toBe(1);
    expect(s.baselineTrained).toBe(0.25);
    expect(s.changeTrained).toBe(50);
    expect(s.changeControl).toBe(0);
    expect(s.effectSize).toBeNull(); // needs 2+ varying baseline rounds
  });

  it("computes an effect size with two or more varying baselines", () => {
    const t = 1_000 * DAY;
    const r = (round: number, k: number, at: number) =>
      Array.from({ length: 10 }, (_, i) => probe(round, `w${i}`, i < k, at));
    const s = summariseProbes([...r(0, 1, t), ...r(1, 3, t + DAY), ...r(2, 8, t + 9 * DAY)], t + 2 * DAY);
    // baseline counts 1 and 3 (mean 2, SD 1.41); post 8 → (8 - 2) / 1.41 = 4.2
    expect(s.effectSize).toBe(4.2);
  });
});

describe("when a check is due", () => {
  const now = 2_000 * DAY;
  it("asks for a baseline before any check or practice", () => {
    expect(checkDue([], [], now)).toBe("baseline");
  });
  it("asks weekly once a week has passed and practice happened since", () => {
    const last = probe(0, "a", true, now - 8 * DAY);
    expect(checkDue([last], [now - 3 * DAY], now)).toBe("weekly");
    expect(checkDue([last], [], now)).toBeNull();
    expect(checkDue([probe(0, "a", true, now - 2 * DAY)], [now - DAY], now)).toBeNull();
  });
});

describe("maintenance", () => {
  const a = (wordId: string, cueLevel: number, at: number): Attempt => ({
    id: `${wordId}${at}`, sessionId: "s", wordId, level: 1, category: "x", probe: false, cueLevel, source: "carer", at,
  });
  it("counts words still said alone a week later", () => {
    const m = maintenance([a("w", 0, 0), a("w", 0, 7 * DAY), a("v", 0, 0), a("v", 2, 8 * DAY), a("u", 0, 0), a("u", 0, DAY)]);
    expect(m).toEqual({ kept: 1, total: 2 });
  });
});
