"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "./components/useProfile";
import { Picture } from "./components/Picture";
import { planToday } from "@/lib/today";
import { allProbes, allSessions } from "@/lib/db";
import { checkDue, type CheckDue } from "@/lib/probes";
import { summariseDose } from "@/lib/dose";
import { LEVELS } from "@/lib/levels";
import { langTag, pick, t } from "@/lib/i18n";
import type { PlannedItem } from "@/lib/schedule";
import type { SessionRecord } from "@/lib/types";
import { Skeleton } from "./components/Skeleton";

export default function Home() {
  const router = useRouter();
  const { profile, ready } = useProfile();
  const [plan, setPlan] = useState<PlannedItem[] | null>(null);
  const [last, setLast] = useState<SessionRecord | undefined>();
  const [due, setDue] = useState<CheckDue>(null);
  const [weekDays, setWeekDays] = useState<boolean[]>([false, false, false, false, false, false, false]);

  useEffect(() => {
    if (ready && !profile) router.replace("/setup");
    if (!profile) return;
    planToday(profile).then(setPlan);
    Promise.all([allSessions(), allProbes()]).then(([s, probes]) => {
      setLast(s[s.length - 1]);
      setDue(checkDue(probes, s.map((x) => x.startedAt)));
      setWeekDays(summariseDose(s).weekDays);
    });
  }, [ready, profile, router]);

  if (!profile) return <Skeleton kind="home" />;
  const lang = profile.lang;
  const count = plan?.length ?? null;
  const firstPhoto = plan?.find((p) => p.word.photo)?.word.photo;
  const today = new Date().toLocaleDateString(langTag(lang), { weekday: "long", day: "numeric", month: "long" });

  const checkCard = due && (
    <section className="card stack check-due">
            <h2>
              {due === "baseline"
                ? pick(lang, "पहले: 2 मिनट की शब्द-जाँच", "आधी: 2 मिनिटांची शब्द-तपासणी", "First: a 2-minute naming check")
                : pick(lang, "हफ़्ते की शब्द-जाँच का समय", "आठवड्याच्या शब्द-तपासणीची वेळ", "Weekly naming check is due")}
            </h2>
            <p className="muted">
              {due === "baseline"
                ? pick(
                    lang,
                    "अभ्यास से पहले कुछ शब्द बिना मदद के। फिर हर हफ़्ते वही शब्द, ताकि असली सुधार दिखे।",
                    "सरावाआधी काही शब्द मदतीशिवाय. मग दर आठवड्याला तेच शब्द, म्हणजे खरी सुधारणा दिसेल.",
                    "A few words with no help before practice starts, then the same words each week, so real progress shows.",
                  )
                : pick(
                    lang,
                    "वही शब्द, बिना मदद के। इससे पता चलता है कि अभ्यास से कितना बदला।",
                    "तेच शब्द, मदतीशिवाय. यावरून कळतं की सरावाने किती बदललं.",
                    "The same words, with no help. It shows what practice has changed.",
                  )}
            </p>
            <Link className="btn primary" href="/check">{pick(lang, "जाँच शुरू करें", "तपासणी सुरू करा", "Start the check")}</Link>
          </section>
  );

  return (
    <main className="wrap stack">
      <header className="hello">
        <p className="muted">{today}</p>
        <h1 className="name-row">
          {profile.patientName}
          <Link href="/progress#settings" className="edit-name" aria-label={pick(lang, "नाम बदलें", "नाव बदला", "Change name")}>
            ✎
          </Link>
        </h1>
      </header>

      {/* The baseline check comes before any practice; the weekly one can wait below today's words. */}
      {due === "baseline" && checkCard}

      <div className="bento">
        {count === 0 ? (
          <div className="bt hero done">
            <div>
              <b>{t("nothingDue", lang)}</b>
            </div>
          </div>
        ) : (
          <Link href="/practice" className="bt hero">
            <div>
              <b>{pick(lang, `आज के ${count ?? "…"} शब्द`, `आजचे ${count ?? "…"} शब्द`, `${count ?? "…"} ${count === 1 ? "word" : "words"} today`)}</b>
              <span>{t("start", lang)}</span>
            </div>
            <span className="play" aria-hidden>▶</span>
          </Link>
        )}

        {firstPhoto && (
          <div className="bt pic" aria-hidden>
            <Picture src={firstPhoto} alt="" />
          </div>
        )}

        <Link href="/progress" className="bt week">
          <b>{pick(lang, `${weekDays.filter(Boolean).length} दिन`, `${weekDays.filter(Boolean).length} दिवस`, `${weekDays.filter(Boolean).length} ${weekDays.filter(Boolean).length === 1 ? "day" : "days"}`)}</b>
          <span>{pick(lang, "इस हफ़्ते अभ्यास", "या आठवड्यात सराव", "practised this week")}</span>
          <span className="dots" aria-hidden>
            {weekDays.map((on, i) => <i key={i} className={on ? "on" : ""} />)}
          </span>
        </Link>

        <a href="#levels" className="bt lvl">
          <b>{t("level", lang)} {profile.level}</b>
          <span>{LEVELS[profile.level - 1].name[lang]}</span>
        </a>

        <Link href="/words/edit" className="bt add">
          <TileIcon name="add" />
          <b>{t("addWord", lang)}</b>
          <span>{pick(lang, "बोलकर या टाइप करके", "बोलून किंवा टाइप करून", "By speaking or typing")}</span>
        </Link>

        {last && (
          <Link href={`/practice/summary?id=${last.id}`} className="bt last">
            <span>{pick(lang, "पिछला अभ्यास", "मागचा सराव", "Last session")}</span>
            <b>
              {last.report.trainedAlone}/{last.report.trainedN} {pick(lang, "खुद बोले", "स्वतः बोलले", "said alone")}
            </b>
          </Link>
        )}

        <Link href="/report" className="bt wide rep">
          <TileIcon name="report" />
          <span className="grow">
            <b>{pick(lang, "थेरेपिस्ट रिपोर्ट", "थेरपिस्ट अहवाल", "Therapist report")}</b>
            <span>{pick(lang, "प्रिंट या PDF", "प्रिंट किंवा PDF", "Print or PDF")}</span>
          </span>
          <span aria-hidden>→</span>
        </Link>

        <Link href="/guide" className="bt">
          <TileIcon name="tips" />
          <b>{pick(lang, "साथ अभ्यास के सुझाव", "सोबत सरावाच्या सूचना", "Practice tips")}</b>
        </Link>
        <Link href="/guide#therapist" className="bt">
          <TileIcon name="find" />
          <b>{pick(lang, "थेरेपिस्ट ढूँढें", "थेरपिस्ट शोधा", "Find a therapist")}</b>
        </Link>
      </div>

      {due === "weekly" && checkCard}

      <section className="card" id="levels">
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

      <p className="muted">{t("disclaimer", lang)}</p>
    </main>
  );
}

/** Line icons for the Home shortcut tiles, in a rounded badge. */
function TileIcon({ name }: { name: "report" | "add" | "tips" | "find" }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <span className="tile-icon" aria-hidden>
      <svg viewBox="0 0 24 24" width="22" height="22">
        {name === "report" && (<><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5A.5.5 0 0 1 6.5 20V4a.5.5 0 0 1 .5-.5z" {...p} /><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5" {...p} /></>)}
        {name === "add" && (<><rect x="3.5" y="5" width="13" height="13" rx="2.5" {...p} /><path d="m3.5 15 3.5-3.5 4.5 4.5M19.5 3v6M16.5 6h6" {...p} /></>)}
        {name === "tips" && (<><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z" {...p} /></>)}
        {name === "find" && (<><circle cx="10.5" cy="10.5" r="6" {...p} /><path d="m20 20-5-5M10.5 8v5M8 10.5h5" {...p} /></>)}
      </svg>
    </span>
  );
}
