"use client";

// One printable page for the speech therapist, in English with the patient's
// own words: the last 7 days pooled, per-word detail, and every session.

import { useEffect, useRef, useState } from "react";
import { useProfile } from "../components/useProfile";
import { Spark } from "../components/Spark";
import { allAttempts, allProbes, allSessions, allWords } from "@/lib/db";
import { minutesLabel } from "@/lib/stats";
import { OUTCOME_LABEL } from "@/lib/session";
import { totalHoursLabel, weekMinutesLabel } from "@/lib/dose";
import { LEVELS } from "@/lib/levels";
import { pick } from "@/lib/i18n";
import type { ErrorType } from "@/lib/types";
import { explainMiss } from "@/lib/errors";
import { REPORT_DAYS as DAYS, buildReport, isInstalledApp, packReport, unpackReport, type ReportData } from "@/lib/reportSnapshot";
import { Skeleton } from "../components/Skeleton";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const MISS_TYPE: Record<ErrorType, string> = { none: "No response", phonemic: "Phonologically close", semantic: "Same-category word", other: "Other" };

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
        Promise.all([allSessions(), allAttempts(), allWords(), allProbes()]).then(async ([s, a, w, p]) => {
          const built = buildReport(stored, s, a, w, p);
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
  const minutes = minutesLabel(sessions.reduce((m, s) => m + (s.endedAt - s.startedAt), 0), sessions.length);
  const total = Math.max(1, pooled.n);

  return (
    <main className="wrap stack" lang="en">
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
      <div className="card stack">
        <h1>Home naming practice: last {DAYS} days</h1>
        <p>
          <b>{profile.patientName}</b> · {profile.lang === "mr" ? "Marathi" : profile.lang === "en" ? "English" : "Hindi"} · current level {profile.level} (
          {LEVELS[profile.level - 1].name.en}) · printed {new Date().toLocaleDateString("en-IN")}
          {profile.carerName && <> · practised with {profile.carerName}</>}
        </p>
        <p className="muted">
          Generated by Shabd Saathi, a carer-supported practice app (photo naming with an increasing cueing hierarchy and
          spaced review). It is not a standardised assessment and does not replace the WAB-R, functional communication,
          mood or quality-of-life measures (ROMA core outcome set); it adds home-practice data between clinic visits.
          Speech recognition on aphasic speech is imperfect; the carer could overrule it, and those decisions are counted
          below.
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
            In-app practice: <b>{dose.daysThisWeek} {dose.daysThisWeek === 1 ? "day" : "days"}</b> this week (Mon–Sun), <b>{weekMinutesLabel(dose)}</b> this week,{" "}
            <b>{totalHoursLabel(dose)}</b> in total.
          </p>
          <p className="muted">
            For reference, the RELEASE Collaboration (Stroke, 2022) associated the largest language gains with 20–50 h of
            therapy in total, 2–4 h a week, over 3–5 days a week, including therapist-led sessions.
          </p>
        </section>
      )}

      {probe && (
        <section className="card stack">
          <h2>Naming checks (fixed word set, no cues, no feedback)</h2>
          {probe.rounds.length === 0 ? (
            <p className="muted">No naming check has been done yet.</p>
          ) : (
            <>
              <table>
                <thead><tr><th>Date</th><th>Phase</th><th>Treated items</th><th>Untreated controls</th></tr></thead>
                <tbody>
                  {probe.rounds.map((r) => (
                    <tr key={r.round}>
                      <td>{new Date(r.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                      <td>{r.baseline ? "baseline" : "post-practice"}</td>
                      <td>{r.trained.correct}/{r.trained.total}</td>
                      <td>{r.control.total ? `${r.control.correct}/${r.control.total}` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                Baseline rounds: {probe.baselineRounds}.
                {probe.changeTrained !== null && <> Change on treated items: <b>{probe.changeTrained > 0 ? "+" : ""}{probe.changeTrained} percentage points</b>.</>}
                {probe.changeControl !== null && <> Untreated controls: <b>{probe.changeControl > 0 ? "+" : ""}{probe.changeControl} points</b>.</>}
                {probe.effectSize !== null && <> Effect size (Beeson &amp; Robey 2006 method, treated items): <b>d = {probe.effectSize}</b>.</>}
              </p>
              <p className="muted">
                {probe.baselineRounds < 2
                  ? "An effect size needs at least two baseline rounds with varying scores; with one baseline, change is shown as raw difference only."
                  : "Effect sizes from repeated probes are affected by autocorrelation (Archer et al. 2019); read them alongside the raw scores."}
              </p>
            </>
          )}
          {kept.total > 0 && (
            <p>
              Maintenance: words said without cues were still said without cues at the next practice a week or more later in{" "}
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
          First-attempt errors (estimated from speech recognition, which tends to turn non-words into real words): no
          response {pooled.errors.none}, phonologically close {pooled.errors.phonemic}, same-category word{" "}
          {pooled.errors.semantic}, other {pooled.errors.other}.
        </p>
      </section>

      {misses.length > 0 && (
        <section className="card stack">
          <h2>What was heard on missed first tries</h2>
          <table>
            <thead><tr><th>Item</th><th>Heard</th><th>Type (estimated)</th></tr></thead>
            <tbody>
              {misses.map((m) => (
                <tr key={m.id}>
                  <td>{m.item}</td>
                  <td>“{m.heard}”</td>
                  <td>
                    {MISS_TYPE[m.type]}
                    {m.type !== "semantic" && (
                      <>
                        <br />
                        <small className="muted">{explainMiss(m.heard, m.item, m.type, "en")}</small>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">
            From speech recognition, which turns non-words into real words: a neologism may appear as a similar real
            word. The last {DAYS} days, newest first, up to 10.
          </p>
        </section>
      )}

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
          <thead><tr><th>Date</th><th>Level</th><th>Unaided</th><th>Median latency (approx.)</th><th>Trend vs last 3 (mixed words)</th><th>Mood (carer)</th></tr></thead>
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
