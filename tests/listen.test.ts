// Listening: three pictures, one right, with a related distractor where one exists.

import { describe, expect, it } from "vitest";
import { STARTER, starterWords } from "../lib/starter";
import { buildRounds, pointable, summariseListen, wrongKind, type ListenEntry } from "../lib/listen";

const words = starterWords("en", 0);
const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("listening (picture pointing)", () => {
  it("only offers words that have a picture and are not categories", () => {
    const pool = pointable(words);
    expect(pool.length).toBeGreaterThan(30);
    expect(pool.every((w) => w.kind !== "category" && w.photo)).toBe(true);
  });

  it("builds rounds of three different pictures with the target among them", () => {
    const rounds = buildRounds(words, 6, 5, seeded());
    expect(rounds).toHaveLength(6);
    for (const r of rounds) {
      expect(r.options).toHaveLength(3);
      expect(new Set(r.options.map((w) => w.id)).size).toBe(3);
      expect(r.options.some((w) => w.id === r.target.id)).toBe(true);
    }
  });

  it("gives a distractor from the same category when there is one", () => {
    const rounds = buildRounds(words, 20, 5, seeded(7));
    const tea = rounds.find((r) => r.target.id === "starter-tea");
    if (tea) expect(tea.options.some((w) => w.id !== tea.target.id && w.category === tea.target.category)).toBe(true);
    expect(rounds.some((r) => r.options.filter((w) => w.category === r.target.category).length >= 2)).toBe(true);
  });

  it("keeps actions with actions", () => {
    const rounds = buildRounds(words, 40, 5, seeded(3));
    for (const r of rounds.filter((x) => x.target.kind === "verb")) expect(r.options.every((w) => w.kind === "verb")).toBe(true);
  });

  it("stays within the levels the patient has reached", () => {
    const rounds = buildRounds(words, 8, 1, seeded(5));
    expect(rounds.every((r) => r.target.level <= 1)).toBe(true);
  });

  it("returns nothing when there are too few pictures", () => {
    expect(buildRounds(words.slice(0, 2), 6, 5)).toEqual([]);
  });

  it("names a wrong touch as related or unrelated, and summarises against chance", () => {
    const tea = words.find((w) => w.id === "starter-tea")!;
    const milk = words.find((w) => w.id === "starter-milk")!;
    const chair = words.find((w) => w.id === "starter-chair")!;
    expect(wrongKind(tea, milk)).toBe("related");
    expect(wrongKind(tea, chair)).toBe("unrelated");
    const now = Date.now();
    const e = (correct: boolean, wrong?: "related" | "unrelated"): ListenEntry => ({ id: String(Math.random()), at: now, wordId: "w", correct, touches: 1, wrong });
    const s = summariseListen([e(true), e(true), e(false, "related"), e(false, "unrelated")]);
    expect(s).toMatchObject({ tried: 4, correct: 2, related: 1 });
    expect(s.share).toBeCloseTo(0.5);
    expect(STARTER.length).toBeGreaterThan(0);
  });
});
