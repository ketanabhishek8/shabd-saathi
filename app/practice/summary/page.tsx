"use client";

import { pick, langTag } from "@/lib/i18n";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useProfile } from "../../components/useProfile";
import { ReportView, COPY } from "../../components/ReportView";
import { allWords, getSession, sessionAttempts } from "@/lib/db";
import type { Attempt, SessionRecord, Word } from "@/lib/types";

function SummaryInner() {
  const id = useSearchParams().get("id");
  const { profile } = useProfile();
  const [session, setSession] = useState<SessionRecord | undefined>();
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [words, setWords] = useState<Map<string, Word>>(new Map());

  useEffect(() => {
    if (!id) return;
    getSession(id).then(setSession);
    sessionAttempts(id).then((a) => setAttempts(a.sort((x, y) => x.at - y.at)));
    allWords().then((w) => setWords(new Map(w.map((x) => [x.id, x]))));
  }, [id]);

  if (!profile || !session) return <main className="wrap" />;
  const lang = profile.lang;
  const mins = Math.max(1, Math.round((session.endedAt - session.startedAt) / 60000));
  return (
    <main className="wrap stack" style={{ paddingTop: 10 }}>
      <h1>{COPY[lang].title}</h1>
      <p className="muted">
        {new Date(session.startedAt).toLocaleString(langTag(lang))} · {mins} min
      </p>
      <ReportView report={session.report} lang={lang} attempts={attempts} words={words} />
      <div className="row no-print">
        <Link className="btn primary" href="/">{COPY[lang].home}</Link>
        <button onClick={() => window.print()}>🖨</button>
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
