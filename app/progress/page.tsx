"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProfile } from "../components/useProfile";
import { Spark } from "../components/Spark";
import { DoseCard } from "../components/DoseCard";
import { ProbeCard } from "../components/ProbeCard";
import { maintenance, summariseProbes } from "@/lib/probes";
import { summariseDose } from "@/lib/dose";
import { allAttempts, allProbes, allSessions, allWords, getMeta } from "@/lib/db";
import { COPY } from "../components/ReportView";
import { interpretListen, listenSessions, summariseListen, type ListenEntry } from "@/lib/listen";
import { attemptsCsv, minutesLabel, wordStats, type WordStat } from "@/lib/stats";
import { LEVELS } from "@/lib/levels";
import { langTag, pick, t } from "@/lib/i18n";
import type { Attempt, ProbeResult, SessionRecord, Word } from "@/lib/types";
import { Skeleton } from "../components/Skeleton";

export default function Progress() {
  const { profile } = useProfile();
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [stats, setStats] = useState<WordStat[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [words, setWords] = useState<Map<string, Word>>(new Map());
  const [probes, setProbes] = useState<ProbeResult[]>([]);
  const [listenLog, setListenLog] = useState<ListenEntry[]>([]);

  useEffect(() => {
    Promise.all([allSessions(), allAttempts(), allWords()]).then(([s, a, w]) => {
      setSessions(s);
      setAttempts(a);
      setWords(new Map(w.map((x) => [x.id, x])));
      setStats(wordStats(w, a));
    });
    allProbes().then(setProbes);
    getMeta<ListenEntry[]>("listenLog").then((l) => setListenLog(l ?? []));
  }, []);

  if (!profile) return <Skeleton kind="doc" />;
  const lang = profile.lang;
  const weekAgo = Date.now() - 7 * 86_400_000;
  const week = sessions.filter((s) => s.startedAt >= weekAgo);
  const minutes = minutesLabel(week.reduce((m, s) => m + (s.endedAt - s.startedAt), 0), week.length);
  const mastered = stats.filter((s) => s.recent.slice(-2).every((v) => v === 0) && s.recent.length >= 2).length;

  function downloadCsv() {
    const blob = new Blob(["﻿" + attemptsCsv(attempts, words, probes)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const d = new Date();
    a.download = `shabd-saathi-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000); // free the file from memory
  }


  return (
    <main className="wrap stack">
      <h1>{t("progress", lang)}</h1>
      <div className="row">
        <Link className="btn primary" href="/report">{t("report", lang)}</Link>
        <button onClick={downloadCsv} disabled={!attempts.length}>
          {pick(lang, "डेटा डाउनलोड (CSV)", "डेटा डाउनलोड (CSV)", "Download data (CSV)")}
        </button>
      </div>
      <section className="stats">
        <div className="card stat">
          <span className="muted">{t("level", lang)}</span>
          <b>{profile.level} / {LEVELS.length}</b>
          <small>{LEVELS[profile.level - 1].name[lang]}</small>
        </div>
        <div className="card stat">
          <span className="muted">{pick(lang, "इस हफ़्ते", "या आठवड्यात", "This week")}</span>
          <b>{week.length}</b>
          <small>{pick(lang, "अभ्यास", "सराव", week.length === 1 ? "session" : "sessions")} · {minutes}</small>
        </div>
        <div className="card stat">
          <span className="muted">{pick(lang, "पक्के हुए शब्द", "पक्के झालेले शब्द", "Words secured")}</span>
          <b>{mastered}</b>
          <small>{pick(lang, "पिछली 2 बार खुद बोले", "शेवटचे 2 वेळा स्वतः", "said alone the last 2 times")}</small>
        </div>
      </section>

      <ProbeCard
        summary={summariseProbes(probes, sessions.length ? Math.min(...sessions.map((x) => x.startedAt)) : null)}
        maintained={maintenance(attempts)}
        lang={lang}
      />

      {/* Speaking: what the last naming sessions mean, in the same words as the session summary. */}
      {sessions.length > 0 && (() => {
        const c = COPY[lang];
        const last = sessions[sessions.length - 1].report;
        return (
          <section className="card stack">
            <h2>{pick(lang, "बोलना: इसका मतलब क्या है", "बोलणं: याचा अर्थ काय", "Speaking: what this means")}</h2>
            <p><b>{last.trainedAlone}/{last.trainedN}</b> {c.alone}</p>
            <p className="muted">{c.trendText[last.trend]}</p>
            <p className="muted">{c.level[last.levelDecision]}</p>
            {last.tellTherapist && <p className="note">{c.therapist}</p>}
          </section>
        );
      })()}

      {/* Understanding: Listen and point, per session, against guessing (1 in 3). */}
      {listenLog.length > 0 && (() => {
        const groups = listenSessions(listenLog);
        const lastG = groups[groups.length - 1];
        const earlier = groups.slice(-4, -1).flat();
        const reading = interpretListen(lastG, earlier, lang);
        const wk = summariseListen(listenLog, weekAgo);
        return (
          <section className="card stack">
            <h2>{pick(lang, "समझना: सुनकर पहचानें", "समजणं: ऐकून ओळखा", "Understanding: Listen and point")}</h2>
            <p>
              <b>{wk.correct}/{wk.tried}</b> {pick(lang, "इस हफ़्ते पहली बार में सही", "या आठवड्यात पहिल्यांदाच बरोबर", "right the first time this week")}
              <small className="muted"> ({pick(lang, "अंदाज़े से लगभग एक तिहाई", "अंदाजाने साधारण एक तृतीयांश", "guessing alone gives about a third")})</small>
            </p>
            <div className="listen-bars" aria-label={pick(lang, "हर अभ्यास में सही का हिस्सा", "प्रत्येक सरावात बरोबरचा हिस्सा", "Share right in each session")}>
              {groups.slice(-10).map((g, i) => {
                const x = g.filter((e) => e.correct).length / g.length;
                return <i key={i} title={`${Math.round(x * 100)}%`} style={{ height: `${Math.max(8, x * 100)}%`, background: x >= 0.8 ? "var(--ok)" : x < 0.4 ? "var(--miss)" : "var(--ink-2)" }} />;
              })}
            </div>
            <p><b>{reading.headline}</b></p>
            {reading.lines.map((l, i) => <p key={i} className="muted">{l}</p>)}
          </section>
        );
      })()}

      <DoseCard dose={summariseDose(sessions)} lang={lang} />

      <section className="card">
        <h2>{pick(lang, "शब्द-दर-शब्द प्रगति", "शब्दवार प्रगती", "Progress by word")}</h2>
        {stats.length === 0 ? (
          <p className="muted">{pick(lang, "अभी तक कोई अभ्यास नहीं हुआ।", "अजून सराव झालेला नाही.", "No practice yet.")}</p>
        ) : (
          <table>
            <thead>
              <tr><th>{t("word", lang)}</th><th>{pick(lang, "खुद", "स्वतः", "Alone")}</th><th>{pick(lang, "पिछली कोशिशें", "शेवटचे प्रयत्न", "Recent tries")}</th></tr>
            </thead>
            <tbody>
              {stats.map((s) => (
                <tr key={s.word.id}>
                  <td><b>{s.word.text}</b> <small>L{s.word.level}</small></td>
                  <td>{s.alone}/{s.tries}</td>
                  <td><Spark values={s.recent} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h2>{pick(lang, "पिछले अभ्यास", "मागचे सराव", "Past sessions")}</h2>
        <table>
          <tbody>
            {[...sessions].reverse().slice(0, 20).map((s) => (
              <tr key={s.id}>
                <td>{new Date(s.startedAt).toLocaleDateString(langTag(lang), { day: "numeric", month: "short" })}</td>
                <td>L{s.level}</td>
                <td>{s.report.trainedAlone}/{s.report.trainedN}</td>
                <td><Link href={`/practice/summary?id=${s.id}`}>{pick(lang, "विश्लेषण", "विश्लेषण", "Summary")}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

    </main>
  );
}
