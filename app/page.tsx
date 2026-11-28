"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "./components/useProfile";
import { planToday } from "@/lib/today";
import { allSessions } from "@/lib/db";
import { LEVELS } from "@/lib/levels";
import {langTag,pick,t} from "@/lib/i18n";
import type { SessionRecord } from "@/lib/types";

export default function Home() {
  const router = useRouter();
  const { profile, ready } = useProfile();
  const [count, setCount] = useState<number | null>(null);
  const [last, setLast] = useState<SessionRecord | undefined>();

  useEffect(() => {
    if (ready && !profile) router.replace("/setup");
    if (!profile) return;
    planToday(profile).then((p) => setCount(p.length));
    allSessions().then((s) => setLast(s[s.length - 1]));
  }, [ready, profile, router]);

  if (!profile) return <main className="wrap" />;
  const lang = profile.lang;
  const level = LEVELS[profile.level - 1];

  return (
    <main className="wrap stack">
      <section className="card stack">
        <p className="muted">{t("tagline", lang)}</p>
        <h1>
          {profile.patientName} · {t("level", lang)} {profile.level}
        </h1>
        <p>
          <span className="chip on">{level.name[lang]}</span> <span className="muted">{level.about[lang]}</span>
        </p>
        <p>
          {t("todayWords", lang)}: <b>{count ?? "…"}</b>
        </p>
        {count === 0 ? (
          <p className="note">{t("nothingDue", lang)}</p>
        ) : (
          <Link className="btn primary big" href="/practice">
            {t("start", lang)}
          </Link>
        )}
      </section>

      {last && (
        <section className="card">
          <h2>{pick(lang, "पिछला अभ्यास", "मागचा सराव", "Last session")}</h2>
          <p>
            {new Date(last.startedAt).toLocaleDateString(langTag(lang), { weekday: "long", day: "numeric", month: "long" })}:{" "}
            <b>
              {last.report.trainedAlone}/{last.report.trainedN}
            </b>{" "}
            {pick(lang, "शब्द खुद बोले", "शब्द स्वतः बोलले", "words said alone")}
          </p>
          <Link href={`/practice/summary?id=${last.id}`}>{pick(lang, "पूरी रिपोर्ट देखें", "पूर्ण अहवाल पहा", "See full report")}</Link>
        </section>
      )}

      <section className="row">
        <Link className="btn" href="/words/edit">
          + {t("addWord", lang)}
        </Link>
        <Link className="btn" href="/report">
          {t("report", lang)}
        </Link>
      </section>
      <p className="muted">{t("disclaimer", lang)}</p>
    </main>
  );
}
