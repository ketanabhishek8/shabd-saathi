import { describe, expect, it } from "vitest";
import { attemptsCsv, minutesLabel } from "@/lib/stats";
import { reduceWord, startWord, NOT_SAID, type WordState } from "@/lib/session";
import type { Attempt, Word } from "@/lib/types";

const word = (id: string, text: string): Word => ({
  id, text, variants: [], sentence: "", level: 1, kind: "noun", category: "x", personal: true, createdAt: 0,
});
const attempt = (wordId: string, at: number): Attempt => ({
  id: wordId, sessionId: "s", wordId, level: 1, category: "x", probe: false, cueLevel: 0, source: "carer", at,
});

describe("CSV export", () => {
  it("neutralises cells a spreadsheet would run as formulas", () => {
    const words = new Map([["w", word("w", '=HYPERLINK("http://evil","x")')]]);
    const csv = attemptsCsv([attempt("w", Date.now())], words);
    expect(csv).toContain(`"'=HYPERLINK(""http://evil"",""x"")"`);
    expect(csv).not.toMatch(/,"=/);
  });

  it("uses the local date, not UTC", () => {
    const at = new Date(2026, 10, 29, 0, 18).getTime(); // 29 Nov, 00:18 local
    const csv = attemptsCsv([attempt("w", at)], new Map([["w", word("w", "tea")]]));
    expect(csv.split("\n")[1]).toMatch(/^"2026-11-29","00:18"/);
  });
});

describe("minutes label", () => {
  it("never says 0 min for a session that happened", () => {
    expect(minutesLabel(20_000, 1)).toBe("< 1 min");
    expect(minutesLabel(0, 0)).toBe("0 min");
    expect(minutesLabel(5 * 60_000, 2)).toBe("5 min");
  });
});

describe("carer decisions", () => {
  it("records a carer 'no' on the last cue as the carer's decision", () => {
    let s: WordState = startWord("carer", 0);
    for (let cue = 0; cue <= 3; cue++) { // the three cues, then the last "say it with me"
      s = reduceWord(s, { type: "carer", correct: false, at: 1 });
      s = reduceWord(s, { type: "cueShown" });
    }
    s = reduceWord(s, { type: "carer", correct: false, at: 2 });
    expect(s.phase).toEqual({ kind: "done", outcome: NOT_SAID, source: "carer" });
  });
});
