"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProfile } from "../components/useProfile";
import { Spark } from "../components/Spark";
import { DoseCard } from "../components/DoseCard";
import { LanguageSettings } from "../components/LanguageSettings";
import { NameSettings } from "../components/NameSettings";
import { ProbeCard } from "../components/ProbeCard";
import { maintenance, summariseProbes } from "@/lib/probes";
import { summariseDose } from "@/lib/dose";
import { allAttempts, allProbes, allSessions, allWords, wipeAll } from "@/lib/db";
import { attemptsCsv, minutesLabel, wordStats, type WordStat } from "@/lib/stats";
import { LEVELS } from "@/lib/levels";
import { langTag, pick, t } from "@/lib/i18n";
import type { Attempt, ProbeResult, SessionRecord, Word } from "@/lib/types";
import { Skeleton } from "../components/Skeleton";

export default function Progress() {
  const { profile, setProfile } = useProfile();
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [stats, setStats] = useState<WordStat[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [words, setWords] = useState<Map<string, Word>>(new Map());
  const [probes, setProbes] = useState<ProbeResult[]>([]);

  useEffect(() => {
    Promise.all([allSessions(), allAttempts(), allWords()]).then(([s, a, w]) => {
      setSessions(s);
      setAttempts(a);
      setWords(new Map(w.map((x) => [x.id, x])));
      setStats(wordStats(w, a));
    });
    allProbes().then(setProbes);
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

  async function startOver() {
    if (!confirm(pick(lang, "इस फ़ोन का सारा डेटा हमेशा के लिए मिटाना है?", "या फोनवरचा सगळा डेटा कायमचा पुसायचा?", "Erase all data on this phone for good?"))) return;
    await wipeAll();
    location.href = "/setup";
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

      <section className="card stack" id="settings">
        <h2>{pick(lang, "सेटिंग", "सेटिंग", "Settings")}</h2>
        <NameSettings profile={profile} onSaved={setProfile} />
        <LanguageSettings profile={profile} onSaved={setProfile} />
        <p className="muted">
          {pick(
            lang,
            "आवाज़ पहचान ब्राउज़र की अपनी है (Chrome में जहाँ हो सके, फ़ोन पर ही)।",
            "आवाज ओळख ब्राउझरची स्वतःची आहे (Chrome मध्ये जमेल तिथे फोनवरच).",
            "Speech recognition is the browser's own (on the phone itself where Chrome supports it).",
          )}
        </p>
        <button className="ghost" onClick={startOver}>{pick(lang, "सब मिटाकर नए सिरे से शुरू करें", "सगळं पुसून नव्याने सुरू करा", "Erase everything and start over")}</button>
      </section>
    </main>
  );
}
