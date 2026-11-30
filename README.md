# Shabd Saathi (शब्द साथी)

**Voice word-practice at home for stroke survivors with aphasia, in Hindi, Marathi and English.**

After a stroke, many people know what they want to say but can't find the word. This is aphasia. India has an estimated 20 lakh people living with it and only about 2,500 speech therapists and audiologists combined. Most patients get a few hospital sessions, then little or no practice at home.

Shabd Saathi turns a family member into a practice partner:

1. The **carer** adds photos of what matters at home (the grandson, their cup of tea, their tablets) and records each word in their own voice.
2. The **patient** sees a photo and says the word. Speech recognition listens for that one word.
3. If the word doesn't come, **help arrives in steps, only after a try**: a sentence to complete → the first sound → hearing the whole word to repeat.
4. **Levels** go from easy to hard: own words → everyday objects → rarer words → actions → naming from a category.
5. After every session the carer gets an **analysis report**, and a printable **report for the speech therapist**.

> A practice tool to use alongside a speech therapist. It does not diagnose aphasia or replace therapy.

Theme: **Healthcare access** · Built for the Scaler × Wispr "India Runs on Voice" hackathon, Round 2.

## Run it

```bash
docker compose up --build
```

Open http://localhost:3000. No keys and no `.env` file are needed.

Use **Chrome** (desktop or Android) for speech recognition. Other browsers still work: the carer marks each answer with the सही / नहीं buttons.

Without Docker:

```bash
npm install
npm run build && npm start   # http://localhost:3000
npm test                     # unit tests, voice clip checks and house rules
npm run check                # type check + all tests (run before every commit)
```

What was tested (unit, end-to-end, live site, fresh-clone Docker, security) and the known limits are in [docs/TESTING.md](docs/TESTING.md). How accurately the app judges a spoken answer, measured on 949 labelled cases, is in [docs/MATCHER_EVAL.md](docs/MATCHER_EVAL.md).

`npm run check` includes the house rules in `tests/rules.test.ts`. Each one came from a real mistake or a privacy promise, and fails with a message saying how to fix it:
- only `lib/media.ts` plays sound;
- the mic opens only through `askThenListen()`;
- the browser fetches only this app's own paths;
- data is kept only in IndexedDB;
- no keys in the repo;
- no AI attribution in commits.

`tests/voice.test.ts` checks that every spoken line has a clip and that no clip runs long. The commit hook in `.githooks/` is enabled with `git config core.hooksPath .githooks`.

### Optional: Wispr Flow speech recognition

Copy `.env.example` to `.env` and set `WISPR_API_KEY`. The app then offers Wispr Flow as the recognizer (Progress → Settings). Audio clips go through the server route `app/api/stt/route.ts`, so the key never reaches the browser. Without a key the route answers "key not set" and the browser's own recognizer is used.

We deliberately **don't** send the expected word to the recognizer as a hint. Hinting would push it toward "correct" and hide the patient's real errors.

## How it works

| Part | File | What it does |
|---|---|---|
| Word matcher | `lib/match.ts` | Normalises Devanagari (nukta, chandrabindu, long/short vowels, श/ष/स, Marathi ळ) and Latin loanwords ("phone" = फ़ोन), then checks every recognizer alternative for the target word, a carer-listed variant, or a near miss |
| Cue engine | `lib/session.ts` | A state machine for one word: listen → sentence cue → first sound → whole word. Records the cue level needed (0–4) |
| Spacing | `lib/schedule.ts` | Leitner boxes. Words said alone return after 1 → 2 → 4 → 7 days; words that needed help return tomorrow |
| Levels | `lib/levels.ts` | 5 levels. 80% said alone over 2 sessions unlocks the next; 40% or less mixes in easier words. All thresholds are in this one file |
| Analysis | `lib/analysis.ts` | Per-session report: said-alone rate with 95% Wilson interval, cue levels, median response time, error types, untrained check words, a trend vs the last 3 sessions, and when to show the therapist |
| Speech | `lib/stt.ts` | Browser Web Speech API (`hi-IN` / `mr-IN` / `en-IN`, on-device when Chrome supports it), optional Wispr Flow, or carer-only |
| Storage | `lib/db.ts` | IndexedDB on the device. No account, no server database |

**Speed.** Every page loads at most 117 KB of JavaScript. Photos are resized to 800 px WebP and recordings are ≤3 s Opus clips. The next word is preloaded, and a correct word is accepted from interim results the moment it's heard. A service worker lets the app open offline.

## Built to published standards

[docs/STANDARDS.md](docs/STANDARDS.md) maps the app against 24 published standards for aphasia care, therapy methods, aphasia-friendly design and Indian privacy and device rules (Cochrane 2016, RELEASE 2022, the UK & Ireland stroke guideline 2023, AHA/ASA 2026, Aphasia United, the Indian Academy of Neurology, WCAG 2.2, the DPDP Act 2023 and CDSCO's 2026 guidance on medical device software). 18 are met, 4 are partly met and 2 are open, with a source for each.

Following those standards, the app also includes:
- **a guide for the family** based on Supported Conversation for Adults with Aphasia, and a choice of 8, 15 or 25 seconds of waiting time;
- **practice-dose tracking** against RELEASE (3–5 days a week, 2–4 hours a week, 20–50 hours in total);
- **a mood check** after each session, with a prompt to tell the doctor or therapist if low mood keeps coming up;
- **a data notice and consent** at setup (DPDP Act 2023);
- **links to find a speech therapist** (ISHA, RCI, AIISH);
- **advice on choosing the practice language**;
- **naming checks** the way therapy research measures change: a baseline before practice, then the same words weekly with no hints or feedback, including untrained control words, reported as change from baseline (and an effect size once there are 2+ baselines), plus how many words are still said a week later.

## The research behind the design

- **Practise the words that matter.** Big CACTUS (Palmer et al., *Lancet Neurology* 2019, 278 people): self-managed computer practice gave 28 h of practice vs 3.8 h. It improved finding the *practised* words, even years after stroke, but not conversation. So personal words come first, and untrained "check words" are tested separately to show honestly whether gains carry over.
- **Try first, then help; spread practice out.** Retrieval practice beats errorless repetition, and spaced practice beats massed practice for anomia (Middleton, Schwartz et al., *JSLHR* 2016; Fridriksson et al., 2005).
- **Cueing hierarchy.** Increasing and decreasing cue orders worked similarly (Conroy, Sage & Lambon Ralph, 2009). We use the increasing order a carer can follow, and the cue level needed is the progress measure.
- **Speech recognition on aphasic speech is imperfect** (research verifiers reach about 80–90% on single words). So the app only checks for the expected word, and the carer can always overrule it. The report counts those decisions.
- **Indian context.** Aphasia affects 21–38% of stroke survivors in India (Pauranik et al., *Annals of Indian Academy of Neurology* 2019).

## Privacy

Photos, voice recordings and results stay in the browser on the family's device. In Chrome, speech recognition may be processed by Google's service unless on-device recognition is available for the language. With a Wispr key, short clips go to Wispr for transcription. The app has a short [Privacy Policy](app/privacy) and [Terms of Use](app/terms) (`/privacy`, `/terms`) in Hindi, Marathi and English.

## Licences and credits

- Code: [MIT](LICENSE).
- Starter photos: from [Pexels](https://www.pexels.com) under the [Pexels License](https://www.pexels.com/license/); photographer and source for each are in `public/photos/CREDITS.md`.
- Voice: the app's fixed spoken lines (prompts, cue sentences, first sounds, starter words) were pre-generated once with [AI4Bharat Indic Parler-TTS](https://huggingface.co/ai4bharat/indic-parler-tts) (Apache-2.0), voices Aman (Hindi), Varun (Marathi) and Mary (Indian English). The app only plays the resulting files in `public/voice/`; it never runs the model. To regenerate them, see `scripts/make-voice.py`. Text the family types themselves uses the browser's own voice.
- Font: [Martel](https://github.com/typeoff/martel) by Dan Reynolds and Mathieu Réguer, [SIL Open Font License 1.1](https://openfontlicense.org) (`public/fonts/`).
- Starter words and cue sentences were written for this project. No items come from published naming tests.

## Limits

- Starter-word difficulty levels are our own ratings, not published norms.
- Not yet tested with patients or therapists. That is the first step for Round 3.
- Marathi speech recognition and Marathi browser voices vary by device. The carer's recordings and the सही / नहीं buttons keep the flow working either way.
