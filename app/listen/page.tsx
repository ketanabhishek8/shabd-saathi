"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useProfile } from "../components/useProfile";
import { Picture } from "../components/Picture";
import { Skeleton } from "../components/Skeleton";
import { SpeakerIcon } from "../components/SpeakerIcon";
import { allWords, getMeta, mediaUrl, setMeta, uid } from "@/lib/db";
import { playUrl, speak, warmVoice } from "@/lib/media";
import { pick, t } from "@/lib/i18n";
import { buildRounds, interpretListen, listenSessions, LISTEN_KEEP, summariseListen, wrongKind, type ListenEntry, type ListenReading, type Round } from "@/lib/listen";
import type { Word } from "@/lib/types";

const ROUNDS = 6;

/** Listening: hear a word, touch its picture. Checks understanding, needs no speech. */
export default function Listen() {
  const { profile, ready } = useProfile();
  const [rounds, setRounds] = useState<Round[]>([]);
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [done, setDone] = useState(false);
  const log = useRef<ListenEntry[]>([]);
  const sessionId = useRef("");
  const [reading, setReading] = useState<ListenReading | null>(null);
  const lang = profile?.lang ?? "hi";
  const round = rounds[index];

  const [talking, setTalking] = useState(false);
  const say = useCallback(async (w: Word) => {
    setTalking(true);
    try {
      const rec = await mediaUrl(w.audio); // the family's own recording, if they made one
      if (rec) await playUrl(rec);
      else await speak(w.text, lang);
    } finally {
      setTalking(false);
    }
  }, [lang]);

  const begin = useCallback(async () => {
    if (!profile) return;
    warmVoice();
    const words = await allWords();
    setRounds(buildRounds(words, ROUNDS, profile.level));
    log.current = [];
    sessionId.current = uid();
    setReading(null);
    setIndex(0);
    setDone(false);
    setStarted(true);
  }, [profile]);

  // Say the word when a new round appears.
  useEffect(() => {
    if (!started || !round) return;
    setWrong([]);
    setSolved(false);
    const id = setTimeout(() => void say(round.target), 350);
    return () => clearTimeout(id);
  }, [started, round, say]);

  const router = useRouter();

  /** Carer skips this word: nothing is recorded for it. */
  function skip() {
    if (solved) return; // already moving on by itself
    if (index + 1 < rounds.length) setIndex(index + 1);
    else void finish();
  }

  /** Ends early: what was done is saved and read; with nothing done, go home. */
  function end() {
    if (log.current.length) void finish();
    else router.push("/");
  }

  async function finish() {
    const old = (await getMeta<ListenEntry[]>("listenLog")) ?? [];
    const earlier = listenSessions(old).slice(-3).flat();
    await setMeta("listenLog", [...old, ...log.current].slice(-LISTEN_KEEP));
    setReading(interpretListen(log.current, earlier, lang));
    setDone(true);
  }

  function touch(w: Word) {
    if (!round || solved || wrong.includes(w.id)) return;
    const first = wrong.length === 0;
    if (w.id === round.target.id) {
      if (first) log.current.push({ id: uid(), at: Date.now(), wordId: round.target.id, correct: true, touches: 1, session: sessionId.current });
      else {
        const e = log.current[log.current.length - 1];
        if (e) e.touches = wrong.length + 1;
      }
      setSolved(true);
      return;
    }
    if (first) log.current.push({ id: uid(), at: Date.now(), wordId: round.target.id, correct: false, touches: 1, wrong: wrongKind(round.target, w), picked: w.id, session: sessionId.current });
    const now = [...wrong, w.id];
    setWrong(now);
    if (now.length >= 2) setSolved(true); // two misses: show the right one and go on
    else void say(round.target); // a gentle second hearing, no "wrong" announced
  }

  useEffect(() => {
    if (!solved) return;
    const id = setTimeout(() => {
      if (index + 1 < rounds.length) setIndex(index + 1);
      else void finish();
    }, 1700);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved]);

  if (!ready || !profile) return <Skeleton kind="form" />;

  if (!started) {
    return (
      <main className="wrap stack solo">
        <h1>{pick(lang, "सुनकर पहचानें", "ऐकून ओळखा", "Listen and point")}</h1>
        <p>
          {pick(
            lang,
            "ऐप एक शब्द बोलता है। तीन फ़ोटो में से सही फ़ोटो को छुएँ। इसमें बोलना नहीं पड़ता।",
            "अॅप एक शब्द बोलतो. तीन फोटोंपैकी योग्य फोटोला स्पर्श करा. यात बोलावं लागत नाही.",
            "The app says a word. Touch the right picture out of three. No speaking needed.",
          )}
        </p>
        <p className="muted">
          {pick(lang, "यह समझ की जाँच है, बोलने की नहीं। तीन में से एक, इसलिए अंदाज़े से भी एक तिहाई सही आते हैं।", "ही समजण्याची तपासणी आहे, बोलण्याची नाही. तीनपैकी एक, म्हणून अंदाजानेही एक तृतीयांश बरोबर येतात.", "This checks understanding, not speaking. One of three, so guessing alone gets about a third right.")}
        </p>
        <button className="primary big" onClick={() => void begin()}>{pick(lang, "शुरू करें", "सुरू करा", "Start")}</button>
        <Link href="/" className="btn ghost" style={{ textAlign: "center" }}>{pick(lang, "वापस", "मागे", "Back")}</Link>
      </main>
    );
  }

  if (done) {
    const sum = summariseListen(log.current);
    const byId = new Map(rounds.flatMap((r) => r.options).map((w) => [w.id, w]));
    return (
      <main className="wrap stack" style={{ paddingTop: 40 }}>
        <h1>{pick(lang, "हो गया", "झालं", "All done")}</h1>
        <section className="card stack">
          <p className="prompt">{sum.correct} / {sum.tried} {pick(lang, "पहली बार में सही", "पहिल्यांदाच बरोबर", "right the first time")}</p>
          {reading && <p><b>{reading.headline}</b></p>}
          {reading?.lines.map((l, i) => <p key={i} className="muted">{l}</p>)}
        </section>
        <section className="card stack">
          <h2>{pick(lang, "हर शब्द", "प्रत्येक शब्द", "Each word")}</h2>
          <table>
            <tbody>
              {log.current.map((e) => {
                const w = byId.get(e.wordId);
                const p = e.picked ? byId.get(e.picked) : undefined;
                return (
                  <tr key={e.id}>
                    <td><b>{w?.text}</b></td>
                    <td>{e.correct ? "✓" : "✗"}</td>
                    <td>{e.correct ? "" : p ? pick(lang, `${p.text} छुआ`, `${p.text} स्पर्श केलं`, `touched ${p.text}`) : ""}{!e.correct && e.touches > 1 ? "" : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
        <Link href="/progress" className="btn primary big" style={{ textAlign: "center" }}>{pick(lang, "प्रगति देखें", "प्रगती पहा", "See progress")}</Link>
        <Link href="/exercises" className="btn ghost" style={{ textAlign: "center" }}>{pick(lang, "सभी गतिविधियाँ", "सर्व कृती", "All exercises")}</Link>
        <button className="ghost" onClick={() => void begin()}>{pick(lang, "फिर से", "पुन्हा", "Again")}</button>
      </main>
    );
  }

  if (!round) {
    return (
      <main className="wrap stack solo">
        <p>{pick(lang, "इसके लिए फ़ोटो वाले कम से कम 3 शब्द चाहिए।", "यासाठी फोटो असलेले किमान ३ शब्द हवेत.", "This needs at least 3 words with pictures.")}</p>
        <Link href="/" className="btn primary big" style={{ textAlign: "center" }}>{pick(lang, "होम", "होम", "Home")}</Link>
      </main>
    );
  }

  return (
    <main className="practice">
      <div className="practice-top">
        <div className="segs" role="progressbar" aria-valuemin={0} aria-valuemax={rounds.length} aria-valuenow={index}>
          {rounds.map((_, i) => <i key={i} className={i < index ? "d m-ok" : i === index ? "c" : ""} />)}
        </div>
        <small>{index + 1} / {rounds.length}</small>
      </div>
      <div className="stage cen" aria-live="polite">
        <p className="question">{pick(lang, "सुनिए, फिर सही फ़ोटो छुएँ", "ऐका, मग योग्य फोटोला स्पर्श करा", "Listen, then touch the right picture")}</p>
        <div className="opts">
          {round.options.map((w) => {
            const isTarget = w.id === round.target.id;
            const cls = ["opt", solved && isTarget ? "right" : "", wrong.includes(w.id) ? "miss" : ""].join(" ").trim();
            return (
              <button key={w.id} className={cls} onClick={() => touch(w)} aria-label={w.text} disabled={wrong.includes(w.id) && !solved}>
                <Picture src={w.photo} alt="" />
              </button>
            );
          })}
        </div>
        {solved && !wrong.length && <p className="prompt ok">{t("wellDone", lang)}</p>}
        <button className={talking ? "hear talking" : "hear"} onClick={() => void say(round.target)}>
          <span className="hear-ic"><SpeakerIcon size={24} /></span>
          <span>{pick(lang, "फिर सुनें", "पुन्हा ऐका", "Hear again")}</span>
        </button>
      </div>
      <footer className="carer-zone no-print">
        <div className="who">
          <span>{pick(lang, "देखभाल करने वाले के लिए", "काळजी घेणाऱ्यांसाठी", "For the carer")}</span>
        </div>
        <div className="carer-buttons" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <button className="skip" onClick={skip}>{t("skip", lang)} ›</button>
          <button onClick={end}>{t("endSession", lang)}</button>
        </div>
      </footer>
    </main>
  );
}
