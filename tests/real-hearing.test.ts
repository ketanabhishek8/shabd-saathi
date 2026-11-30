// Real speech: what Chrome's recognizer (the one the app uses) wrote when a person
// read these lines aloud on 30 Nov 2026, in Hindi, Marathi and English
// (tests/fixtures/realHearing.json). The matcher must keep handling them.

import { describe, expect, it } from "vitest";
import { blankWord, cleanDictation, matchUtterance } from "@/lib/match";
import cases from "./fixtures/realHearing.json";

// The one recognizer mistake: "मुझे पानी चाहिए" came back as "मुझे अपनी चाहिए" (a different real
// word). It must stay a near-miss, not a match: accepting "अपनी" for पानी would also accept a
// patient who really said "अपनी". The carer sees what was heard and can overrule.
const RECOGNIZER_MISTAKES = new Set(["मुझे पानी चाहिए"]);

describe("real speech through Chrome's recognizer", () => {
  it("accepts every line the recognizer got right, in all three languages", () => {
    const missed = cases
      .filter((c) => !RECOGNIZER_MISTAKES.has(c.say))
      .filter((c) => matchUtterance(c.alts, { text: c.target }).verdict !== "match")
      .map((c) => `${c.lang}: ${c.say} -> ${c.alts[0]}`);
    expect(missed).toEqual([]);
    expect(new Set(cases.map((c) => c.lang))).toEqual(new Set(["hi", "mr", "en"]));
  });

  it("treats the recognizer's wrong word as a near-miss, not a match", () => {
    for (const c of cases.filter((x) => RECOGNIZER_MISTAKES.has(x.say))) {
      expect(matchUtterance(c.alts, { text: c.target }).verdict).toBe("close");
    }
  });

  it("puts the blank in the right place in every spoken cue sentence", () => {
    for (const c of cases.filter((x) => x.kind === "cue sentence")) {
      const s = blankWord(cleanDictation(c.alts[0]), c.target);
      expect(s, c.say).toContain("___");
      expect(s.toLowerCase(), c.say).not.toContain(c.target.toLowerCase());
    }
  });
});
