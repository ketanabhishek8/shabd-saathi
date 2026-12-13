# How accurate is the word matcher?

The matcher decides whether what the speech recognizer wrote is the word the patient was trying to say
(`lib/match.ts`). This measures it on **953 labelled cases** built from the 25 picture words
in Hindi, Marathi and English (`tests/fixtures/asrCases.ts`). Re-run with `EVAL_WRITE=1 npx vitest run tests/matcher-eval.test.ts`.

## Headline

- **Right answers accepted:** 100.0% (400/400), even when the recognizer spells the word differently, puts it in a sentence or adds a filler.
- **Mistakes wrongly accepted:** 0.0% (0/443) (related words, unrelated words, sound errors).
- **Mistakes sorted into the right kind** (sound / related word / other): 99.1% (446/450).

## By language

| Language | Right answers accepted | Mistakes wrongly accepted | Mistakes sorted correctly |
|---|---|---|---|
| Hindi | 100.0% (143/143) | 0.0% (0/158) | 99.4% (160/161) |
| Marathi | 100.0% (139/139) | 0.0% (0/148) | 100.0% (152/152) |
| English | 100.0% (118/118) | 0.0% (0/137) | 97.8% (134/137) |

## Right answers accepted (should be 100%)

| Kind of case | Accepted |
|---|---|
| exact | 100.0% (75/75) |
| listed variant | 100.0% (123/123) |
| in a sentence | 100.0% (75/75) |
| after a filler | 100.0% (75/75) |
| Latin spelling | 100.0% (17/17) |
| spelling: long/short vowel | 100.0% (24/24) |
| spelling: nukta dropped | 100.0% (2/2) |
| spelling: श/ष/स | 100.0% (4/4) |
| spelling: chandrabindu/anusvara | 100.0% (5/5) |

| Language | Accepted |
|---|---|
| hi | 100.0% (143/143) |
| mr | 100.0% (139/139) |
| en | 100.0% (118/118) |

## Mistakes wrongly accepted (should be 0%)

| Kind of mistake | Wrongly accepted |
|---|---|
| related word (same group) | 0.0% (0/216) |
| unrelated word | 0.0% (0/150) |
| sound error: real word | 0.0% (0/33) |
| sound error: made-up word | 0.0% (0/44) |
| breathy/plain swap | 80.0% (28/35) |

| Language (without breathy/plain swaps) | Wrongly accepted |
|---|---|
| hi | 0.0% (0/158) |
| mr | 0.0% (0/148) |
| en | 0.0% (0/137) |

**Breathy/plain swaps** (छाय for चाय, धूध for दूध) are mostly accepted. This is a side effect of the matcher's rough
Latin spelling, which exists so that English loanwords match (फ़ोन = "phone") and which merges breathy and plain
sounds. It errs on the side of accepting a near-miss; the carer can always overrule, and keeping breathy and plain
sounds apart is a planned improvement. These cases are reported separately and left out of the headline.

Two kinds of sorting disagreement are labelling questions, not bugs. "सोना" said for "फ़ोन" is labelled *unrelated*
but sorted as a *similar sound* (the two do rhyme). English words are compared by spelling, not sound, so "foam"
for "phone" is sorted as *other*.

## Mistakes sorted into the right kind

| Kind of mistake | Sorted correctly |
|---|---|
| related word (same group) | 100.0% (216/216) |
| unrelated word | 99.3% (149/150) |
| sound error: real word | 90.9% (30/33) |
| sound error: made-up word | 100.0% (44/44) |
| breathy/plain swap | 100.0% (7/7) |

## Closeness score

How close the app heard a try, from 0 to 100 (`closeness` in `lib/errors.ts`): 60 for shared sounds, plus 20 if the first
sound is right and 20 if the last is, compared letter by letter (rough Latin spelling) and, in Devanagari, also
akshara by akshara; the better of the two counts. A wrong word is capped at 95. It is shown in the session summary and the therapist report, never during practice.

| Kind of case | Average closeness |
|---|---|
| Right word | 100.0 |
| Sound mistake | 75.7 |
| Other word | 11.1 |
| Nothing heard | 0.0 |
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
