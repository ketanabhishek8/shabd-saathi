import { describe, expect, it } from "vitest";
import { classifyMiss, compareSounds, explainMiss } from "@/lib/errors";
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
