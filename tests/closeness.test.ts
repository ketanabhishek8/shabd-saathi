import { describe, expect, it } from "vitest";
import { firstTryCloseness, gettingCloser, probeCloseness } from "@/lib/closeness";
import type { Attempt, ProbeResult, Word } from "@/lib/types";

const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 12, 6);
const w = (id: string, text: string, category = "drink"): Word => ({
  id, text, variants: [], sentence: "", level: 1, kind: "noun", category, personal: false, createdAt: 0,
});
const tea = w("tea", "चाय");
const milk = w("milk", "दूध");
const words = [tea, milk, w("phone", "फ़ोन", "thing")];
let n = 0;
const at = (wordId: string, cueLevel: number, daysAgo: number, firstHeard?: string, source: "speech" | "carer" = "speech"): Attempt => ({
  id: `a${n++}`, sessionId: "s", wordId, level: 1, category: "drink", probe: false, cueLevel, source, at: now - daysAgo * DAY,
  ...(firstHeard !== undefined ? { firstHeard } : {}),
});

describe("firstTryCloseness", () => {
  it("scores first tries, and skips what can't be scored fairly", () => {
    expect(firstTryCloseness(at("tea", 0, 1, "चाय"), tea, words)).toBe(100);
    expect(firstTryCloseness(at("tea", 2, 1, "चाक"), tea, words)).toBe(60);
    expect(firstTryCloseness(at("tea", 4, 1), tea, words)).toBe(0); // nothing heard by the mic
    expect(firstTryCloseness(at("tea", 4, 1, undefined, "carer"), tea, words)).toBeNull(); // carer buttons, no mic
    expect(firstTryCloseness(at("tea", 1, 1, "दूध"), tea, words)).toBeNull(); // related word
    expect(firstTryCloseness(at("tea", 1, 1, "चाय"), tea, words)).toBeNull(); // heard right, carer said no
    expect(firstTryCloseness(at("tea", 1, 1, "चाक"), undefined, words)).toBeNull();
  });
});

describe("probeCloseness", () => {
  const p = (correct: boolean, heard?: string): ProbeResult => ({ id: "p", round: 0, wordId: "tea", control: false, correct, heard, source: "speech", at: now });
  it("uses the same rules for the naming check", () => {
    expect(probeCloseness(p(true, "चाय"), tea, words)).toBe(100);
    expect(probeCloseness(p(false, "चाक"), tea, words)).toBe(60);
    expect(probeCloseness(p(false), tea, words)).toBe(0);
    expect(probeCloseness(p(false, "दूध"), tea, words)).toBeNull();
  });
});

describe("gettingCloser", () => {
  it("shows a word getting closer week by week, even while it's still not said alone", () => {
    const rows = gettingCloser(
      [at("tea", 4, 25, ""), at("tea", 4, 24, "फ़ोन"), at("tea", 3, 16, "गाय"), at("tea", 2, 9, "चाक"), at("tea", 2, 2, "चाक"), at("tea", 1, 1, "चाक")],
      words,
      now,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].item).toBe("चाय");
    expect(rows[0].tries).toBe(6);
    expect(rows[0].weeks.map((x) => x.close)).toEqual([0, 60, 60, 60]);
    expect(rows[0].weeks.map((x) => x.cue)).toEqual([4, 3, 2, 1.5]);
  });
  it("leaves out words with fewer than 3 tries, words always said alone, old tries and check words", () => {
    const rows = gettingCloser(
      [
        at("milk", 0, 1, "दूध"), at("milk", 0, 2, "दूध"), at("milk", 0, 3, "दूध"),
        at("phone", 2, 1, "फोम"), at("phone", 2, 2, "फोम"),
        at("tea", 2, 40, "चाक"), at("tea", 2, 41, "चाक"), at("tea", 2, 42, "चाक"),
        { ...at("tea", 2, 1, "चाक"), probe: true },
      ],
      words,
      now,
    );
    expect(rows).toEqual([]);
  });
  it("shows an empty week as no data, not as zero", () => {
    const rows = gettingCloser([at("tea", 2, 1, "चाक"), at("tea", 2, 2, "चाक"), at("tea", 3, 3, "चाक")], words, now);
    expect(rows[0].weeks.slice(0, 3)).toEqual([{ close: null, cue: null, n: 0 }, { close: null, cue: null, n: 0 }, { close: null, cue: null, n: 0 }]);
    expect(rows[0].weeks[3]).toEqual({ close: 60, cue: 2.3, n: 3 });
  });
});
