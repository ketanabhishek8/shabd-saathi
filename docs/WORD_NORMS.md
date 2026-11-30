# Are the starter-word levels in the right order?

Naming gets harder as words get rarer: word frequency is one of the strongest predictors of naming
difficulty in aphasia. So we checked the starter words' levels (`lib/starter.ts`) against published
word-frequency norms. Frequencies are on the Zipf scale (1 = very rare, 7 = very common).

- **Hindi:** [Shabd](https://osf.io/fygme/) (Verma, Sikarwar, Yadav, Jaganathan & Kumar, *Behavior Research Methods*, 2022), the cleaned 34,000-word list, built from 1.4 billion words of Hindi news text.
- **English:** [SUBTLEX-US](https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexus) (Brysbaert & New, *Behavior Research Methods*, 2009), 74,000 words from film subtitles.
- **Marathi:** we found no published picture-naming or word-frequency norms. Marathi uses the Hindi levels.

The norm files are not included in this repo; only the values for our words are quoted here.

## Hindi (the main language)

| Level | Word | Zipf |
|---|---|---|
| 1 · Own words | पानी | 5.88 |
| | दूध | 4.81 |
| | चाय | 4.61 |
| | रोटी | 4.40 |
| | दवाई | 4.15 |
| | फ़ोन | not listed (as मोबाइल: 6.09) |
| 2 · Everyday objects | कुर्सी | 4.39 |
| | घड़ी | 4.04 |
| | चाबी | 3.98 |
| | सेब | 3.96 |
| | केला | 3.80 |
| | छाता | 3.72 |
| | साबुन | 3.66 |
| | चश्मा | 3.59 |
| 3 · Rarer words | पलंग | 3.17 |
| | अनानास | 2.43 |
| | थर्मामीटर | 2.33 |
| | टूथब्रश | too rare to be listed |
| | बाल्टी | too rare to be listed |

**Result: every level-2 word (3.59–4.39) is more frequent than every level-3 word (2.33–3.17).**
Level 1 is the family's own words, chosen for personal relevance; the built-in ones are all common.
Level 4 is actions (verbs), which are harder for many people with aphasia regardless of frequency, so
frequency is not what orders that level.

Shabd comes from news text, so household words (टूथब्रश, बाल्टी) are rarer there than in a home.
That makes it a cautious check: it can only make household words look rarer, not more common.

## English

| Level | Mean Zipf | Notes |
|---|---|---|
| 2 · Everyday objects | 4.42 | umbrella 3.87 is the rarest |
| 3 · Rarer words | 3.94 | bed 5.27 is the exception |

The order holds on average. "Bed" is very common in English, while its Hindi counterpart पलंग is rare,
so it stays in level 3 for Hindi, the main language. SUBTLEX-US is American English, so Indian
words such as "roti" don't appear in it.
