import { describe, expect, it } from "vitest";
import { starterWords } from "@/lib/starter";
import { blankWord, cleanDictation, devKey, editDistance, firstAkshara, matchUtterance, normalize, toLatin } from "@/lib/match";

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

describe("व and ब stay different sounds", () => {
  it("does not accept ब for व, or the reverse", () => {
    expect(matchUtterance(["बन"], { text: "वन" }).verdict).not.toBe("match");
    expect(matchUtterance(["वाल"], { text: "बाल" }).verdict).not.toBe("match");
    expect(matchUtterance(["दबाई"], { text: "दवाई" }).verdict).not.toBe("match");
  });
  it("still accepts the same word, and a near miss counts as close, not said", () => {
    expect(matchUtterance(["दवाई"], { text: "दवाई" }).verdict).toBe("match");
    expect(matchUtterance(["चावल"], { text: "चावल" }).verdict).toBe("match");
    expect(matchUtterance(["बन"], { text: "वन" }).verdict).toBe("close");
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

describe("cleanDictation", () => {
  it("drops a starting filler and closing punctuation", () => {
    expect(cleanDictation("अं चाय।")).toBe("चाय");
    expect(cleanDictation("  umm   tea. ")).toBe("tea");
    expect(cleanDictation("सुबह गरम चाय पीते हैं।")).toBe("सुबह गरम चाय पीते हैं");
  });
  it("keeps a filler if it's the only word", () => {
    expect(cleanDictation("अं")).toBe("अं");
  });
});

describe("blankWord (cue sentence from what the carer said)", () => {
  it("blanks the word in Hindi, Marathi and English", () => {
    expect(blankWord("सुबह गरम चाय पीते हैं", "चाय")).toBe("सुबह गरम ___ पीते हैं");
    expect(blankWord("सकाळी गरम चहा घेतात", "चहा")).toBe("सकाळी गरम ___ घेतात");
    expect(blankWord("In the morning we drink hot tea", "tea")).toBe("In the morning we drink hot ___");
  });
  it("finds the word even when the recognizer spells it differently", () => {
    expect(blankWord("प्यास लगी है, पानि दीजिए", "पानी")).toBe("प्यास लगी है, ___ दीजिए");
    expect(blankWord("बेटे से phone पर बात करो", "फ़ोन")).toBe("बेटे से ___ पर बात करो");
  });
  it("keeps an attached ending (Marathi)", () => {
    expect(blankWord("रात्री पलंगावर झोपतात", "पलंग")).toBe("रात्री ___वर झोपतात");
    expect(blankWord("मुलाशी फोनवर बोला", "फोन")).toBe("मुलाशी ___वर बोला");
  });
  it("handles a two-word name, an existing blank, and a sentence without the word", () => {
    expect(blankWord("रोज़ सुबह राम काका आते हैं", "राम काका")).toBe("रोज़ सुबह ___ आते हैं");
    expect(blankWord("सुबह ___ पीते हैं", "चाय")).toBe("सुबह ___ पीते हैं");
    expect(blankWord("यह बहुत अच्छा है", "चाय")).toBe("यह बहुत अच्छा है ___");
  });
});

describe("a lone English 'tea' (recognizers often write it as a letter)", () => {
  const tea = starterWords("en", 0).find((w) => w.id === "starter-tea")!;
  it("accepts the ways a recognizer writes it", () => {
    for (const h of ["tea", "Tea.", "T", "t.", "tee", "Ti", "it's tea", "टी"]) expect(matchUtterance([h], tea).verdict, h).toBe("match");
  });
  it("still refuses look-alikes", () => {
    for (const h of ["the", "it", "to", "tree", "teeth", "key"]) expect(matchUtterance([h], tea).verdict, h).not.toBe("match");
    // An apostrophe must not leave a stray "t" ("don't" once counted as tea).
    for (const h of ["I don't know what this is", "can't", "won’t say", "isn't it"]) expect(matchUtterance([h], tea).verdict, h).not.toBe("match");
  });
});

describe("a long word the recognizer split into pieces", () => {
  it("accepts the pieces of a correctly said word", () => {
    expect(matchUtterance(["medi sin"], { text: "medicine" }).verdict).toBe("match");
    expect(matchUtterance(["चा य"], { text: "चाय" }).verdict).toBe("match");
  });
  it("calls near pieces a near miss, not a different word", () => {
    expect(matchUtterance(["med is scene"], { text: "medicine" }).verdict).toBe("close");
  });
  it("reads an English soft c as s, without touching ch", () => {
    expect(matchUtterance(["medisin"], { text: "medicine" }).verdict).toBe("match");
    expect(matchUtterance(["chikoo"], { text: "chikoo" }).verdict).toBe("match");
    expect(matchUtterance(["sikoo"], { text: "chikoo" }).verdict).not.toBe("match");
  });
});
