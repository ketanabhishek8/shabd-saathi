<p align="center">
  <img src="public/og.png" alt="Shabd Saathi: daily word practice at home after a stroke, in Hindi, Marathi and English" width="720">
</p>

<p align="center">
  <b>Voice word-practice at home for stroke survivors with aphasia.</b><br>
  Hindi · Marathi · English &nbsp;|&nbsp; works on any phone browser &nbsp;|&nbsp; no account, nothing uploaded
</p>

<p align="center">
  <a href="https://shabd-saathi.vercel.app"><b>Try it live → shabd-saathi.vercel.app</b></a>
  &nbsp;·&nbsp; <code>docker compose up</code> &nbsp;·&nbsp; Scaler × Wispr "India Runs on Voice", Round 2, theme: <b>Healthcare access</b>
</p>

---

## 1. The problem

After a stroke, many people know exactly what they want to say but can't find the word. This is **aphasia**.

- About **18.7 lakh new strokes in India in 2023** (GBD 2023 estimates, "Temporal Trends and Demographic Contributions to Stroke Burden in India, 1990–2023", *Cureus* 2026;18(9):e117056); the earlier GBD 2021 round gave **12.5 lakh** for 2021 ([*The Lancet Neurology*, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC12254192/)). Aphasia stays in **21–38% of stroke survivors** ([*Aphasia Rehabilitation in India*, *Healthcare*, 2026](https://doi.org/10.3390/healthcare14040434)).
- Recovery needs **hours of practice**: the largest gains came with 20–50 hours of therapy, with prescribed practice at home ([RELEASE Collaboration, *Stroke*, 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC8884127)). Most families get a few hospital sessions, then nothing at home.

The person who is there every day is a family member. They want to help, but don't know how.

## 2. The solution

**Shabd Saathi turns a family member into a practice partner, and the patient practises by speaking.**

**The brief: a typing and tapping task, done by voice.** What families type, tap or fill in today, done by speaking:

| | Today: typing, tapping, forms | With Shabd Saathi: by voice |
|---|---|---|
| **Word practice** | Mostly paper workbooks and flashcards, or tap-the-picture apps | The patient **says** the word; the app listens and scores it |
| **Practice log** | The family fills paper logs or notes for the therapist | The log **fills itself** from what was said: cue level, time, what was heard |
| **Adding words** | Typing each word and its cue sentence into a form | The carer **says** the word, then a sentence; the blank goes in by itself |
| **Moving through** | Tapping buttons to go to the next item | The app **asks aloud**, listens, speaks the hints and moves on; taps are only the carer's backup |

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/home.jpg" alt="Home: today's words, the week, the level and shortcuts" width="240"></td>
    <td align="center" width="33%"><img src="docs/screenshots/practice-cue.jpg" alt="Practice: the photo, a sentence hint, and what the app heard for the carer" width="240"></td>
    <td align="center" width="33%"><img src="docs/screenshots/practice-heard.jpg" alt="A correct answer: well done, what was heard, and a 4-second check for the carer" width="240"></td>
  </tr>
  <tr>
    <td align="center"><b>Home</b><br>Today's words, the week and the level, in one glance.</td>
    <td align="center"><b>Say the word</b><br>Help comes in steps, only after a try.</td>
    <td align="center"><b>The carer checks</b><br>What the app heard, with 4 seconds to overrule.</td>
  </tr>
</table>

1. The **carer** adds photos of what matters at home (the grandson, their cup of tea, their tablets), **by speaking**: say the word, then a sentence.
2. The **patient** sees a photo and **says the word**. The phone listens for that one word.
3. If the word doesn't come, **help arrives in steps**: a sentence to finish → the first sound → hearing the word → "say it with me". Every word ends with a try at saying it.
4. **Five levels** go from easy to hard: own words → everyday objects → rarer words → actions → naming from a category. This order is the app's own structure, not a validated clinical hierarchy: the app moves up or eases off by itself, or the carer or therapist can choose the level in Settings.
5. Beyond naming, **Listen and point**: hear a word, touch one of three pictures. It checks understanding without needing speech.
6. After each session the family gets a **simple report**, and the therapist gets a **printable clinical report**.

> A practice tool to use alongside a speech therapist. It does not diagnose aphasia or replace therapy.

## 3. Who it's for

| Who | What they get |
|---|---|
| **The patient** (person with aphasia) | Daily practice on the words they actually need, with a voice in their own language and no reading required |
| **The carer** (spouse, child, grandchild) | A step-by-step routine: what to show, when to help, when to wait, and whether it's working |
| **The speech therapist** | Home-practice data between visits: cue levels, error types, response times, naming checks, practice dose |

**How many people.** With about 18.7 lakh new strokes in 2023 and 21–38% of survivors left with aphasia, about **3.9–7.1 lakh people develop aphasia every year**, each with at least one family carer (our arithmetic from those published figures; an upper range because some strokes are fatal, and stroke only). Hindi, Marathi and English cover the first wave; every new language reuses the same app.

## 4. How a session works

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/practice-start.jpg" alt="Start: today's words as a fan of photos" width="190"></td>
    <td align="center" width="25%"><img src="docs/screenshots/practice-cue.jpg" alt="A sentence hint, with what the app heard for the carer" width="190"></td>
    <td align="center" width="25%"><img src="docs/screenshots/practice-heard.jpg" alt="The answer heard and held for the carer" width="190"></td>
    <td align="center" width="25%"><img src="docs/screenshots/summary.jpg" alt="The session summary with a mood check" width="190"></td>
  </tr>
  <tr>
    <td align="center">1. Today's words</td>
    <td align="center">2. Try, then a hint</td>
    <td align="center">3. Heard and checked</td>
    <td align="center">4. Summary and mood</td>
  </tr>
</table>

- **Voice-first, turn by turn.** The app asks out loud ("यह क्या है?"), and the mic opens only after it stops talking, so it never hears itself.
- **The carer stays in charge.** What the recognizer heard is shown only to the carer, never to the patient. A correct answer stays on screen for 4 seconds: "Right, next" or "No" to overrule.
- **Spaced review.** Words said alone come back after 1 → 2 → 4 → 7 days; words that needed help come back tomorrow.
- **Mood check.** After each session the carer taps one face. If low mood keeps coming up, the app suggests telling the doctor: depression after stroke is common and treatable.

## 5. Adding words is voice-first too

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/add-by-voice.jpg" alt="Adding a word by speaking: the word and a sentence with the blank filled in automatically" width="240"></td>
    <td align="center" width="33%"><img src="docs/screenshots/words.jpg" alt="The family's words with real photos" width="240"></td>
    <td align="center" width="33%"><img src="docs/screenshots/setup.jpg" alt="Setup: choose the language, two names, and start" width="240"></td>
  </tr>
  <tr>
    <td align="center"><b>Say it instead of typing</b><br>"चाय", then "सुबह गरम चाय पीते हैं" → the blank goes in by itself.</td>
    <td align="center"><b>The family's own words</b><br>Real photos, their own voice recordings.</td>
    <td align="center"><b>One-minute setup</b><br>Language, two names, and 53 starter words (45 with real photos).</td>
  </tr>
</table>

## 6. For the speech therapist

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/report.jpg" alt="Therapist report: sessions, named without cues with a confidence interval, practice dose and naming checks" width="380"></td>
    <td align="center" width="50%"><img src="docs/screenshots/report-detail.jpg" alt="Therapist report: cue levels needed and what was heard on missed first tries, with error types" width="380"></td>
  </tr>
</table>

One page in English, printable or saved as a PDF (also from the iPhone home-screen app):
- **Naming checks the way therapy research measures change:** a baseline before practice, then the same words with no hints, including untrained control words, reported as change from baseline.
- **Cue level needed** per word and overall, **error types** (sound errors vs related words), and **what was heard** on missed first tries.
- **Practice dose** against the RELEASE targets, response times, and every session with the carer's mood rating.

*Screenshots were retaken on 13 December 2026 with the current app. They use a demo family (रमेश काका) with a week of example practice data, scored by the app's own code. The capture browser has no microphone, so what the recognizer "heard" in the practice and add-by-voice shots was simulated.*

## 7. Proof it works

| What we measured | Result | Details |
|---|---|---|
| Word matcher on our own test cases | **2,160 labelled cases** | Written by us and used to tune the matcher, so a regression suite, not an accuracy claim. On them: 728/728 right answers accepted; 0/1,236 wrongly accepted (breathy/plain swaps excluded); 99.6% of mistakes sorted by type ([MATCHER_EVAL.md](docs/MATCHER_EVAL.md)) |
| **Known weak spot** | **49 of 61** breathy/plain swaps wrongly accepted | छाय for चाय is mostly accepted, a side effect of the rough Latin spelling that lets English loanwords match (फ़ोन = "phone"). The carer can overrule within 4 seconds; a fix is planned ([MATCHER_EVAL.md](docs/MATCHER_EVAL.md)) |
| Real speech into Chrome's recognizer | **22 of 23** lines understood | One team member (not a person with aphasia) read lines aloud in all three languages; transcripts kept as a regression test ([TESTING.md](docs/TESTING.md)) |
| Automated checks | **156 tests** | Word matching, cue steps, scheduling, statistics, voice clips, offline pages, house rules |
| Starter-word levels vs published frequency norms | **Order confirmed in Hindi** | Every level-2 word is more frequent than every level-3 word in Shabd, the Hindi frequency database ([WORD_NORMS.md](docs/WORD_NORMS.md)) |
| Published aphasia-care standards | **17 met, 5 partly, 2 open** | 24 standards with a source for each ([STANDARDS.md](docs/STANDARDS.md)) |

The one real-speech miss ("पानी" heard as "अपनी") is left as a near-miss on purpose: accepting it would mark a patient who really says "अपनी" as right. The carer sees what was heard and can overrule.

## 8. What it depends on, and what if that changes

| Dependency | Used for | Cost today | If it gets expensive or stops |
|---|---|---|---|
| **Browser speech recognition** (Web Speech API, `hi-IN` / `mr-IN` / `en-IN`) | Hearing the patient and the carer | Free. On-device in Chrome where available, otherwise Google's service | Any recognizer can sit behind the same small interface (`lib/stt.ts`). If none works, the app keeps running in **carer mode**: the carer taps "Said it" / "No" |
| **AI4Bharat Indic Parler-TTS** (Apache-2.0) | The app's natural Hindi, Marathi and English voice | **Zero at runtime.** 389 short clips were generated once and ship as files (5.7 MB) | Nothing to pay or lose. New lines fall back to the phone's own voice |
| **Hosting** (Vercel now, any Docker host) | Serving a static web app | Free tier; no server database | Any static host or the included Docker image |
| **The phone's own storage** (IndexedDB) | All patient data | Free; nothing stored on our side | Not a service, so nothing can stop it |

**No AI model runs at request time and there's no database to pay for**, so serving one more family costs almost nothing.

## 9. Launch plan

1. **Pilot with therapists (Round 3).** 2–3 speech therapists and a hospital stroke unit each give the app to 5–10 families at discharge, with a printed QR code. We measure naming-check change and practice dose over 4 weeks, and listen to the families.
2. **Grow through the people families already trust.** Therapists recommend it (they get the home-practice report), and stroke-survivor groups and NGOs share it. No app store or sign-up: it opens from a link and installs to the home screen.
3. **Add languages.** Tamil, Bengali, Telugu and Kannada next: the same app with new word lists, voice clips and checks.
4. **Sustainability.** Free for families. Later, an optional paid dashboard for clinics that follow many patients, and hospital/CSR partnerships, with the data always staying on the family's phone unless they share a report.

## 10. Privacy

No account and no server database. Photos, voice recordings and results stay in the browser on the family's phone. In Chrome, speech may be processed by Google's service unless on-device recognition is available for the language. The app has a short [Privacy Policy](app/privacy) and [Terms of Use](app/terms) in Hindi, Marathi and English, and asks for consent at setup (DPDP Act 2023).

---

## Run it

```bash
docker compose up --build
```

Open http://localhost:3000. No keys and no `.env` file are needed. Use **Chrome** (desktop or Android) for speech recognition; other browsers work in carer mode.

Without Docker:

```bash
npm install
npm run build && npm start   # http://localhost:3000
npm run check                # type check + all tests
```

There are no server routes and no API keys: the app is static pages plus the browser's own speech recognition. We deliberately **don't** tell the recognizer which word to expect: that would push it toward "correct" and hide the patient's real errors.

## How it's built

| Part | File | What it does |
|---|---|---|
| Word matcher | `lib/match.ts` | Normalises Devanagari (nukta, chandrabindu, long/short vowels, श/ष/स, Marathi ळ) and Latin loanwords ("phone" = फ़ोन), then checks every recognizer alternative |
| Cue engine | `lib/session.ts` | A state machine for one word: try → sentence → first sound → hear the word → say it with me. Records the cue level needed (0–4) |
| Turn-taking | `lib/turns.ts`, `lib/media.ts` | One sound at a time; the mic opens only after the app stops talking |
| Spacing | `lib/schedule.ts` | Leitner boxes: 1 → 2 → 4 → 7 days |
| Listening | `lib/listen.ts`, `app/listen` | Hear a word, touch one of three pictures (one related distractor); chance is 1 in 3 |
| Levels | `lib/levels.ts` | 80% said alone over 2 sessions unlocks the next level; 40% or less mixes in easier words |
| Analysis | `lib/analysis.ts`, `lib/probes.ts` | Said-alone rate with a 95% Wilson interval, trends, error types, naming checks with controls |
| Storage | `lib/db.ts` | IndexedDB on the device |

**Fast on cheap phones:** at most 131 KB of JavaScript per page, photos resized to 800 px WebP, recordings ≤3 s, the next word preloaded, loading skeletons shaped like each page, and a service worker so the app opens offline.

**House rules** (`tests/rules.test.ts`): only `lib/media.ts` plays sound, the mic opens only through `askThenListen()`, the browser fetches only the app's own paths, data lives only in IndexedDB, and no keys in the repo. Each rule came from a real mistake or a privacy promise.

## The research behind the design

- **Practise at home, on a phone.** A 2025 randomised trial (VoiceAdapt, [*JMIR mHealth and uHealth*](https://pmc.ncbi.nlm.nih.gov/articles/PMC12440831/), 37 people) found that 5 weeks of naming practice on an app at home improved naming in people with long-term aphasia, with small effects. A 2025 systematic review of self-administered tablet therapy ([*Brain Sciences*](https://www.mdpi.com/2076-3425/15/2/122)) points the same way. Personal words come first, and untrained check words show honestly whether gains carry over.
- **Try first, then help; spread practice out.** Retrieval practice and spacing beat errorless, massed repetition for anomia (Middleton et al., *JSLHR* 2016; Fridriksson et al., 2005).
- **Cueing hierarchy.** Increasing and decreasing cue orders work similarly (Conroy, Sage & Lambon Ralph, 2009). We use the increasing order a carer can follow.
- **Speech recognition on aphasic speech is imperfect.** So the app checks only for the expected word, and the carer can always overrule it.

## Licences and credits

- Code: [MIT](LICENSE).
- Starter photos: [Pexels](https://www.pexels.com) under the [Pexels License](https://www.pexels.com/license/); credits in `public/photos/CREDITS.md`.
- Voice: pre-generated once with [AI4Bharat Indic Parler-TTS](https://huggingface.co/ai4bharat/indic-parler-tts) (Apache-2.0), voices Aman (Hindi), Varun (Marathi) and Mary (Indian English); see `scripts/make-voice.py`.
- Font: [Martel](https://github.com/typeoff/martel) by Dan Reynolds and Mathieu Réguer, [SIL Open Font License 1.1](https://openfontlicense.org).
- Starter words and cue sentences were written for this project; no items come from published naming tests.

## Limits

- Marathi has no published picture-naming or word-frequency norms yet, so Marathi words use the Hindi levels.
- Marathi speech recognition and phone voices vary by device. The carer's recordings and buttons keep the flow working either way.
