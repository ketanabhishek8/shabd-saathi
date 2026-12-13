import { describe, expect, it } from "vitest";
import { levelProgress, decideLevel, MAX_LEVEL } from "@/lib/levels";

const s = (level: number, trainedN: number, trainedAlone: number) => ({ level, trainedN, trainedAlone });

describe("levelProgress", () => {
  it("has no rate before any session at this level", () => {
    expect(levelProgress([s(1, 6, 6)], 2)).toEqual({ rate: null, sessions: 0, enough: false, top: false });
  });

  it("counts only the last two sessions at the current level", () => {
    const p = levelProgress([s(1, 6, 0), s(1, 6, 3), s(1, 4, 4)], 1);
    expect(p.sessions).toBe(2);
    expect(p.rate).toBeCloseTo(0.7);
    expect(p.enough).toBe(true);
  });

  it("is not enough after one session", () => {
    expect(levelProgress([s(1, 6, 6)], 1).enough).toBe(false);
  });

  it("agrees with decideLevel on when to unlock", () => {
    const recent = [s(1, 5, 4), s(1, 5, 4)];
    const p = levelProgress(recent, 1);
    expect(p.enough && p.rate! >= 0.8).toBe(decideLevel(recent, 1) === "up");
  });

  it("marks the top level", () => {
    expect(levelProgress([], MAX_LEVEL).top).toBe(true);
  });
});
