import { describe, expect, it } from "vitest";
import { convertWords, starterWords, withOtherLanguages } from "@/lib/starter";
import { matchUtterance } from "@/lib/match";
import type { Word } from "@/lib/types";

const hi = starterWords("hi", 0);
const tea = hi.find((w) => w.id === "starter-tea")!;

describe("switching language", () => {
  it("converts built-in words and keeps their ids (so progress stays)", () => {
    const out = convertWords(hi, "hi", "mr");
    const mrTea = out.find((w) => w.id === "starter-tea")!;
    expect(mrTea.text).toBe("चहा");
    expect(mrTea.sentence).toBe("सकाळी गरम ___ घेतात");
    expect(out.length).toBe(hi.length);
    expect(convertWords(out, "mr", "en").find((w) => w.id === "starter-tea")!.text).toBe("tea");
  });

  it("leaves the family's own words and edited built-in words alone", () => {
    const own: Word = { ...tea, id: "abc", text: "दादाजी" };
    const edited: Word = { ...tea, id: "starter-water", text: "जल" };
    expect(convertWords([own, edited], "hi", "en")).toEqual([]);
    expect(convertWords(hi, "hi", "hi")).toEqual([]);
  });
});

describe("also accepting other languages", () => {
  it("accepts a built-in word's name in the other chosen languages", () => {
    expect(matchUtterance(["tea"], tea).verdict).not.toBe("match");
    expect(matchUtterance(["tea"], withOtherLanguages(tea, ["en"])).verdict).toBe("match");
    const water = hi.find((w) => w.id === "starter-water")!;
    expect(matchUtterance(["water"], withOtherLanguages(water, ["mr", "en"])).verdict).toBe("match");
  });

  it("leaves own words and category questions unchanged", () => {
    const own: Word = { ...tea, id: "abc" };
    expect(withOtherLanguages(own, ["en"])).toBe(own);
    const fruits = hi.find((w) => w.kind === "category")!;
    expect(withOtherLanguages(fruits, ["en"])).toBe(fruits);
    expect(withOtherLanguages(tea, [])).toBe(tea);
  });
});

describe("built-in words saved before a spelling was added", () => {
  it("still accept the new spelling, unless the family edited the word", () => {
    const saved = { ...starterWords("en", 0).find((w) => w.id === "starter-tea")!, variants: ["chai", "cup of tea"] };
    expect(matchUtterance(["T"], saved).verdict).not.toBe("match");
    expect(matchUtterance(["T"], withOtherLanguages(saved, undefined)).verdict).toBe("match");
    const edited = { ...saved, text: "green tea" };
    expect(withOtherLanguages(edited, undefined)).toBe(edited);
  });
});

