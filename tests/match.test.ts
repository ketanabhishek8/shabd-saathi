import { describe, expect, it } from "vitest";
import { devKey, editDistance, firstAkshara, matchUtterance, normalize, toLatin } from "@/lib/match";

describe("normalize and keys", () => {
  it("drops nukta, zero-width characters and danda", () => {
    expect(normalize("फ़ोन।")).toBe("फोन");
    expect(normalize("क्‍ष")).toBe("क्ष");
  });

  it("treats long and short vowels, chandrabindu and anusvara alike", () => {
    expect(devKey("पानी")).toBe(devKey("पानि"));
    expect(devKey("चाँद")).toBe(devKey("चांद"));
    expect(devKey("दूध")).toBe(devKey("दुध"));
  });

  it("merges श/ष/स and Marathi ळ/ल", () => {
    expect(devKey("चश्मा")).toBe(devKey("चस्मा"));
    expect(devKey("केळ")).toBe(devKey("केल"));
  });

  it("transliterates loanwords roughly", () => {
    expect(toLatin("फोन")).toBe("fon");
    expect(toLatin("चाय")).toBe("chay");
  });

  it("computes edit distance over code points", () => {
    expect(editDistance("चाय", "चाय")).toBe(0);
    expect(editDistance("चाय", "चाक")).toBe(1);
    expect(editDistance("", "abc")).toBe(3);
  });
});

describe("matchUtterance", () => {
  const chai = { text: "चाय", variants: ["चहा"] };

  it("matches the word inside a sentence", () => {
    expect(matchUtterance(["यह चाय है"], chai).verdict).toBe("match");
  });

  it("matches a carer-listed variant (Marathi चहा)", () => {
    expect(matchUtterance(["चहा"], chai).verdict).toBe("match");
  });

  it("checks every alternative, not just the first", () => {
    expect(matchUtterance(["चार", "चाय"], chai).verdict).toBe("match");
  });

  it("calls a one-sound slip close, not correct", () => {
    const r = matchUtterance(["चाक"], chai);
    expect(r.verdict).toBe("close");
    expect(r.distance).toBe(1);
  });

  it("says no for an unrelated word or silence", () => {
    expect(matchUtterance(["कुर्सी"], chai).verdict).toBe("no");
    expect(matchUtterance([], chai).verdict).toBe("no");
    expect(matchUtterance(["  "], chai).verdict).toBe("no");
  });

  it("matches a Devanagari target heard in Latin script", () => {
    expect(matchUtterance(["my phone"], { text: "फ़ोन" }).verdict).toBe("match");
  });

  it("matches multi-word targets such as names", () => {
    expect(matchUtterance(["ये रोहित भैया हैं"], { text: "रोहित भैया" }).verdict).toBe("match");
  });

  it("does not accept a longer different word that merely contains the target", () => {
    expect(matchUtterance(["आमदनी"], { text: "आम" }).verdict).not.toBe("match");
  });
});

describe("firstAkshara", () => {
  it("returns the first sound unit", () => {
    expect(firstAkshara("चश्मा")).toBe("च");
    expect(firstAkshara("स्टूल")).toBe("स्टू");
    expect(firstAkshara("आम")).toBe("आ");
    expect(firstAkshara("दवाई")).toBe("द");
    expect(firstAkshara("कीबोर्ड")).toBe("की");
    expect(firstAkshara("phone")).toBe("pho");
    expect(firstAkshara("tea")).toBe("te");
    expect(firstAkshara("glasses")).toBe("gla");
  });
});

describe("English", () => {
  it("matches English words inside a sentence, and listed variants", () => {
    expect(matchUtterance(["it is tea"], { text: "tea", variants: ["chai"] }).verdict).toBe("match");
    expect(matchUtterance(["chai"], { text: "tea", variants: ["chai"] }).verdict).toBe("match");
    expect(matchUtterance(["my spectacles"], { text: "glasses", variants: ["spectacles"] }).verdict).toBe("match");
    expect(matchUtterance(["he is eating"], { text: "eating", variants: ["eat"] }).verdict).toBe("match");
  });

  it("is not fooled by capitals or punctuation", () => {
    expect(matchUtterance(["Umbrella!"], { text: "umbrella" }).verdict).toBe("match");
  });

  it("calls a near miss close and a different word no", () => {
    expect(matchUtterance(["chain"], { text: "chair" }).verdict).toBe("close");
    expect(matchUtterance(["window"], { text: "chair" }).verdict).toBe("no");
  });
});
