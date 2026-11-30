# Testing and security

Last run: 29 Nov 2026. Run everything with `npm run check` (type check + 97 tests).

## Automated tests (97, all passing)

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
| `tests/matcher-eval.test.ts` | Matcher accuracy on 949 labelled cases: 100% of right answers accepted, 0% of mistakes accepted, 99.1% of mistakes sorted correctly ([MATCHER_EVAL.md](MATCHER_EVAL.md)) |
| `tests/voice.test.ts` | Every spoken line has a clip; no clip runs long |
| `tests/api.test.ts` | Attacks on the only server route (`/api/stt`): no key, wrong file type, empty, oversized and size-less uploads, flooding (30/min limit), key never leaked in errors, no word hints sent upstream |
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
| Matcher: right answers accepted | 100% | 100% | 100% |
| Matcher: mistakes wrongly accepted | 0% | 0% | 0% |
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
- `/api/stt`:
  - answers "key not set" without a key;
  - refuses other methods (405);
  - gives other websites no CORS permission to call it.

## Fresh clone with Docker (as judges will run it)

`git clone` from GitHub into an empty folder → `docker compose up` with no `.env` → port 3000 shows the app, pages and assets load, and the API reports "not enabled" instead of crashing. The container runs as a non-root user; the image is 231 MB.

## Code and history

- Every commit was scanned for keys, tokens and sensitive files: none found.
- **Fixed in this pass:** `/api/stt` used to read the whole upload into memory before checking its size when no size header was sent. It now stops reading after 1 MB. A test confirms this: it fails on the old code and passes on the fix.
- **Dependencies:** `npm audit` reports 0 vulnerabilities. Next.js 15 pins PostCSS 8.4.31, which had 4 advisories. An npm `overrides` entry in `package.json` now gives it PostCSS 8.5.34 (the fixed version, same major), so no breaking Next 16 upgrade was needed.

## Known and accepted (hackathon scope)

- **CSP allows inline scripts,** which Next.js needs for its boot code. Removing that needs nonces.
- **The `/api/stt` rate limit** is per server instance and trusts `X-Forwarded-For`. That's fine behind Vercel. A self-hosted public copy with a Wispr key should sit behind a proxy that sets that header.
- **Not tested here: real speech recognition on a phone.** The browser pane blocks the mic; the app correctly falls back to carer buttons. Test it on Android Chrome over HTTPS.
