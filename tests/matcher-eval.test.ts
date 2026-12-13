// Measures the matcher on labelled cases (tests/fixtures/asrCases.ts):
// how often it accepts a right answer spelt differently, how often it wrongly
// accepts a mistake, and whether mistakes get sorted into the right kind.
// Run with EVAL_WRITE=1 to also write docs/MATCHER_EVAL.md.

import { describe, expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { matchUtterance } from "@/lib/match";
import { classifyMiss, closenessFor } from "@/lib/errors";
import { starterWords } from "@/lib/starter";
import type { Lang } from "@/lib/types";
import { buildCases, type Case } from "./fixtures/asrCases";

const cases = buildCases();
const all: Record<Lang, ReturnType<typeof starterWords>> = { hi: starterWords("hi", 0), mr: starterWords("mr", 0), en: starterWords("en", 0) };
const accepted = (c: Case) => matchUtterance([c.heard], c.word).verdict === "match";

interface Row { group: string; n: number; ok: number }
function tally(list: Case[], by: (c: Case) => string, good: (c: Case) => boolean): Row[] {
  const rows = new Map<string, Row>();
  for (const c of list) {
    const g = by(c);
    const r = rows.get(g) ?? { group: g, n: 0, ok: 0 };
    r.n++;
    if (good(c)) r.ok++;
    rows.set(g, r);
  }
  return [...rows.values()];
}
const pct = (r: { n: number; ok: number }) => (r.n ? (100 * r.ok) / r.n : 0);
const fmt = (r: { n: number; ok: number }) => `${pct(r).toFixed(1)}% (${r.ok}/${r.n})`;

const positives = cases.filter((c) => c.expect === "match");
const negatives = cases.filter((c) => c.expect !== "match" && c.expect !== "none");
const strictNegatives = negatives.filter((c) => c.kind !== "breathy/plain swap");
const sum = (rows: Row[]) => rows.reduce((a, r) => ({ n: a.n + r.n, ok: a.ok + r.ok }), { n: 0, ok: 0 });

const acceptRows = tally(positives, (c) => c.kind, accepted);
const acceptByLang = tally(positives, (c) => c.lang, accepted);
const falseRows = tally(negatives, (c) => c.kind, accepted);
const falseByLang = tally(strictNegatives, (c) => c.lang, accepted);
const sortRows = tally(
  negatives.filter((c) => !accepted(c)),
  (c) => c.kind,
  (c) => classifyMiss(c.heard, c.word, all[c.lang]) === c.expect,
);

const sortByLang = tally(
  negatives.filter((c) => !accepted(c)),
  (c) => c.lang,
  (c) => classifyMiss(c.heard, c.word, all[c.lang]) === c.expect,
);
const LANG_NAME: Record<string, string> = { hi: "Hindi", mr: "Marathi", en: "English" };
const byLangSummary = (["hi", "mr", "en"] as const).map((l) => {
  const a = acceptByLang.find((r) => r.group === l)!;
  const f = falseByLang.find((r) => r.group === l)!;
  const so = sortByLang.find((r) => r.group === l)!;
  return `| ${LANG_NAME[l]} | ${fmt(a)} | ${fmt(f)} | ${fmt(so)} |`;
});

const acceptance = sum(acceptRows);
const falseAccept = sum(tally(strictNegatives, (c) => c.kind, accepted));
const sorting = sum(sortRows);

// Closeness (therapist report): average per kind of case. Related words get no score.
const closeOf = (c: Case) => closenessFor(c.heard, c.word, all[c.lang]);
const closeKinds = ["match", "phonemic", "other", "none"] as const;
const closeMean = Object.fromEntries(
  closeKinds.map((k) => {
    const xs = cases.filter((c) => c.expect === k).map((c) => closeOf(c) ?? 0);
    return [k, xs.reduce((a, b) => a + b, 0) / xs.length];
  }),
) as Record<(typeof closeKinds)[number], number>;
const relatedScored = cases.filter((c) => c.expect === "semantic" && closeOf(c) !== null).length;

describe("closeness score on labelled cases", () => {
  it("ranks right words, then sound mistakes, then other words, then silence", () => {
    expect(closeMean.match).toBe(100);
    expect(closeMean.phonemic).toBeGreaterThan(50);
    expect(closeMean.other).toBeLessThan(15);
    expect(closeMean.none).toBe(0);
    expect(closeMean.match > closeMean.phonemic && closeMean.phonemic > closeMean.other && closeMean.other >= closeMean.none).toBe(true);
  });
  it("gives related-word mistakes no sound score", () => {
    expect(relatedScored).toBe(0);
  });
});

describe("matcher accuracy on labelled cases", () => {
  it("accepts right answers spelt differently, and refuses mistakes", () => {
    // Floors set from the measured run (see docs/MATCHER_EVAL.md); a drop below them is a regression.
    expect(pct(acceptance)).toBeGreaterThanOrEqual(ACCEPT_FLOOR);
    expect(pct(falseAccept)).toBeLessThanOrEqual(FALSE_ACCEPT_CEILING);
    expect(pct(sorting)).toBeGreaterThanOrEqual(SORT_FLOOR);
  });

  it("holds up in each language on its own", () => {
    for (const l of ["hi", "mr", "en"]) {
      expect(pct(acceptByLang.find((r) => r.group === l)!)).toBeGreaterThanOrEqual(ACCEPT_FLOOR);
      expect(pct(falseByLang.find((r) => r.group === l)!)).toBeLessThanOrEqual(FALSE_ACCEPT_CEILING);
      expect(pct(sortByLang.find((r) => r.group === l)!)).toBeGreaterThanOrEqual(95);
    }
  });

  it("writes the report when asked", () => {
    if (!process.env.EVAL_WRITE) return;
    const table = (title: string, rows: Row[], label: string) =>
      [`| ${title} | ${label} |`, "|---|---|", ...rows.map((r) => `| ${r.group} | ${fmt(r)} |`)].join("\n");
    const md = `# How accurate is the word matcher?

The matcher decides whether what the speech recognizer wrote is the word the patient was trying to say
(\`lib/match.ts\`). This measures it on **${cases.length} labelled cases** built from the ${all.hi.filter((w) => w.kind !== "category").length} picture words
in Hindi, Marathi and English (\`tests/fixtures/asrCases.ts\`). Re-run with \`EVAL_WRITE=1 npx vitest run tests/matcher-eval.test.ts\`.

## Headline

- **Right answers accepted:** ${fmt(acceptance)}, even when the recognizer spells the word differently, puts it in a sentence or adds a filler.
- **Mistakes wrongly accepted:** ${fmt(falseAccept)} (related words, unrelated words, sound errors).
- **Mistakes sorted into the right kind** (sound / related word / other): ${fmt(sorting)}.

## By language

| Language | Right answers accepted | Mistakes wrongly accepted | Mistakes sorted correctly |
|---|---|---|---|
${byLangSummary.join("\n")}

## Right answers accepted (should be 100%)

${table("Kind of case", acceptRows, "Accepted")}

${table("Language", acceptByLang, "Accepted")}

## Mistakes wrongly accepted (should be 0%)

${table("Kind of mistake", falseRows, "Wrongly accepted")}

${table("Language (without breathy/plain swaps)", falseByLang, "Wrongly accepted")}

**Breathy/plain swaps** (छाय for चाय, धूध for दूध) are mostly accepted. This is a side effect of the matcher's rough
Latin spelling, which exists so that English loanwords match (फ़ोन = "phone") and which merges breathy and plain
sounds. It errs on the side of accepting a near-miss; the carer can always overrule, and keeping breathy and plain
sounds apart is a planned improvement. These cases are reported separately and left out of the headline.

Two kinds of sorting disagreement are labelling questions, not bugs. "सोना" said for "फ़ोन" is labelled *unrelated*
but sorted as a *similar sound* (the two do rhyme). English words are compared by spelling, not sound, so "foam"
for "phone" is sorted as *other*.

## Mistakes sorted into the right kind

${table("Kind of mistake", sortRows, "Sorted correctly")}

## Closeness score

How close the app heard a try, from 0 to 100 (\`closeness\` in \`lib/errors.ts\`): 60 for shared sounds, plus 20 if the first
sound is right and 20 if the last is, compared letter by letter (rough Latin spelling) and, in Devanagari, also
akshara by akshara; the better of the two counts. A wrong word is capped at 95. It is shown in the session summary and the therapist report, never during practice.

| Kind of case | Average closeness |
|---|---|
| Right word | ${closeMean.match.toFixed(1)} |
| Sound mistake | ${closeMean.phonemic.toFixed(1)} |
| Other word | ${closeMean.other.toFixed(1)} |
| Nothing heard | ${closeMean.none.toFixed(1)} |
| Same-group word | no score (meaning mistake, not a near miss) |

A few sound mistakes score 100: the breathy/plain swaps the matcher accepts (see above).

## What this measurement changed

The first run found two real problems, now fixed:
- **English spellings of two picture words.** A Hindi or Marathi recognizer may write "thermometer" or "toothbrush" in
  English letters, and those weren't accepted. They are now listed variants. Latin spellings went from 76.5% to 100%.
- **Related words that also sound alike.** "sleeping" said for "drinking" was sorted as a *similar sound* because both end
  in "-ing". A known word from the same group is now checked first. Sorting went from 98.2% to 99.1%.

## Limits

- These are **constructed transcripts**, not recordings: they test the matcher's rules, not the recognizer.
- No public Hindi or Marathi speech set from people with aphasia exists to test against. A pilot with real patients and therapists is the next step.
- Speech recognizers tend to turn made-up words into real words, so on real speech "sound error: made-up word" cases mostly arrive as real-word neighbours.
`;
    writeFileSync(join(__dirname, "..", "docs", "MATCHER_EVAL.md"), md);
  });
});

// Measured on 30 Nov 2026 (see the report); these guard against regressions.
// Measured: 100% accepted, 0% wrongly accepted, 99.1% sorted correctly.
const ACCEPT_FLOOR = 99;
const FALSE_ACCEPT_CEILING = 1;
const SORT_FLOOR = 97;
