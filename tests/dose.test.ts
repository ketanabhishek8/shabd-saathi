import { describe, expect, it } from "vitest";
import { summariseDose, weekStart } from "@/lib/dose";

const at = (y: number, m: number, d: number, h = 10) => new Date(y, m - 1, d, h).getTime();
const session = (start: number, minutes: number) => ({ startedAt: start, endedAt: start + minutes * 60_000 });

describe("practice dose", () => {
  it("starts the week on Monday", () => {
    // Sunday 29 Nov 2026 belongs to the week starting Monday 23 Nov
    expect(weekStart(at(2026, 11, 29))).toBe(new Date(2026, 10, 23).getTime());
  });

  it("counts practice days and minutes this week, and total hours", () => {
    const now = at(2026, 11, 29, 20);
    const s = [
      session(at(2026, 11, 16), 60), // previous week
      session(at(2026, 11, 23), 15), // Monday
      session(at(2026, 11, 23, 18), 10), // Monday again
      session(at(2026, 11, 26), 20), // Thursday
    ];
    const d = summariseDose(s, now);
    expect(d.weekDays).toEqual([true, false, false, true, false, false, false]);
    expect(d.daysThisWeek).toBe(2);
    expect(d.minutesThisWeek).toBe(45);
    expect(d.totalHours).toBe(1.8);
  });
});

import { lowMoodPattern } from "@/lib/mood";

describe("mood pattern", () => {
  it("flags 2 low ratings in the last 3 rated sessions", () => {
    expect(lowMoodPattern([3, 1, undefined, 1])).toBe(true);
    expect(lowMoodPattern([1, 1, 3, 3, 2])).toBe(false);
    expect(lowMoodPattern([1])).toBe(false);
    expect(lowMoodPattern([undefined, undefined])).toBe(false);
  });
});
