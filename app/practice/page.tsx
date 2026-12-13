"use client";

// The practice session. One word at a time: the photo, then the patient tries;
// cues come only after a try (sentence → first sound → hearing the word).
// The carer can always overrule the recognizer with सही / नहीं.

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useProfile } from "../components/useProfile";
import { VoiceLine } from "../components/VoiceLine";
import { Picture } from "../components/Picture";
import { planToday } from "@/lib/today";
import { withOtherLanguages } from "@/lib/starter";
import { allCards, allSessions, allWords, getMeta, mediaUrl, saveSession, setMeta, uid } from "@/lib/db";
import { firstSound, matchUtterance } from "@/lib/match";
import { reduceWord, startWord, NOT_SAID, TOGETHER, type WordEvent, type WordState } from "@/lib/session";
import { newCard, reviewCard, dayNumber, type PlannedItem } from "@/lib/schedule";
import { analyseSession } from "@/lib/analysis";
import { MAX_LEVEL } from "@/lib/levels";
import { pickEngine, type Engine } from "@/lib/stt";
import { playUrl, speak, untilQuiet, warmVoice } from "@/lib/media";
import { askThenListen } from "@/lib/turns";
import { classifyMiss } from "@/lib/errors";
import { blank, pick, t } from "@/lib/i18n";
import { DEFAULT_WAIT } from "@/lib/guide";
import type { Attempt, Profile, Word } from "@/lib/types";
import { HeardLine } from "../components/HeardLine";
import { Skeleton } from "../components/Skeleton";


type Notice = "" | "carerOnly" | "micDenied";

/** How long a word the recognizer accepted stays up for the carer to check. */
const HOLD_MS = 4000;


type Mark = "ok" | "help" | "miss" | "skip";
const MARK_LABEL: Record<Mark, [string, string, string]> = {
  ok: ["खुद बोला", "स्वतः बोलले", "said alone"], help: ["मदद से बोला", "मदतीने बोलले", "said with help"],
  miss: ["नहीं बोल पाए", "बोलता आले नाही", "not said"], skip: ["छोड़ा", "वगळले", "skipped"],
};

export default function Practice() {
  const router = useRouter();
  const { profile, ready } = useProfile();
  const [plan, setPlan] = useState<PlannedItem[] | null>(null);
  const [index, setIndex] = useState(0);
  /** How each finished word went, for the progress bar: said alone, needed help, not said, skipped. */
  const [marks, setMarks] = useState<Mark[]>([]);
  const [started, setStarted] = useState(false);
  const [heard, setHeard] = useState("");
  /** False while the recognizer is still forming the text; true once it has settled. */
  const [heardSettled, setHeardSettled] = useState(false);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState<Notice>("");
  const [flash, setFlash] = useState(false);
  const [listenMs, setListenMs] = useState(DEFAULT_WAIT * 1000);
  const [guideSeen, setGuideSeen] = useState(true);
  const [state, dispatch] = useReducer(
    (s: WordState | null, e: WordEvent | { type: "reset"; at: number }) =>
      e.type === "reset" ? startWord("carer", e.at) : s ? reduceWord(s, e) : s,
    null,
  );

  const engine = useRef<Engine | null>(null);
  const words = useRef<Word[]>([]);
  const attempts = useRef<Attempt[]>([]);
  const sessionId = useRef(uid());
  const startedAt = useRef(0);
  const found = useRef<Set<string>>(new Set()); // category answers collected so far
  const finishing = useRef(false);
  const logged = useRef(-1); // index of the last word written to attempts (guards double effects)
  const asked = useRef(-1); // index of the last word whose question was spoken
  const readyFor = useRef(-1); // index of the last word whose answer timer started

  useEffect(() => {
    if (ready && !profile) router.replace("/welcome");
    if (!profile) return;
    planToday(profile).then(setPlan);
    warmVoice();
    getMeta<number>("waitSeconds").then((w) => w && setListenMs(w * 1000));
    getMeta<boolean>("guideSeen").then((seen) => setGuideSeen(Boolean(seen)));
    allWords().then((w) => (words.current = w));
  }, [ready, profile, router]);

  const item = plan?.[index];
  const word = item?.word;
  const lang = profile?.lang ?? "hi";

  // Preload the next picture and the carer's recording so nothing waits.
  useEffect(() => {
    const next = plan?.[index + 1]?.word;
    if (!next) return;
    mediaUrl(next.photo).then((u) => {
      if (u && !u.endsWith(".svg")) new Image().src = u;
    });
    mediaUrl(next.audio);
  }, [plan, index]);

  /** Checks what was heard against the current word. Returns true when accepted. */
  const onHeard = useCallback(
    (alts: string[], final: boolean, cue: number): boolean => {
      if (!word) return false;
      setHeard(alts[0] ?? "");
      setHeardSettled(final);
      if (word.kind === "category") {
        for (const v of word.variants) {
          if (matchUtterance(alts, { text: v }).verdict === "match") found.current.add(v);
        }
        if (found.current.size >= (word.answersWanted ?? 3)) {
          setHeardSettled(true);
          dispatch({ type: "heard", verdict: "match", heard: alts[0], at: Date.now() });
          return true;
        }
        return false;
      }
      const r = matchUtterance(alts, withOtherLanguages(word, profile?.alsoAccept));
      if (r.verdict === "match") {
        setHeard(r.heard);
        setHeardSettled(true);
        dispatch({ type: "heard", verdict: "match", heard: r.heard, at: Date.now() });
        return true;
      }
      // Only a final result counts as a miss; interim text is still changing.
      if (final && cue >= 0) {
        dispatch({ type: "heard", verdict: r.verdict, heard: r.heard, error: classifyMiss(r.heard, word, words.current), at: Date.now() });
        return true;
      }
      return false;
    },
    [word, profile?.alsoAccept],
  );

  const phaseKind = state?.phase.kind;
  const phaseCue = state && state.phase.kind !== "done" ? state.phase.cue : -1;

  // Listening whenever the state machine says so. For a new word the question is
  // asked first, and the mic opens only once the app has stopped talking, so it
  // never hears its own voice (which could be counted as a wrong answer).
  useEffect(() => {
    if (!started || !state || state.phase.kind !== "listening" || !engine.current || !word) return;
    let live = true;
    const cue = state.phase.cue;
    const eng = engine.current;
    const askNow = cue === 0 && asked.current !== index;
    if (askNow) asked.current = index;
    const q = word.kind === "verb" ? t("whatAction", lang) : word.kind === "category" ? word.sentence : t("whatIsThis", lang);
    askThenListen(
      eng,
      {
        quiet: untilQuiet,
        ask: askNow ? () => speak(q, lang) : undefined,
        live: () => live,
        onReady: () => {
          if (cue === 0 && readyFor.current !== index) {
            readyFor.current = index;
            dispatch({ type: "ready", at: Date.now() });
          }
          if (eng.kind !== "none") setListening(true);
        },
      },
      { lang, windowMs: listenMs, onHeard: (alts, final) => onHeard(alts, final, cue) },
    ).then((end) => {
      if (!live || eng.kind === "none" || end === "cancelled") return; // carer-only: wait for taps
      setListening(false);
      if (end === "silence") dispatch({ type: "silence", at: Date.now() });
      if (end === "denied" || end === "error") {
        setNotice(end === "denied" ? "micDenied" : "carerOnly");
        engine.current = { kind: "none", listen: async () => "denied", cancel() {} };
      }
    });
    return () => {
      live = false;
      engine.current?.cancel();
      setListening(false);
    };
    // Re-run only when the phase or cue changes, not on every state update ("ready" changes state too).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, phaseKind, phaseCue, index, lang, onHeard, listenMs]);

  // Playing cues.
  useEffect(() => {
    if (!state || state.phase.kind !== "cueing" || !word) return;
    let live = true;
    const cue = state.phase.cue;
    (async () => {
      if (cue === 1) await speak(blank(word.sentence).replace("……", ""), lang);
      if (cue === 2) {
        const target = word.kind === "category" ? word.variants.find((v) => !found.current.has(v)) ?? "" : word.text;
        await speak(firstSound(target), lang);
      }
      if (cue >= 3) {
        // Level 3: hear the whole word. Last try ("say it with me"): the same, introduced by the prompt.
        if (cue === TOGETHER) await speak(t("together", lang), lang);
        const url = await mediaUrl(word.audio);
        const say = word.kind === "category" ? word.variants.find((v) => !found.current.has(v)) ?? word.text : word.text;
        if (url && word.kind !== "category") await playUrl(url);
        else await speak(say, lang);
      }
      await new Promise((r) => setTimeout(r, 400));
      if (live) dispatch({ type: "cueShown" });
    })();
    return () => {
      live = false;
    };
  }, [state, word, lang]);

  const finishSession = useCallback(
    async (all: Attempt[], p: Profile) => {
      if (finishing.current) return;
      finishing.current = true;
      const now = Date.now();
      const today = dayNumber(now);
      const [cards, sessions, usedProbes] = await Promise.all([allCards(), allSessions(), getMeta<string[]>("usedProbes")]);
      const updated = all
        .filter((a) => !a.probe)
        .map((a) => reviewCard(cards.get(a.wordId) ?? newCard(a.wordId, today), a.cueLevel, today));
      const past = sessions.map((s) => ({ level: s.level, trainedN: s.report.trainedN, trainedAlone: s.report.trainedAlone }));
      const report = analyseSession(all, past, p.level);
      const nextLevel = report.levelDecision === "up" && !p.levelLock ? Math.min(MAX_LEVEL, p.level + 1) : p.level;
      const probes = all.filter((a) => a.probe).map((a) => a.wordId);
      if (probes.length) await setMeta("usedProbes", [...(usedProbes ?? []), ...probes]);
      await saveSession(
        { id: sessionId.current, startedAt: startedAt.current, endedAt: now, level: p.level, mode: "carer", report },
        all,
        updated,
        nextLevel !== p.level ? { ...p, level: nextLevel } : undefined,
      );
      router.replace(`/practice/summary?id=${sessionId.current}`);
    },
    [router],
  );

  // When a word is done: flash, then log it and move on. If the recognizer decided it was
  // right, the word stays up for HOLD_MS with what was heard, so the carer can check it:
  // tap "Right, next" to go on at once, or "No" to overrule; otherwise it moves on by itself.
  const stateRef = useRef(state);
  stateRef.current = state;
  const advanced = useRef(-1); // index of the last word moved past (guards timer + button)
  const [holdLeft, setHoldLeft] = useState(0);

  /** Writes the finished word to this session's attempts, once. */
  const logCurrent = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.phase.kind !== "done" || !word || !item) return;
    const { outcome, source } = st.phase;
    if (logged.current !== index && source !== "skipped") {
      logged.current = index;
      attempts.current.push({
        id: uid(),
        sessionId: sessionId.current,
        wordId: word.id,
        level: word.level,
        category: word.category,
        probe: item.probe,
        cueLevel: outcome,
        latencyMs: st.latencyMs,
        firstHeard: st.firstHeard,
        firstError: st.firstError,
        saidTogether: st.saidTogether,
        source: source === "carer" ? "carer" : "speech",
        at: Date.now(),
      });
    }
  }, [word, item, index]);

  const next = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.phase.kind !== "done" || !word || !item || !profile || advanced.current === index) return;
    advanced.current = index;
    logCurrent();
    {
      const { outcome, source } = st.phase;
      const m: Mark = source === "skipped" ? "skip" : outcome === 0 ? "ok" : outcome < NOT_SAID ? "help" : "miss";
      setMarks((prev) => { const n = [...prev]; n[index] = m; return n; });
    }
    setFlash(false);
    setHoldLeft(0);
    setHeard("");
    setHeardSettled(false);
    found.current = new Set();
    if (plan && index + 1 < plan.length) {
      setIndex(index + 1);
      dispatch({ type: "reset", at: Date.now() });
    } else finishSession(attempts.current, profile);
  }, [word, item, profile, index, plan, finishSession, logCurrent]);

  const held = state?.phase.kind === "done" && holdLeft > 0;

  useEffect(() => {
    if (!state || state.phase.kind !== "done" || !word) return;
    const { outcome, source } = state.phase;
    // Saying it together at the end still scores "not said", but it ends the word on a success.
    const ok = outcome < NOT_SAID || Boolean(state.saidTogether);
    setFlash(ok);
    if (ok && outcome === 0) speak(t("wellDone", lang), lang);
    const hold = ok && source === "speech";
    const ms = hold ? HOLD_MS : ok ? 1100 : 1600;
    const ends = Date.now() + ms;
    if (hold) setHoldLeft(Math.ceil(ms / 1000));
    const tick = hold ? setInterval(() => setHoldLeft(Math.max(1, Math.ceil((ends - Date.now()) / 1000))), 250) : undefined;
    const timer = setTimeout(next, ms);
    return () => {
      clearTimeout(timer);
      clearInterval(tick);
      setHoldLeft(0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.phase.kind, index]);

  /** The carer says the recognizer was wrong: go on to the next cue instead. */
  function overrule() {
    if (!word || !state || state.phase.kind !== "done") return;
    setFlash(false);
    const said = heard || state.firstHeard || "";
    dispatch({ type: "overrule", heard: said, error: said ? classifyMiss(said, word, words.current) : "none", at: Date.now() });
  }

  async function begin() {
    // The first tap unlocks the mic and audio on mobile browsers.
    engine.current = await pickEngine();
    if (engine.current.kind === "none") setNotice("carerOnly");
    startedAt.current = Date.now();
    setStarted(true);
    dispatch({ type: "reset", at: Date.now() });
  }

  if (!profile || !plan) return <Skeleton kind="practice" />;

  if (!plan.length) {
    return (
      <main className="wrap stack" style={{ paddingTop: 40 }}>
        <h1>{t("nothingDue", lang)}</h1>
        <button className="primary big" onClick={() => router.push("/")}>{pick(lang, "होम पर जाएँ", "मुख्य पानावर जा", "Go home")}</button>
      </main>
    );
  }

  if (!started || !state || !word) {
    return (
      <main className="practice">
        <div className="start-screen">
          <div className="fan" aria-hidden>
            {plan.slice(0, 4).map((p) => (
              <div className="print" key={p.word.id}>
                {p.word.photo ? <Picture src={p.word.photo} alt="" /> : <span className="ph">{p.word.text}</span>}
              </div>
            ))}
          </div>
          <h1 style={{ textAlign: "center" }}>
            {pick(lang, `आज के ${plan.length} शब्द`, `आजचे ${plan.length} शब्द`, `${plan.length} ${plan.length === 1 ? "word" : "words"} today`)}
          </h1>
          <p className="muted" style={{ textAlign: "center", maxWidth: "38ch", margin: "0 auto" }}>
            {pick(
              lang,
              "मरीज़ को फ़ोटो दिखाइए और उन्हें खुद शब्द याद करने दीजिए। ज़रूरत हो तभी मदद आएगी। ऐप गलत सुने तो नीचे के बटन इस्तेमाल करें।",
              "रुग्णाला फोटो दाखवा आणि त्यांना स्वतः शब्द आठवू द्या. गरज पडली तरच मदत येईल. ॲप चुकलं तर खालची बटणं वापरा.",
              "Show the patient the photo and let them find the word themselves. Help comes only when needed. If the app mishears, use the buttons below.",
            )}
          </p>
          {!guideSeen && (
            <Link href="/guide" className="note" style={{ textDecoration: "none" }}>
              <b>{pick(lang, "पहली बार? पहले 8 छोटे सुझाव पढ़िए", "पहिल्यांदा? आधी 8 छोट्या सूचना वाचा", "First time? Read 8 short tips first")}</b>
              <br />
              {pick(lang, "साथ अभ्यास कैसे करें, 2 मिनट में", "सोबत सराव कसा करायचा, 2 मिनिटांत", "How to practise together, in 2 minutes")}
            </Link>
          )}
          <button className="primary big" onClick={begin}>{t("start", lang)}</button>
          <button className="ghost" onClick={() => router.push("/")}>{pick(lang, "वापस", "मागे", "Back")}</button>
        </div>
      </main>
    );
  }

  const phase = state.phase;
  const cue = phase.kind === "done" ? 0 : phase.cue;
  const categoryTarget = word.variants.find((v) => !found.current.has(v)) ?? "";
  const question = word.kind === "verb" ? t("whatAction", lang) : t("whatIsThis", lang);

  return (
    <main className="practice">
      <div className="practice-top">
        <div className="segs" role="progressbar" aria-valuemin={0} aria-valuemax={plan.length} aria-valuenow={index}>
          {plan.map((_, i) => {
            const m = i < index ? marks[i] ?? "ok" : undefined;
            return <i key={i} className={i < index ? `d m-${m}` : i === index ? "c" : ""} title={m ? pick(lang, ...MARK_LABEL[m]) : undefined} />;
          })}
        </div>
        <small>{index + 1} / {plan.length}</small>
      </div>

      <div className="stage" aria-live="polite">
        {/* The word is the top card of a small deck; the cards behind it are the words still to come. */}
        <div className={`deck${index === plan.length - 1 ? " last one" : index === plan.length - 2 ? " last" : ""}`}>
          <div className={`deck-card ${flash ? "flash-ok" : ""}`}>
            {word.kind === "category" ? (
              <div className="question">
                {word.sentence}
                {found.current.size > 0 && <p className="muted" style={{ marginTop: 8 }}>✓ {[...found.current].join(", ")}</p>}
              </div>
            ) : (
              <div className="photo">{word.photo ? <Picture src={word.photo} alt="" /> : <span className="ph">?</span>}</div>
            )}
            {phase.kind === "done" ? (
              <p className={`prompt ${phase.outcome < NOT_SAID || state.saidTogether ? "ok" : ""}`}>
                {phase.outcome < NOT_SAID || state.saidTogether ? `${t("wellDone", lang)} ${word.kind === "category" ? "" : word.text}` : word.text}
              </p>
            ) : (
              word.kind !== "category" && <p className="prompt">{question}</p>
            )}
          </div>
        </div>

        {phase.kind !== "done" && cue > 0 && (
          <div className="chit">
            <span className="label">{t(cue === 1 ? "cue1" : cue === 2 ? "cue2" : cue === 3 ? "cue3" : "together", lang)}</span>
            {cue === 1 && <div className="sentence">{word.kind === "category" ? `${pick(lang, "जैसे:", "उदा.", "e.g.")} ${categoryTarget}…` : blank(word.sentence || "……")}</div>}
            {cue === 2 && <div className="akshara">{firstSound(word.kind === "category" ? categoryTarget : word.text)}…</div>}
            {cue >= 3 && <div className="whole">{word.kind === "category" ? categoryTarget : word.text}</div>}
          </div>
        )}

        <div className="voice">
          <VoiceLine listening={listening} heard={heard} />
          <span>{listening ? t("listening", lang) : ""}</span>
        </div>
        {notice && <p className="note">{t(notice, lang)}</p>}
        {item?.probe && <p className="muted" style={{ textAlign: "center" }}>{pick(lang, "यह जाँच वाला शब्द है (अभ्यास में नहीं)", "हा तपासणीचा शब्द आहे (सरावात नाही)", "This is a check word (not practised)")}</p>}
      </div>

      <footer className="carer-zone no-print">
        <div className="who">
          <span>{pick(lang, "देखभाल करने वाले के लिए", "काळजी घेणाऱ्यांसाठी", "For the carer")}</span>
          <button
            onClick={() => {
              logCurrent(); // a word still on screen (e.g. during the hold) counts too
              if (attempts.current.length) finishSession(attempts.current, profile);
              else router.push("/");
            }}
          >
            {t("endSession", lang)}
          </button>
        </div>
        {/* What the recognizer heard, for the carer only: a wrong word is never shown to the patient. */}
        <HeardLine text={heard} settled={heardSettled} lang={lang} />
        <div className="carer-buttons">
          {held ? (
            <button className="ok" onClick={next}>
              ✓ {t("rightNext", lang)}
              <span className="count" aria-label={pick(lang, `${holdLeft} सेकंड में आगे`, `${holdLeft} सेकंदात पुढे`, `next in ${holdLeft} s`)}>{holdLeft}</span>
            </button>
          ) : (
            <button className="ok" disabled={phase.kind === "done"} onClick={() => dispatch({ type: "carer", correct: true, at: Date.now() })}>✓ {t("correct", lang)}</button>
          )}
          <button
            className="miss"
            disabled={!held && phase.kind !== "listening"}
            onClick={() => (held ? overrule() : dispatch({ type: "carer", correct: false, at: Date.now() }))}
          >
            ✗ {t("notRight", lang)}
          </button>
          <button className="skip" disabled={phase.kind === "done"} onClick={() => dispatch({ type: "skip" })}>{t("skip", lang)}</button>
        </div>
      </footer>
    </main>
  );
}
