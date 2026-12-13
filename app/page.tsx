"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "./components/useProfile";
import { Picture } from "./components/Picture";
import { planToday } from "@/lib/today";
import { allProbes, allSessions } from "@/lib/db";
import { checkDue, type CheckDue } from "@/lib/probes";
import { DOSE, summariseDose, weekStart, type DoseSummary } from "@/lib/dose";
import { streaks, type Streak } from "@/lib/streak";
import { LEVELS, RULES, levelProgress, type LevelProgress } from "@/lib/levels";
import { langTag, pick, t } from "@/lib/i18n";
import type { PlannedItem } from "@/lib/schedule";
import type { SessionRecord } from "@/lib/types";
import { Skeleton } from "./components/Skeleton";
import { WeekRow } from "./components/WeekRow";

export default function Home() {
  const router = useRouter();
  const { profile, ready } = useProfile();
  const [plan, setPlan] = useState<PlannedItem[] | null>(null);
  const [last, setLast] = useState<SessionRecord | undefined>();
  const [due, setDue] = useState<CheckDue>(null);
  const [dose, setDose] = useState<DoseSummary | null>(null);
  const [lvl, setLvl] = useState<LevelProgress | null>(null);
  const [streak, setStreak] = useState<Streak | null>(null);

  useEffect(() => {
    if (ready && !profile) router.replace("/welcome");
    if (!profile) return;
    planToday(profile).then(setPlan);
    Promise.all([allSessions(), allProbes()]).then(([s, probes]) => {
      setLast(s[s.length - 1]);
      setDue(checkDue(probes, s.map((x) => x.startedAt)));
      setDose(summariseDose(s));
      setStreak(streaks(s.map((x) => x.startedAt)));
      setLvl(levelProgress(s.map((x) => ({ level: x.level, trainedN: x.report.trainedN, trainedAlone: x.report.trainedAlone })), profile.level));
    });
  }, [ready, profile, router]);

  if (!profile) return <Skeleton kind="home" />;
  const lang = profile.lang;
  const count = plan?.length ?? null;
  const photos = (plan ?? []).filter((p) => p.word.photo).slice(0, 3).map((p) => p.word.photo as string);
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

  const weekDays = dose?.weekDays ?? [false, false, false, false, false, false, false];
  const days = weekDays.filter(Boolean).length;
  const monday = weekStart(Date.now());
  const todayIdx = (new Date().getDay() + 6) % 7;
  const dayLetters = lang === "en" ? ["M", "T", "W", "T", "F", "S", "S"] : ["सो", "मं", "बु", "गु", "शु", "श", "र"];

  const { low, high } = DOSE.daysPerWeek;
  const goalLine =
    days >= high
      ? pick(lang, "इस हफ़्ते का लक्ष्य पूरा।", "या आठवड्याचं ध्येय पूर्ण.", "This week's aim is met.")
      : days >= low
        ? streak?.today
          ? pick(lang, "लक्ष्य पूरा।", "ध्येय पूर्ण.", "Aim met.")
          : pick(lang, `लक्ष्य पूरा। आज करें तो ${days + 1} दिन।`, `ध्येय पूर्ण. आज केलं तर ${days + 1} दिवस.`, `Aim met. Practise today for ${days + 1} days.`)
        : pick(lang, `लक्ष्य तक ${low - days} दिन और।`, `ध्येयापर्यंत आणखी ${low - days} दिवस.`, `${low - days} more ${low - days === 1 ? "day" : "days"} to reach the aim.`);
  const level = LEVELS[profile.level - 1];
  const rate = lvl?.top ? 1 : lvl?.rate ?? null;

  return (
    <>
      {/* The indigo band: the greeting and today's words, under the header that shares its colour. */}
      <section className="home-band">
        <div className="home-band-in">
          <p className="day">{today}</p>
          <h1 className="name-row greet">
            {pick(lang, "नमस्ते", "नमस्कार", "Hello")}, {profile.patientName}
            <Link href="/settings" className="edit-name" aria-label={pick(lang, "नाम बदलें", "नाव बदला", "Change name")}>
              ✎
            </Link>
          </h1>
          {count === 0 ? (
            <p className="today-none">{t("nothingDue", lang)}</p>
          ) : (
            <Link href="/practice" className="today-go">
              <span className="today">
                <span className="fan3" aria-hidden>
                  {photos.map((src) => (
                    <Picture key={src} src={src} alt="" />
                  ))}
                </span>
                <span>
                  <b>{pick(lang, `आज के ${count ?? "…"} शब्द`, `आजचे ${count ?? "…"} शब्द`, `${count ?? "…"} ${count === 1 ? "word" : "words"} today`)}</b>
                  <small>{pick(lang, "फ़ोटो देखिए, शब्द बोलिए।", "फोटो पाहा, शब्द बोला.", "Look at the photo, say the word.")}</small>
                </span>
              </span>
              <span className="start">
                <svg viewBox="0 0 24 24" aria-hidden><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
                {t("start", lang)}
              </span>
            </Link>
          )}
        </div>
      </section>

      <main className="wrap home">
        {/* The baseline check comes before any practice; the weekly one is a reminder. */}
        {due === "baseline" && checkCard}
        {due === "weekly" && (
          <Link href="/check" className="row-link">
            <span>
              {pick(lang, "हफ़्ते की शब्द-जाँच का समय", "आठवड्याच्या शब्द-तपासणीची वेळ", "Weekly naming check is due")}
              <small className="muted">{pick(lang, "2 मिनट, बिना मदद", "2 मिनिटे, मदतीशिवाय", "2 minutes, no help")}</small>
            </span>
            <span aria-hidden>›</span>
          </Link>
        )}

        {/* Exercises sit right under the checks, above the week: they are practice, not a footnote. */}
        <section className="home-sec">
          <div className="rekha">
            <h2>{pick(lang, "अभ्यास के तरीके", "सरावाचे प्रकार", "Exercises")}</h2>
          </div>
          <nav className="more">
            <Link href="/listen">
              <TileIcon name="ear" />
              <span>
                <b>{pick(lang, "सुनकर पहचानें", "ऐकून ओळखा", "Listen and point")}</b>
                <small>{pick(lang, "शब्द सुनें, सही फ़ोटो छुएँ। बोलना नहीं पड़ता।", "शब्द ऐका, योग्य फोटो स्पर्श करा. बोलावं लागत नाही.", "Hear a word, touch the right picture. No speaking needed.")}</small>
              </span>
              <span className="go" aria-hidden>›</span>
            </Link>
            <Link href="/exercises">
              <TileIcon name="level" />
              <span>
                <b>{pick(lang, "सभी गतिविधियाँ", "सर्व कृती", "All exercises")}</b>
                <small>{pick(lang, "फ़ोटो देखकर बोलना, सुनकर पहचानना", "फोटो पाहून बोलणं, ऐकून ओळखणं", "Name the picture, listen and point")}</small>
              </span>
              <span className="go" aria-hidden>›</span>
            </Link>
          </nav>
        </section>

        {/* The week: Monday first, practised days green, today ringed in turmeric. */}
        <Link href="/progress" className="home-sec week-sec">
          <span className="rekha">
            <h2>{pick(lang, "इस हफ़्ते", "या आठवड्यात", "This week")}</h2>
            <span>{pick(lang, `लक्ष्य: ${low} से ${high} दिन`, `ध्येय: ${low} ते ${high} दिवस`, `Aim: ${low} to ${high} days`)}</span>
          </span>
          <span className="wk-nums">
            <span className="main">
              <b>{days}</b>
              <span>{pick(lang, "दिन", "दिवस", days === 1 ? "day" : "days")}</span>
            </span>
            <span className="side">
              <b>{pick(lang, `${dose?.minutesThisWeek ?? 0} मिनट`, `${dose?.minutesThisWeek ?? 0} मिनिटे`, `${dose?.minutesThisWeek ?? 0} min`)}</b>{" "}
              {pick(lang, "अभ्यास", "सराव", "practice")}
              {streak && streak.longest > 0 && (
                <>
                  <br />
                  {streak.current > 0 ? (
                    <>
                      <b>{pick(lang, `${streak.current} दिन`, `${streak.current} दिवस`, `${streak.current} ${streak.current === 1 ? "day" : "days"}`)}</b>{" "}
                      {pick(lang, `लगातार, सबसे लंबा ${streak.longest}`, `सलग, सर्वात मोठा ${streak.longest}`, `in a row, longest ${streak.longest}`)}
                    </>
                  ) : (
                    <>
                      {pick(lang, "सबसे लंबा लगातार: ", "सर्वात मोठा सलग: ", "Longest run: ")}
                      <b>{pick(lang, `${streak.longest} दिन`, `${streak.longest} दिवस`, `${streak.longest} ${streak.longest === 1 ? "day" : "days"}`)}</b>
                    </>
                  )}
                </>
              )}
            </span>
          </span>
          <WeekRow weekDays={weekDays} todayIdx={todayIdx} monday={monday} letters={dayLetters} lang={lang} days={days} />
          <span className="wk-goal">
            <span className="pips" aria-hidden>
              {Array.from({ length: high }, (_, i) => (
                <i key={i} className={[i >= low ? "opt" : "", i < days ? "on" : ""].join(" ").trim()} />
              ))}
            </span>
            {goalLine}
          </span>
        </Link>

        {/* Level: five steps that rise; the current one fills with the share of words said alone lately. */}
        <section className="home-sec" id="levels">
          <div className="rekha">
            <h2>{pick(lang, `स्तर ${profile.level}: ${level.name.hi}`, `पातळी ${profile.level}: ${level.name.mr}`, `Level ${profile.level}: ${level.name.en}`)}</h2>
            <span>{pick(lang, `${LEVELS.length} में से`, `${LEVELS.length} पैकी`, `of ${LEVELS.length}`)}</span>
          </div>
          <div className="steps" aria-hidden>
            {LEVELS.map((l) => (
              <div
                key={l.id}
                className={l.id < profile.level ? "done" : l.id === profile.level ? "now" : ""}
                style={l.id === profile.level ? ({ "--fill": `${Math.round((rate ?? 0) * 100)}%` } as React.CSSProperties) : undefined}
                title={l.name[lang]}
              >
                <b>{l.id < profile.level ? "✓" : l.id}</b>
              </div>
            ))}
          </div>
          <p className="muted" style={{ fontSize: ".85rem" }}>
            {profile.levelLock
              ? pick(lang, "यह स्तर आपने (या थेरेपिस्ट ने) चुना है।", "ही पातळी तुम्ही (किंवा थेरपिस्टने) निवडली आहे.", "You (or the therapist) chose this level.")
              : pick(lang, "स्तर अपने आप बदलते हैं। सेटिंग में खुद चुन सकते हैं।", "पातळ्या आपोआप बदलतात. सेटिंगमध्ये स्वतः निवडता येते.", "Levels move by themselves. You can choose one in Settings.")}
          </p>
          <p className="level-line">
            {lvl?.top ? (
              <small>{pick(lang, "सबसे ऊँचा स्तर। इसी तरह अभ्यास जारी रखें।", "सर्वात उंच पातळी. असाच सराव सुरू ठेवा.", "Top level. Keep practising like this.")}</small>
            ) : lvl?.rate == null ? (
              <small>{pick(lang, "पहले अभ्यास के बाद यहाँ दिखेगा कि कितने शब्द खुद बोले।", "पहिल्या सरावानंतर इथे दिसेल किती शब्द स्वतः बोलले.", "After the first session this shows how many words were said alone.")}</small>
            ) : (
              <>
                <b>
                  {Math.round(lvl.rate * 100)}% {pick(lang, "खुद बोले।", "स्वतः बोलले.", "said alone.")}
                </b>
                <small>
                  {lvl.enough
                    ? pick(lang, `पिछले 2 अभ्यास में। ${RULES.unlockAt * 100}% पर अगला स्तर खुलता है।`, `मागच्या 2 सरावांत. ${RULES.unlockAt * 100}% ला पुढची पातळी उघडते.`, `Over the last 2 sessions. ${RULES.unlockAt * 100}% unlocks the next level.`)
                    : pick(lang, `${RULES.unlockAt * 100}% पर अगला स्तर खुलता है, दो अभ्यास के बाद तय होगा।`, `${RULES.unlockAt * 100}% ला पुढची पातळी उघडते, दोन सरावांनंतर ठरेल.`, `${RULES.unlockAt * 100}% unlocks the next level, decided after 2 sessions.`)}
                </small>
              </>
            )}
          </p>
        </section>

        {/* Everything else: a quiet list, not more boxes. */}
        <section className="home-sec">
          <div className="rekha">
            <h2>{pick(lang, "और", "आणखी", "More")}</h2>
          </div>
          <nav className="more">
            {last && (
              <Link href={`/practice/summary?id=${last.id}`}>
                <TileIcon name="last" />
                <span>
                  <b>{pick(lang, "पिछला अभ्यास", "मागचा सराव", "Last session")}</b>
                  <small>
                    {last.report.trainedAlone} / {last.report.trainedN} {pick(lang, "खुद बोले", "स्वतः बोलले", "said alone")},{" "}
                    {new Date(last.startedAt).toLocaleDateString(langTag(lang), { day: "numeric", month: "short" })}
                    <span className="dots" aria-hidden>
                      {Array.from({ length: Math.min(last.report.trainedN, 10) }, (_, k) => <i key={k} className={k < last.report.trainedAlone ? "on" : ""} />)}
                    </span>
                  </small>
                </span>
                <span className="go" aria-hidden>›</span>
              </Link>
            )}
            <Link href="/words/edit">
              <TileIcon name="add" />
              <span>
                <b>{t("addWord", lang)}</b>
                <small>{pick(lang, "बोलकर या टाइप करके", "बोलून किंवा टाइप करून", "By speaking or typing")}</small>
              </span>
              <span className="go" aria-hidden>›</span>
            </Link>
            <Link href="/report">
              <TileIcon name="report" />
              <span>
                <b>{pick(lang, "थेरेपिस्ट रिपोर्ट", "थेरपिस्ट अहवाल", "Therapist report")}</b>
                <small>{pick(lang, "प्रिंट या PDF", "प्रिंट किंवा PDF", "Print or PDF")}</small>
              </span>
              <span className="go" aria-hidden>›</span>
            </Link>
            <Link href="/guide">
              <TileIcon name="tips" />
              <span>
                <b>{pick(lang, "साथ अभ्यास के सुझाव", "सोबत सरावाच्या सूचना", "Practice tips")}</b>
              </span>
              <span className="go" aria-hidden>›</span>
            </Link>
            <Link href="/guide#therapist">
              <TileIcon name="find" />
              <span>
                <b>{pick(lang, "थेरेपिस्ट ढूँढें", "थेरपिस्ट शोधा", "Find a therapist")}</b>
              </span>
              <span className="go" aria-hidden>›</span>
            </Link>
          </nav>
        </section>

      </main>
    </>
  );
}

/** Line icons for the list on Home, in a rounded badge. */
function TileIcon({ name }: { name: "report" | "add" | "tips" | "find" | "level" | "last" | "talk" | "ear" }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <span className="ic" aria-hidden>
      <svg viewBox="0 0 24 24" width="22" height="22">
        {name === "report" && (<><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5A.5.5 0 0 1 6.5 20V4a.5.5 0 0 1 .5-.5z" {...p} /><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5" {...p} /></>)}
        {name === "add" && (<><rect x="3.5" y="5" width="13" height="13" rx="2.5" {...p} /><path d="m3.5 15 3.5-3.5 4.5 4.5M19.5 3v6M16.5 6h6" {...p} /></>)}
        {name === "tips" && (<><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z" {...p} /></>)}
        {name === "level" && <path d="M4 19.5h4.5v-4.5H13v-4.5h4.5V6H21M4 19.5h16" {...p} />}
        {name === "last" && (<><circle cx="12" cy="12" r="8.5" {...p} /><path d="M12 7.5V12l3 2" {...p} /></>)}
        {name === "talk" && <path d="M4 5.5h16v10H12l-4.5 4v-4H4zM8.5 10.5h7" {...p} />}
        {name === "ear" && <path d="M7 9.5a5 5 0 0 1 10 0c0 2.5-2 3.2-2.8 4.6-.7 1.2-.2 3.4-2.7 3.4a2.7 2.7 0 0 1-2.7-2.7M10 9.5a2 2 0 0 1 4 0" {...p} />}
        {name === "find" && (<><circle cx="10.5" cy="10.5" r="6" {...p} /><path d="m20 20-5-5M10.5 8v5M8 10.5h5" {...p} /></>)}
      </svg>
    </span>
  );
}
