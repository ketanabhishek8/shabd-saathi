"use client";


import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useProfile } from "../../components/useProfile";
import { ReportView, COPY } from "../../components/ReportView";
import { allSessions, allWords, getSession, sessionAttempts } from "@/lib/db";
import { MoodCheck } from "../../components/MoodCheck";
import { lowMoodPattern, type Mood } from "@/lib/mood";
import { langTag, pick } from "@/lib/i18n";
import type { Attempt, SessionRecord, Word } from "@/lib/types";
import { isInstalledApp } from "@/lib/reportSnapshot";
import { Skeleton } from "../../components/Skeleton";
import { Picture } from "../../components/Picture";
import { NOT_SAID, OUTCOME_LABEL } from "@/lib/session";
import { DOSE, summariseDose, weekStart } from "@/lib/dose";
import { streaks } from "@/lib/streak";
import { WeekRow } from "../../components/WeekRow";

function SummaryInner() {
  const id = useSearchParams().get("id");
  const { profile } = useProfile();
  const [session, setSession] = useState<SessionRecord | undefined>();
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [words, setWords] = useState<Map<string, Word>>(new Map());
  // An iPhone home-screen app can't print; there the Report tab carries printing to Safari.
  const [canPrint, setCanPrint] = useState(false);
  useEffect(() => setCanPrint(!isInstalledApp()), []);
  const [moods, setMoods] = useState<{ id: string; mood?: Mood }[]>([]);
  const [all, setAll] = useState<SessionRecord[]>([]);

  useEffect(() => {
    if (!id) return;
    getSession(id).then(setSession);
    allSessions().then((list) => {
      setAll(list);
      setMoods(list.map((x) => ({ id: x.id, mood: x.mood })));
    });
    sessionAttempts(id).then((a) => setAttempts(a.sort((x, y) => x.at - y.at)));
    allWords().then((w) => setWords(new Map(w.map((x) => [x.id, x]))));
  }, [id]);

  if (!profile || !session) return <Skeleton kind="doc" />;
  const lang = profile.lang;
  const mins = Math.max(1, Math.round((session.endedAt - session.startedAt) / 60000));
  const trained = attempts.filter((a) => !a.probe);
  const said = trained.filter((a) => a.cueLevel < NOT_SAID).length;
  const alone = trained.filter((a) => a.cueLevel === 0).length;
  const dose = summariseDose(all);
  const streak = streaks(all.map((x) => x.startedAt));
  const days = dose.weekDays.filter(Boolean).length;
  const todayIdx = (new Date().getDay() + 6) % 7;
  const fromToday = new Date(session.startedAt).toDateString() === new Date().toDateString();
  const { low, high } = DOSE.daysPerWeek;
  const letters = lang === "en" ? ["M", "T", "W", "T", "F", "S", "S"] : ["सो", "मं", "बु", "गु", "शु", "श", "र"];

  return (
    <main className="wrap done-page">
      <header className="done-head">
        <div className="rekha thick">
          <h1 style={{ fontSize: "1.25rem" }}>{fromToday ? pick(lang, "आज का अभ्यास पूरा", "आजचा सराव पूर्ण", "Today's practice is done") : pick(lang, "अभ्यास पूरा", "सराव पूर्ण", "Practice done")}</h1>
          <span className="muted">
            {new Date(session.startedAt).toLocaleDateString(langTag(lang), { day: "numeric", month: "long" })}, {mins} min
          </span>
        </div>
        <div className="num">
          <b>{said}</b>
          <span>/ {trained.length} {pick(lang, "शब्द बोले", "शब्द बोलले", "words said")}</span>
        </div>
        <p>
          <b>{pick(lang, `${alone} खुद से`, `${alone} स्वतः`, `${alone} on their own`)}</b>
          {pick(lang, `, ${said - alone} मदद से।`, `, ${said - alone} मदतीने.`, `, ${said - alone} with help.`)}
        </p>
      </header>

      {/* Asked first, while the carer still has the session in mind. */}
      <section className="mood-sec">
        <MoodCheck
          sessionId={session.id}
          initial={session.mood}
          lang={lang}
          onChange={(m) => setMoods((prev) => prev.map((x) => (x.id === session.id ? { ...x, mood: m } : x)))}
        />
      </section>
      {lowMoodPattern(moods.slice(0, moods.findIndex((x) => x.id === session.id) + 1).map((x) => x.mood)) && (
        <div className="alert stack">
          <p>
            {pick(
              lang,
              "पिछले कुछ अभ्यासों में वे उदास या थके लगे। स्ट्रोक के बाद उदासी आम है और इसका इलाज हो सकता है। कृपया डॉक्टर या थेरेपिस्ट को बताइए।",
              "मागच्या काही सरावांत ते उदास किंवा थकलेले वाटले. स्ट्रोकनंतर उदासी सामान्य आहे आणि तिच्यावर उपचार होऊ शकतात. कृपया डॉक्टर किंवा थेरपिस्टना सांगा.",
              "They seemed low or tired in recent sessions. Low mood is common after a stroke and can be treated. Please tell their doctor or therapist.",
            )}
          </p>
        </div>
      )}

      {all.length > 0 && (
        <section>
          <div className="rekha">
            <h2>{pick(lang, "इस हफ़्ते", "या आठवड्यात", "This week")}</h2>
            <span>
              {pick(lang, `${days} दिन`, `${days} दिवस`, `${days} ${days === 1 ? "day" : "days"}`)}
              {days >= low ? pick(lang, ", लक्ष्य पूरा", ", ध्येय पूर्ण", ", aim met") : pick(lang, `, लक्ष्य ${low} से ${high}`, `, ध्येय ${low} ते ${high}`, `, aim ${low} to ${high}`)}
            </span>
          </div>
          <div style={{ marginTop: 14 }}>
            <WeekRow weekDays={dose.weekDays} todayIdx={todayIdx} monday={weekStart(Date.now())} letters={letters} lang={lang} days={days} pop={fromToday} />
          </div>
          {fromToday && streak.current > 0 && (
            <p style={{ marginTop: 12 }}>
              {pick(lang, "आज जुड़ गया: ", "आज जोडला गेला: ", "Today added: ")}
              <b>{pick(lang, `${streak.current} दिन लगातार`, `${streak.current} दिवस सलग`, `${streak.current} ${streak.current === 1 ? "day" : "days"} in a row`)}</b>
              {lang === "en" ? "." : lang === "mr" ? "." : "।"}
            </p>
          )}
        </section>
      )}

      {/* Today's words, each with how it went: the same photos the patient just practised. */}
      <section>
        <div className="rekha">
          <h2>{pick(lang, "हर शब्द", "प्रत्येक शब्द", "Each word")}</h2>
        </div>
        <div className="strip">
          {trained.map((a) => {
            const w = words.get(a.wordId);
            const how = a.cueLevel === 0 ? "alone" : a.cueLevel >= NOT_SAID ? "not" : "helped";
            return (
              <figure key={a.id} className={how}>
                {w?.photo ? <Picture src={w.photo} alt="" /> : <span className="ph">{w?.text}</span>}
                <figcaption>
                  {w?.text ?? "?"}
                  <small>{OUTCOME_LABEL[lang][Math.min(a.cueLevel, NOT_SAID)]}</small>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </section>

      <ReportView report={session.report} lang={lang} attempts={attempts} words={words} />
      <div className="row no-print">
        <Link className="btn home-btn" href="/">{COPY[lang].home}</Link>
        {canPrint && <button onClick={() => window.print()} aria-label={pick(lang, "प्रिंट करें", "प्रिंट करा", "Print")}>🖨</button>}
      </div>
    </main>
  );
}

export default function Summary() {
  return (
    <Suspense>
      <SummaryInner />
    </Suspense>
  );
}
