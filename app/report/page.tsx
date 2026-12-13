"use client";

// One printable page for the speech therapist, in English with the patient's
// own words: the last 7 days pooled, per-word detail, and every session.

import { useEffect, useRef, useState } from "react";
import { useProfile } from "../components/useProfile";
import { Spark } from "../components/Spark";
import { allAttempts, allProbes, allSessions, allWords, getMeta } from "@/lib/db";
import type { ListenEntry } from "@/lib/listen";
import { minutesLabel } from "@/lib/stats";
import { OUTCOME_LABEL } from "@/lib/session";
import { totalHoursLabel, weekMinutesLabel } from "@/lib/dose";
import { LEVELS } from "@/lib/levels";
import { pick } from "@/lib/i18n";
import type { ErrorType } from "@/lib/types";
import { explainMiss } from "@/lib/errors";
import { REPORT_DAYS as DAYS, buildReport, isInstalledApp, packReport, unpackReport, type ReportData } from "@/lib/reportSnapshot";
import { Skeleton } from "../components/Skeleton";
import { Logo } from "../components/Logo";
import { CLOSER_WEEKS } from "@/lib/closeness";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const MISS_TYPE: Record<ErrorType, string> = { none: "No response", phonemic: "Close sound", semantic: "Related word", other: "Other" };

export default function Report() {
  const { profile: stored, ready } = useProfile();
  const [data, setData] = useState<ReportData | null>(null);
  /** Opened in Safari from the installed app, carrying the report in the link. */
  const [carried, setCarried] = useState(false);
  const [printHelp, setPrintHelp] = useState(false);
  /** In the home-screen app: a ready-made Safari link carrying the report (made before the tap,
   *  because iPhones block a window that isn't opened straight from a tap). */
  const [safariLink, setSafariLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const carriedRef = useRef(false);
  useEffect(() => {
    let live = true;
    unpackReport(location.hash).then((snap) => {
      // A report carried in from the installed app is never replaced by this browser's own data.
      if (!live || carriedRef.current) return;
      if (snap) {
        // Take the report out of the address bar (and history) once it's read.
        history.replaceState(null, "", location.pathname);
        carriedRef.current = true;
        setCarried(true);
        setData(snap);
        // If this still opened inside the home-screen app, printing can't work: say what to do.
        if (isInstalledApp()) setPrintHelp(true);
        else setTimeout(() => printNow(true), 500);
      } else if (ready && stored) {
        Promise.all([allSessions(), allAttempts(), allWords(), allProbes(), getMeta<ListenEntry[]>("listenLog")]).then(async ([s, a, w, p, ls]) => {
          const built = buildReport(stored, s, a, w, p, Date.now(), { listen: ls ?? [] });
          if (!live) return;
          setData(built);
          if (isInstalledApp()) {
            const link = `${location.origin}/report${await packReport(built)}`;
            if (live) setSafariLink(link);
          }
        });
      }
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, stored]);

  // The PDF's file name comes from the page title: make it plain and useful ("Shabd Saathi report - Ramesh - 2026-12-15").
  useEffect(() => {
    if (!data) return;
    const before = document.title;
    const d = new Date();
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const name = `Shabd Saathi report - ${data.profile.patientName} - ${day}`;
    const set = () => (document.title = name);
    const reset = () => (document.title = before);
    window.addEventListener("beforeprint", set);
    window.addEventListener("afterprint", reset);
    return () => {
      window.removeEventListener("beforeprint", set);
      window.removeEventListener("afterprint", reset);
      reset();
    };
  }, [data]);

  /** Opens the print sheet; if none appears (some in-app browsers), says what to do instead. */
  function printNow(auto = false) {
    let opened = false;
    const mark = () => (opened = true);
    window.addEventListener("beforeprint", mark, { once: true });
    try {
      window.print();
    } catch {
      // handled below
    }
    setTimeout(() => {
      window.removeEventListener("beforeprint", mark);
      if (!opened && !auto) setPrintHelp(true);
    }, 1200);
  }

  async function copyLink() {
    if (!safariLink) return;
    try {
      await navigator.clipboard.writeText(safariLink);
      setCopied(true);
    } catch {
      setPrintHelp(true);
    }
  }

  if (!data) return <Skeleton kind="doc" />;
  const { profile, sessions, pooled, stats, misses, dose, probe, kept } = data;
  // Older carried links may not have these.
  const closer = data.closer ?? [];
  const fn = data.functional;
  const checkCloseness = data.checkCloseness ?? {};
  const minutes = minutesLabel(sessions.reduce((m, s) => m + (s.endedAt - s.startedAt), 0), sessions.length);
  const total = Math.max(1, pooled.n);

  return (
    <main className="wrap stack report" lang="en">
      <div className="report-actions no-print">
        <p lang={profile.lang === "en" ? "en" : profile.lang === "mr" ? "mr" : "hi"}>
          {pick(
            profile.lang,
            "यह रिपोर्ट थेरेपिस्ट के लिए अंग्रेज़ी में है। प्रिंट करें या PDF सहेजकर उन्हें भेजें।",
            "हा अहवाल थेरपिस्टसाठी इंग्रजीत आहे. प्रिंट करा किंवा PDF जतन करून त्यांना पाठवा.",
            "This report is written for the therapist. Print it or save it as a PDF to send.",
          )}
        </p>
        {safariLink ? (
          // Home-screen app on iPhone: it can't print, so the report opens in Safari, which can.
          <>
            <a className="btn primary" href={safariLink} target="_blank" rel="noopener">
              {pick(profile.lang, "Safari में खोलकर प्रिंट / PDF", "Safari मध्ये उघडून प्रिंट / PDF", "Open in Safari to print / save PDF")}
            </a>
            <button onClick={copyLink}>
              {copied
                ? pick(profile.lang, "लिंक कॉपी हुआ: Safari में पेस्ट करें", "लिंक कॉपी झाली: Safari मध्ये पेस्ट करा", "Link copied: paste it into Safari")
                : pick(profile.lang, "या लिंक कॉपी करें", "किंवा लिंक कॉपी करा", "Or copy the link")}
            </button>
          </>
        ) : (
          <button className="primary" onClick={() => printNow()}>
            {pick(profile.lang, "प्रिंट / PDF सहेजें", "प्रिंट / PDF जतन करा", "Print / save as PDF")}
          </button>
        )}
        {printHelp && (
          <p role="status" lang={profile.lang === "en" ? "en" : profile.lang === "mr" ? "mr" : "hi"}>
            {pick(
              profile.lang,
              "यहाँ प्रिंट नहीं खुला। ब्राउज़र के शेयर बटन में 'प्रिंट' चुनें, या यह पेज Safari/Chrome में खोलें।",
              "इथे प्रिंट उघडले नाही. ब्राउझरच्या शेअर बटणात 'प्रिंट' निवडा, किंवा हे पान Safari/Chrome मध्ये उघडा.",
              "The print sheet didn't open here. Use the browser's Share button and choose Print, or open this page in Safari or Chrome.",
            )}
          </p>
        )}
      </div>
      {/* Letterhead, on paper only: who made the report, for whom, and when. */}
      <header className="print-head print-only">
        <span className="ph-brand">
          <Logo size={40} />
          <span>
            <b>Shabd Saathi</b>
            <small>Home word-finding practice after stroke</small>
          </span>
        </span>
        <span className="ph-meta">
          <b>Report for the speech therapist</b>
          <small>
            {profile.patientName} · {new Date(Date.now() - (DAYS - 1) * 86_400_000).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} to{" "}
            {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </small>
        </span>
      </header>
      <div className="card stack report-intro">
        <h1>Home naming practice: last {DAYS} days</h1>
        <p>
          <b>{profile.patientName}</b> · {profile.lang === "mr" ? "Marathi" : profile.lang === "en" ? "English" : "Hindi"} · level {profile.level} (
          {LEVELS[profile.level - 1].name.en}, {stored?.levelLock ? "chosen by the carer or therapist" : "set automatically"}). Level order is this app's own structure, not a validated hierarchy
          {profile.carerName && <> · practised with {profile.carerName}</>}
        </p>
        <p className="muted about">
          Photo naming at home with step-by-step cues, between clinic visits. Not a standardised assessment (does not
          replace WAB-R or ROMA outcome measures). Scores come from speech recognition, which the carer could overrule.
        </p>
      </div>

      <section className="stats">
        <div className="card stat"><span className="muted">Sessions</span><b>{sessions.length}</b><small>{minutes} in total</small></div>
        <div className="card stat">
          <span className="muted">Named without cues</span>
          <b>{pooled.alone}/{pooled.n}</b>
          <small>{pct(pooled.rate)} (95% CI {pct(pooled.ci.low)}–{pct(pooled.ci.high)})</small>
        </div>
        <div className="card stat">
          <span className="muted">Untrained check words</span>
          <b>{pooled.probeN ? `${pooled.probeAlone}/${pooled.probeN}` : "—"}</b>
          <small>generalisation probe</small>
        </div>
      </section>

      {dose && (
        <section className="card stack">
          <h2>Practice dose</h2>
          <p>
            <b>{dose.daysThisWeek} {dose.daysThisWeek === 1 ? "day" : "days"}</b> and <b>{weekMinutesLabel(dose)}</b> this week (Mon–Sun),{" "}
            <b>{totalHoursLabel(dose)}</b> in total.{" "}
            <small className="muted">Reference: largest gains with 20–50 h in total, 3–5 days a week (RELEASE, Stroke 2022).</small>
          </p>
        </section>
      )}

      {fn && (
        <section className="card stack">
          <h2>Listening (understanding of spoken words)</h2>
          {fn.listen.tried > 0 && (
            <p>
              <b>Listening, picture pointing</b> (hear a word, touch one of three pictures): {fn.listen.correct}/{fn.listen.tried} right on the first
              touch ({pct(fn.listen.share)}; guessing alone gives about 33%){fn.listen.related > 0 && <>; {fn.listen.related} first touches were a related picture</>}.
            </p>
          )}
          {fn.reading.map((l, i) => <p key={i} className="muted">{l}</p>)}
          <p className="muted about">
            A simple practice record, not a standardised comprehension measure (WAB-R). Counts are small; read them as a
            trend over weeks, not as a score.
          </p>
        </section>
      )}

      {probe && (
        <section className="card stack">
          <h2>Naming checks (no cues, no feedback)</h2>
          {probe.rounds.length === 0 ? (
            <p className="muted">No naming check has been done yet.</p>
          ) : (
            <>
              <table>
                <thead><tr><th>Date</th><th>Phase</th><th>Treated items</th><th>Untreated controls</th><th>Closeness (treated, avg.)</th></tr></thead>
                <tbody>
                  {probe.rounds.map((r) => (
                    <tr key={r.round}>
                      <td>{new Date(r.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                      <td>{r.baseline ? "baseline" : "post-practice"}</td>
                      <td>{r.trained.correct}/{r.trained.total}</td>
                      <td>{r.control.total ? `${r.control.correct}/${r.control.total}` : "—"}</td>
                      <td>{checkCloseness[r.round] == null ? "—" : `${checkCloseness[r.round]}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="muted">
                {probe.changeTrained !== null && <> Change on treated items: <b>{probe.changeTrained > 0 ? "+" : ""}{probe.changeTrained} percentage points</b>.</>}
                {probe.changeControl !== null && <> Untreated controls: <b>{probe.changeControl > 0 ? "+" : ""}{probe.changeControl} points</b>.</>}
                {probe.effectSize !== null && <> Effect size (Beeson &amp; Robey 2006, treated items): <b>d = {probe.effectSize}</b>.</>}{" "}
                {probe.baselineRounds < 2
                  ? `Baseline rounds: ${probe.baselineRounds}; an effect size needs at least two.`
                  : "Read effect sizes alongside raw scores (Archer et al. 2019)."}
              </p>
            </>
          )}
          {kept.total > 0 && (
            <p>
              Maintenance: said without cues again a week or more later in{" "}
              <b>{kept.kept}/{kept.total}</b> cases.
            </p>
          )}
        </section>
      )}

      <section className="card stack">
        <h2>Cue level needed (trained items)</h2>
        <div className="bars">
          {pooled.cueCounts.map((n, i) => (
            <div className="bar" key={i}>
              <span>
                {i} · {OUTCOME_LABEL.en[i]}
                {i === 4 && pooled.saidTogether > 0 && <small> (then said together with the app: {pooled.saidTogether})</small>}
              </span>
              <span className="track"><span className="fill" style={{ display: "block", width: `${(n / total) * 100}%` }} /></span>
              <b>{n}</b>
            </div>
          ))}
        </div>
        <p className="muted">
          First-try errors (estimated): no response {pooled.errors.none}, close sound {pooled.errors.phonemic}, related
          word {pooled.errors.semantic}, other {pooled.errors.other}.
        </p>
      </section>

      {misses.length > 0 && (
        <section className="card stack">
          <h2>What was heard on missed first tries</h2>
          <table>
            <thead><tr><th>Item</th><th>Heard</th><th>Type (estimated)</th><th className="num">Closeness</th></tr></thead>
            <tbody>
              {misses.map((m) => (
                <tr key={m.id}>
                  <td>{m.item}</td>
                  <td>“{m.heard}”</td>
                  <td>
                    {MISS_TYPE[m.type]}
                    {m.type === "phonemic" && <small className="muted">: {explainMiss(m.heard, m.item, m.type, "en").toLowerCase()}</small>}
                  </td>
                  <td className="num">{m.closeness == null ? "—" : `${m.closeness}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">
            Last {DAYS} days, newest first. Recognition may write a non-word as a similar real word.
          </p>
        </section>
      )}

      {closer.length > 0 && (() => {
        const label = (i: number) => (i === CLOSER_WEEKS - 1 ? "This week" : i === CLOSER_WEEKS - 2 ? "Last week" : `${CLOSER_WEEKS - 1 - i} weeks ago`);
        const cols = Array.from({ length: CLOSER_WEEKS }, (_, i) => i).filter((i) => closer.some((r) => r.weeks[i]?.close != null));
        return (
        <section className="card stack">
          <h2>Getting closer (first tries, last {CLOSER_WEEKS} weeks)</h2>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                {cols.map((i) => (
                  <th key={i}>{label(i)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {closer.map((r) => (
                <tr key={r.item}>
                  <td><b>{r.item}</b> <small className="muted">({r.tries} tries)</small></td>
                  {cols.map((i) => {
                    const wk = r.weeks[i];
                    return (
                      <td key={i}>
                        {wk.close === null ? "—" : <><b>{wk.close}%</b> <small className="muted">· cue {wk.cue!.toFixed(1)}</small></>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">
            Closeness: how near the first try was to the target (0–100%, from shared sounds). Cue: mean support needed
            (0 = said alone, 4 = not said). Rising closeness shows progress a right/wrong score hides. Based on what
            speech recognition wrote, not on articulation.
          </p>
        </section>
        );
      })()}

      <section className="card">
        <h2>Per item (hardest first)</h2>
        <table>
          <thead><tr><th>Item</th><th>Level</th><th>Unaided</th><th>Mean cue</th><th>Recent</th></tr></thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.word.id}>
                <td><b>{s.word.text}</b>{s.word.personal && <small> · personal</small>}</td>
                <td>{s.word.level}</td>
                <td>{s.alone}/{s.tries}</td>
                <td>{s.meanCue.toFixed(1)}</td>
                <td><Spark values={s.recent} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>Sessions</h2>
        <table>
          <thead><tr><th>Date</th><th>Level</th><th>Unaided</th><th>Latency (median)</th><th>Trend vs last 3</th><th>Mood</th></tr></thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.id}>
                <td>{new Date(s.startedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                <td>{s.level}</td>
                <td>{s.report.trainedAlone}/{s.report.trainedN}</td>
                <td>{s.report.medianLatencyMs === null ? "—" : `${(s.report.medianLatencyMs / 1000).toFixed(1)} s`}</td>
                <td>{s.report.trend === "tooEarly" ? "too early" : s.report.trend}</td>
                <td>{s.mood === 3 ? "good" : s.mood === 2 ? "okay" : s.mood === 1 ? "low / tired" : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="row no-print">
        {!safariLink && <button className="primary" onClick={() => printNow()}>Print / save as PDF</button>}
      </div>
    </main>
  );
}
