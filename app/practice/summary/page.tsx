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

  useEffect(() => {
    if (!id) return;
    getSession(id).then(setSession);
    allSessions().then((all) => setMoods(all.map((x) => ({ id: x.id, mood: x.mood }))));
    sessionAttempts(id).then((a) => setAttempts(a.sort((x, y) => x.at - y.at)));
    allWords().then((w) => setWords(new Map(w.map((x) => [x.id, x]))));
  }, [id]);

  if (!profile || !session) return <Skeleton kind="doc" />;
  const lang = profile.lang;
  const mins = Math.max(1, Math.round((session.endedAt - session.startedAt) / 60000));
  return (
    <main className="wrap stack" style={{ paddingTop: 10 }}>
      <h1>{COPY[lang].title}</h1>
      <p className="muted">
        {new Date(session.startedAt).toLocaleString(langTag(lang))} · {mins} min
      </p>
      <MoodCheck
        sessionId={session.id}
        initial={session.mood}
        lang={lang}
        onChange={(m) => setMoods((prev) => prev.map((x) => (x.id === session.id ? { ...x, mood: m } : x)))}
      />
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
      <ReportView report={session.report} lang={lang} attempts={attempts} words={words} />
      <div className="row no-print">
        <Link className="btn primary" href="/">{COPY[lang].home}</Link>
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
