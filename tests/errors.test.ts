import { describe, expect, it } from "vitest";
import { classifyMiss, closeness, closenessFor, compareSounds, explainMiss } from "@/lib/errors";
import { aksharas } from "@/lib/match";
import type { Word } from "@/lib/types";

const w = (id: string, text: string, category: string): Word => ({
  id, text, variants: [], sentence: "", level: 1, kind: "noun", category, personal: false, createdAt: 0,
});
const tea = w("tea", "चाय", "drink");
const all = [tea, w("milk", "दूध", "drink"), w("water", "पानी", "drink"), w("phone", "फ़ोन", "thing")];

describe("aksharas", () => {
  it("splits words into spoken units", () => {
    expect(aksharas("चश्मा")).toEqual(["च", "श्मा"]);
    expect(aksharas("दवाई")).toEqual(["द", "वा", "ई"]);
    expect(aksharas("पलंग")).toEqual(["प", "लं", "ग"]);
  });
});

describe("classifyMiss (same rules as before the move)", () => {
  it("sorts first-try mistakes", () => {
    expect(classifyMiss("", tea, all)).toBe("none");
    expect(classifyMiss("चाक", tea, all)).toBe("phonemic");
    expect(classifyMiss("दूध", tea, all)).toBe("semantic");
    expect(classifyMiss("फ़ोन", tea, all)).toBe("other");
  });
  it("calls a known word from the same group a related word, even if it sounds alike", () => {
    const drinking = { ...w("drink", "drinking", "action"), kind: "verb" as const };
    const verbs = [drinking, { ...w("sleep", "sleeping", "action"), kind: "verb" as const }];
    expect(classifyMiss("sleeping", drinking, verbs)).toBe("semantic");
  });
});

describe("classifyMiss: group names and neighbours not in the word list", () => {
  // The cases that showed up in real practice data on 12 Dec ("coffee" for milk, "liquid" for water).
  const milk = w("milk", "milk", "drink");
  const water = w("water", "water", "drink");
  const roti = w("roti", "roti", "food");
  const enAll = [milk, water, roti, w("tea", "tea", "drink"), w("phone", "phone", "thing")];
  it("calls a neighbour or the group's name a related word", () => {
    expect(classifyMiss("coffee", milk, enAll)).toBe("semantic");
    expect(classifyMiss("liquid", water, enAll)).toBe("semantic");
    expect(classifyMiss("food", roti, enAll)).toBe("semantic");
    expect(classifyMiss("it's dal", roti, enAll)).toBe("semantic");
    expect(classifyMiss("खाना", w("roti-hi", "रोटी", "food"), all)).toBe("semantic");
  });
  it("leaves other groups and the picture's own name in another language alone", () => {
    expect(classifyMiss("coffee", roti, enAll)).toBe("other");
    expect(classifyMiss("I don't know what this is", water, enAll)).toBe("other");
    expect(classifyMiss("I don't know what this is", w("tea", "tea", "drink"), enAll)).toBe("other");
    // दूध is milk itself, in Hindi: the right word in another language, not a related one.
    expect(classifyMiss("दूध", milk, enAll)).not.toBe("semantic");
  });
  it("still finds sound mistakes", () => {
    expect(classifyMiss("fun", w("phone", "phone", "thing"), enAll)).toBe("phonemic");
  });
});

describe("compareSounds and explainMiss", () => {
  it("compares the first and last sounds", () => {
    expect(compareSounds("चाक", "चाय")).toEqual({ sameStart: true, sameEnd: false });
    expect(compareSounds("यह चाक है", "चाय")).toEqual({ sameStart: true, sameEnd: false });
    expect(compareSounds("गाय", "चाय")).toEqual({ sameStart: false, sameEnd: true });
    expect(compareSounds("chak", "चाय")).toEqual({ sameStart: true, sameEnd: false });
    expect(compareSounds("bucket", "basket")).toEqual({ sameStart: true, sameEnd: true });
  });

  it("explains a mistake in the family's language", () => {
    expect(explainMiss("चाक", "चाय", "phonemic", "hi")).toBe("पहली आवाज़ सही, आख़िर अलग");
    expect(explainMiss("गाय", "चाय", "other", "mr")).toBe("शेवटचा आवाज बरोबर, सुरुवात वेगळी");
    expect(explainMiss("दूध", "चाय", "semantic", "en")).toBe("Another word from the same group");
    expect(explainMiss("", "चाय", "none", "hi")).toBe("कुछ नहीं सुना");
    expect(explainMiss("फ़ोन", "चाय", "other", "en")).toBe("A different word");
    // single English letters matching by chance say nothing about sounds
    expect(explainMiss("zebra", "water", "other", "en")).toBe("A different word");
    // the carer overruled a word the recognizer heard correctly
    expect(explainMiss("medicine", "medicine", "other", "en")).toBe("Heard as the word, but the carer judged it not right");
    expect(explainMiss("चाय", "चाय", "other", "hi")).toBe("ऐप ने सही शब्द सुना, पर देखभाल करने वाले ने गलत माना");
  });
});

describe("closeness (how close the app heard a try; therapist report only)", () => {
  it("gives fixed values for the right word and for silence", () => {
    expect(closeness("चाय", "चाय")).toBe(100);
    expect(closeness("यह चाय है", "चाय")).toBe(100);
    expect(closeness("", "चाय")).toBe(0);
    expect(closeness("   ", "चाय")).toBe(0);
  });
  it("scores Hindi by aksharas: shared sounds, first sound, last sound", () => {
    // By aksharas [चा, क] vs [चा, य]: half shared (30) + first sound (20) = 50;
    // by letters "cak" vs "cay": two of three shared (40) + first (20) = 60. The better counts.
    expect(closeness("चाक", "चाय")).toBe(60);
    expect(closeness("यह चाक है", "चाय")).toBe(60);
    expect(closeness("गाय", "चाय")).toBe(60);
    expect(closeness("फ़ोन", "चाय")).toBe(0);
  });
  it("gives a rhyme credit even when no whole syllable matches", () => {
    expect(closeness("सोना", "फ़ोन")).toBe(60);
    expect(closeness("चाक", "चहा")).toBe(60);
  });
  it("works for Marathi", () => {
    // one vowel apart, same first and last letters
    expect(closeness("पाळी", "पोळी")).toBe(85);
  });
  it("works for English and mixed scripts, by rough Latin spelling", () => {
    expect(closeness("water", "waiter")).toBe(90); // one letter apart, same start and end
    expect(closeness("bucket", "basket")).toBe(80);
    expect(closeness("dog", "cow")).toBe(20);
    expect(closeness("chak", "चाय")).toBe(60);
  });
  it("joins pieces of a split word before scoring", () => {
    expect(closeness("med is scene", "medicine")).toBe(90);
    expect(closeness("mad e sim", "medicine")).toBe(55);
    const medicine = { ...w("med", "medicine", "health") };
    expect(classifyMiss("med is scene", medicine, [medicine])).toBe("phonemic");
  });
  it("never gives a wrong word 100", () => {
    expect(closeness("waters", "water")).toBeLessThan(100);
  });
  it("gives no score for a related word, and 100 for an accepted variant", () => {
    expect(closenessFor("दूध", tea, all)).toBeNull();
    expect(closenessFor("चाक", tea, all)).toBe(60);
    expect(closenessFor(undefined, tea, all)).toBe(0);
    expect(closenessFor("chai", { ...tea, variants: ["chai"] }, all)).toBe(100);
  });
});
