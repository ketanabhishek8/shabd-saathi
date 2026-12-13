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

import { interpretListen, listenSessions } from "../lib/listen";

describe("reading a listening session", () => {
  const e = (correct: boolean, wrong?: "related" | "unrelated", at = Date.now(), session?: string, touches = 1): ListenEntry => ({ id: Math.random().toString(), at, wordId: "w", correct, touches, wrong, session });
  const many = (right: number, wrongN: number, kind: "related" | "unrelated" = "unrelated") => [...Array(right)].map(() => e(true)).concat([...Array(wrongN)].map(() => e(false, kind)));

  it("says there is too little to read below four pictures", () => {
    expect(interpretListen(many(2, 1), [], "en").level).toBe("few");
  });

  it("reads 5 of 6 as good, 3 of 6 as mixed and 2 of 6 as close to guessing, with a careful note", () => {
    expect(interpretListen(many(5, 1), [], "en").level).toBe("good");
    expect(interpretListen(many(3, 3), [], "en").level).toBe("mixed");
    const low = interpretListen(many(2, 4), [], "en");
    expect(low.level).toBe("low");
    expect(low.headline).toMatch(/guessing/);
    expect(low.headline).toMatch(/not a test/);
  });

  it("names related mix-ups, and unrelated ones, differently", () => {
    expect(interpretListen(many(3, 3, "related"), [], "en").lines.join(" ")).toMatch(/same group/);
    expect(interpretListen(many(3, 3, "unrelated"), [], "en").lines.join(" ")).toMatch(/unrelated/);
  });

  it("compares with earlier sessions only when there are enough earlier pictures", () => {
    expect(interpretListen(many(5, 1), many(2, 4), "en").lines.join(" ")).toMatch(/Better than/);
    expect(interpretListen(many(2, 4), many(5, 1), "en").lines.join(" ")).toMatch(/Lower than/);
    expect(interpretListen(many(4, 2), many(4, 2), "en").lines.join(" ")).toMatch(/About the same/);
    expect(interpretListen(many(4, 2), many(2, 1), "en").lines.join(" ")).not.toMatch(/earlier sessions/);
  });

  it("works in Hindi and Marathi too", () => {
    expect(interpretListen(many(5, 1), [], "hi").headline).toMatch(/समझ/);
    expect(interpretListen(many(5, 1), [], "mr").headline).toMatch(/समज/);
  });

  it("groups entries by session, or by 30-minute gaps when there is no session id", () => {
    const t0 = 1_000_000_000_000;
    const a = [e(true, undefined, t0, "s1"), e(false, "related", t0 + 1000, "s1"), e(true, undefined, t0 + 5000, "s2")];
    expect(listenSessions(a).map((g) => g.length)).toEqual([2, 1]);
    const b = [e(true, undefined, t0), e(true, undefined, t0 + 60_000), e(true, undefined, t0 + 3 * 3_600_000)];
    expect(listenSessions(b).map((g) => g.length)).toEqual([2, 1]);
  });
});
