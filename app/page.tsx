"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "./components/useProfile";
import { Picture } from "./components/Picture";
import { planToday } from "@/lib/today";
import { allSessions } from "@/lib/db";
import { LEVELS } from "@/lib/levels";
import { langTag, pick, t } from "@/lib/i18n";
import type { PlannedItem } from "@/lib/schedule";
import type { SessionRecord } from "@/lib/types";

export default function Home() {
  const router = useRouter();
  const { profile, ready } = useProfile();
  const [plan, setPlan] = useState<PlannedItem[] | null>(null);
  const [last, setLast] = useState<SessionRecord | undefined>();

  useEffect(() => {
    if (ready && !profile) router.replace("/setup");
    if (!profile) return;
    planToday(profile).then(setPlan);
    allSessions().then((s) => setLast(s[s.length - 1]));
  }, [ready, profile, router]);

  if (!profile) return <main className="wrap" />;
  const lang = profile.lang;
  const count = plan?.length ?? null;
  const today = new Date().toLocaleDateString(langTag(lang), { weekday: "long", day: "numeric", month: "long" });

  return (
    <main className="wrap stack">
      <header className="hello">
        <p className="muted">{today}</p>
        <h1>{profile.patientName}</h1>
        <p>{t("tagline", lang)}</p>
      </header>

      <section className="today">
        {count === 0 ? (
          <div className="stack">
            <h2>{t("nothingDue", lang)}</h2>
            <Link className="btn" href="/words/edit">+ {t("addWord", lang)}</Link>
          </div>
        ) : (
          <>
            <div className="fan" aria-hidden>
              {(plan ?? []).slice(0, 4).map((p) => (
                <div className="print" key={p.word.id}>
                  {p.word.photo ? <Picture src={p.word.photo} alt="" /> : <span className="ph">{p.word.text}</span>}
                </div>
              ))}
            </div>
            <p className="today-count">
              <b>{count ?? "…"}</b>
              {t("todayWords", lang)}
            </p>
            <Link className="btn primary big" href="/practice">
              {t("start", lang)}
            </Link>
          </>
        )}
      </section>

      {last && (
        <Link href={`/practice/summary?id=${last.id}`} className="card row" style={{ textDecoration: "none", color: "inherit", justifyContent: "space-between" }}>
          <span>
            <small>{pick(lang, "पिछला अभ्यास", "मागचा सराव", "Last session")}</small>
            <b style={{ display: "block", fontSize: "1.25rem" }}>
              {last.report.trainedAlone}/{last.report.trainedN} {pick(lang, "शब्द खुद बोले", "शब्द स्वतः बोलले", "words said alone")}
            </b>
          </span>
          <span className="chip">{pick(lang, "रिपोर्ट", "अहवाल", "Report")}</span>
        </Link>
      )}

      <section className="card">
        <div className="section-title">
          <h2>{pick(lang, "स्तर", "पातळ्या", "Levels")}</h2>
          <small>{t("level", lang)} {profile.level} / {LEVELS.length}</small>
        </div>
        <ol className="path">
          {LEVELS.map((l) => {
            const state = l.id < profile.level ? "done" : l.id === profile.level ? "now" : "locked";
            return (
              <li key={l.id} className={state}>
                <span className="step">{state === "done" ? "✓" : l.id}</span>
                <span>
                  <b>{l.name[lang]}</b>
                  <small>{l.about[lang]}</small>
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="links">
        <Link className="btn" href="/words/edit">+ {t("addWord", lang)}</Link>
        <Link className="btn" href="/report">{t("report", lang)}</Link>
        <Link className="btn" href="/guide">{pick(lang, "साथ अभ्यास के सुझाव", "सोबत सरावाच्या सूचना", "Tips for practising together")}</Link>
        <Link className="btn" href="/guide#therapist">{pick(lang, "स्पीच थेरेपिस्ट ढूँढें", "स्पीच थेरपिस्ट शोधा", "Find a speech therapist")}</Link>
      </section>
      <p className="muted">{t("disclaimer", lang)}</p>
    </main>
  );
}
