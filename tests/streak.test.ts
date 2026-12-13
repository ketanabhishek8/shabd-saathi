import { describe, expect, it } from "vitest";
import { streaks } from "@/lib/streak";

const at = (m: number, d: number, h = 10) => new Date(2026, m - 1, d, h).getTime();

describe("streaks", () => {
  it("is zero with no sessions", () => {
    expect(streaks([], at(12, 12))).toEqual({ current: 0, longest: 0, today: false });
  });
  it("counts days in a row up to today, once per day", () => {
    const s = streaks([at(12, 10), at(12, 11), at(12, 12, 8), at(12, 12, 19)], at(12, 12, 21));
    expect(s).toEqual({ current: 3, longest: 3, today: true });
  });
  it("stays alive through today when today isn't done yet", () => {
    expect(streaks([at(12, 10), at(12, 11)], at(12, 12, 9)).current).toBe(2);
  });
  it("breaks after a missed day but remembers the longest run", () => {
    const s = streaks([at(12, 1), at(12, 2), at(12, 3), at(12, 4), at(12, 5), at(12, 9), at(12, 10)], at(12, 12));
    expect(s.current).toBe(0);
    expect(s.longest).toBe(5);
  });
  it("runs across a month end", () => {
    expect(streaks([at(11, 30), at(12, 1), at(12, 2)], at(12, 2, 20)).current).toBe(3);
  });
});
