# Testing and security

Last run: 13 Dec 2026. Run everything with `npm run check` (type check + 156 tests).

## Automated tests (156, all passing)

| File | What it covers |
|---|---|
| `tests/match.test.ts` | Hindi/Marathi/English word matching: spelling variants, nukta, loanwords, near misses |
| `tests/engine.test.ts` | Cue steps, answer timing, levels, spacing, the session analysis |
| `tests/probes.test.ts`, `dose.test.ts`, `stats.test.ts` | Naming checks, practice dose, CSV export (with formula-injection guard) |
| `tests/turns.test.ts` | The mic never opens while the app is talking; dictation for adding words by voice |
| `tests/errors.test.ts` | Sorting first-try mistakes (sound / related word / other) and explaining them ("first sound right, ending different") |
| `tests/starter.test.ts` | Switching language converts built-in words and keeps progress; "also accept" other languages |
| `tests/i18n.test.ts` | Every piece of app text and every starter word exists in Hindi, Marathi and English, in the right script |
| `tests/real-hearing.test.ts` | 23 real transcripts from a person reading lines aloud into Chrome's recognizer (see "Real speech" below) |
| `tests/matcher-eval.test.ts` | Matcher regression suite on 2,160 cases we wrote and tuned on: 100% of right answers accepted, 0% of mistakes accepted (breathy/plain swaps excluded; 49 of 61 of those are wrongly accepted, a known weak spot), 99.6% of mistakes sorted correctly. Constructed transcripts, not patient speech ([MATCHER_EVAL.md](MATCHER_EVAL.md)) |
| `tests/voice.test.ts` | Every spoken line has a clip; no clip runs long |
| `tests/sw.test.ts` | Offline: a cached page is never shown under another page's address; uncached pages go to Home, with no redirect loop |
| `tests/reportSnapshot.test.ts` | The therapist report link: keeps the last 7 days, leaves out photos and recordings, survives the round trip, ignores broken links |
| `tests/closeness.test.ts` | The closeness score on the therapist report: how near a heard word is to the target |
| `tests/stt.test.ts` | Live transcript with slow speech: pieces are kept across restarts, judged only after a pause, joined pieces are tried |
| `tests/levelProgress.test.ts` | The level meter on Home: share said alone, the mark for the next level |
| `tests/streak.test.ts` | Days in a row and the week strip |
| `tests/listen.test.ts` | Listening: three different pictures with the target, a related distractor where one exists, actions with actions, only reached levels |
| `tests/rules.test.ts` | House rules: one place plays sound, mic only via `askThenListen`, no fetches to other sites, data only in IndexedDB, no keys in the repo, no AI attribution in commits |

## End-to-end (browser, phone size, production build)

Fresh install → setup → first naming check (9 words) → practice covering every path (said alone, after a hint, not said, skipped) → summary and one-time mood vote → Progress → Report → add, edit and delete a word → Privacy and Terms pages → "Erase everything".

- Saved data matched what was tapped. The skipped word was not logged.
- A patient name containing HTML (`<img src=x onerror=…>`) was shown as plain text everywhere.
- No console errors.
- Erase emptied all 8 data stores.

## Real speech (a person reading aloud into Chrome's recognizer)

On 30 Nov 2026 a team member read 24 lines aloud into Google Chrome, using the same recognizer the app uses (8 per language: 3 single words, 3 short answers, 2 cue sentences). The transcripts were scored with the app's own matcher.

| | Hindi | Marathi | English |
|---|---|---|---|
| Lines understood correctly | 7/8 | 8/8 | 7/7 |
| Cue sentences with the blank in the right place | 2/2 | 2/2 | 2/2 |

- **Handled:** spelling changes made by the recognizer ("गरम" written "गर्म", "ये" written "यह", "केळं" written "केळ") still matched.
- **One recognizer mistake:** "मुझे पानी चाहिए" came back as "मुझे अपनी चाहिए", a different real word, with no alternative containing पानी. The app treats it as a near-miss and moves on to a hint, and the carer sees "सुना: “अपनी”" and can overrule. The matcher is deliberately not changed to accept "अपनी", because a patient really saying "अपनी" would then be marked right.
- **English "tea" alone** didn't come through. Very short single words are the hardest case for the recognizer.
- **Fix from this test:** English recognizers return sentences in lower case, so a dictated English cue sentence now starts with a capital letter.
- The transcripts are kept as a regression test (`tests/fixtures/realHearing.json`).

## Each language (browser, phone size)

| | Hindi | Marathi | English |
|---|---|---|---|
| Matcher: right answers accepted (our own cases) | 100% | 100% | 100% |
| Matcher: mistakes wrongly accepted (excl. breathy/plain swaps) | 0% | 0% | 0% |
| Matcher: mistakes sorted correctly | 99.4% | 100% | 97.8% |
| App text, menu and page language | ✓ | ✓ | ✓ |
| Voice clips played from that language's folder | ✓ | ✓ | ✓ |
| Mic listens in that language (`hi-IN` / `mr-IN` / `en-IN`) | ✓ | ✓ | ✓ |
| Practice: right answers accepted, misses explained in that language | ✓ | ✓ | ✓ |
| Adding a word by voice | ✓ | ✓ | (same code) |
| Fresh setup | ✓ | ✓ | (same code) |

**Switching language** (Progress → Settings): Hindi → Marathi → English → Hindi. Each time:
- the built-in words, their sentences and the category answers converted;
- the family's own words stayed as they were;
- all sessions and results were kept.

**Also accepting other languages:**
- With English ticked in Marathi, "milk" and "water" counted for दूध and पाणी.
- With nothing ticked in English, Hindi "दूध" did not count for "milk".

## Live site (https://shabd-saathi.vercel.app)

- All pages, all 386 voice clips, the fonts, photos, icons and link-preview card load (HTTP 200).
- HTTP redirects to HTTPS.
- Security headers are on: Content-Security-Policy, HSTS, X-Frame-Options DENY, nosniff, no-referrer, and a Permissions-Policy that allows only the mic and camera, only for this site.
- Not reachable from the web: `.env`, `.git`, source files, JS source maps and the voice-model token. Path traversal is rejected.
- No server routes: the app is static pages, so there is no API to attack.

## Fresh clone with Docker (as judges will run it)

`git clone` from GitHub into an empty folder → `docker compose up` with no `.env` → port 3000 shows the app, and pages and assets load. The container runs as a non-root user; the image is 231 MB.

## Code and history

- Every commit was scanned for keys, tokens and sensitive files: none found.
- **Dependencies:** `npm audit` reports 0 vulnerabilities. Next.js 15 pins PostCSS 8.4.31, which had 4 advisories. An npm `overrides` entry in `package.json` now gives it PostCSS 8.5.34 (the fixed version, same major), so no breaking Next 16 upgrade was needed.

## Known and accepted (hackathon scope)

- **CSP allows inline scripts,** which Next.js needs for its boot code. Removing that needs nonces.
- **Not tested here: real speech recognition on a phone.** The browser pane blocks the mic; the app correctly falls back to carer buttons. Test it on Android Chrome over HTTPS.
