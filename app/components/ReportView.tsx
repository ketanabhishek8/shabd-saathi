"use client";

import { useState } from "react";
import { OUTCOME_LABEL } from "@/lib/session";
import { LEVELS } from "@/lib/levels";
import { pick, t } from "@/lib/i18n";
import { TherapistLinks } from "./TherapistLinks";
import { explainMiss } from "@/lib/errors";
import { firstTryCloseness } from "@/lib/closeness";
import type { SessionReport } from "@/lib/analysis";
import type { Attempt, Lang, Word } from "@/lib/types";

const pct = (x: number) => `${Math.round(x * 100)}%`;

export const COPY = {
  hi: {
    title: "आज का अभ्यास: विश्लेषण",
    alone: "खुद बोले (बिना मदद)",
    help: "कितनी मदद लगी",
    speed: "जवाब देने का समय (लगभग)",
    errors: "पहली कोशिश में गलती किस तरह की (अनुमान)",
    errNames: { none: "कुछ नहीं बोले", phonemic: "मिलती-जुलती आवाज़", semantic: "उसी तरह का दूसरा शब्द", other: "कुछ और" },
    probes: "जाँच वाले शब्द (जिनका अभ्यास नहीं हुआ)",
    trend: "पिछले 3 अभ्यास से तुलना (हर बार अलग शब्द)",
    trendText: {
      improving: "सुधार दिख रहा है, और यह संयोग से बड़ा है।",
      slipping: "आज कम रहा, और यह संयोग से बड़ा अंतर है। थकान, नींद या दवा पर ध्यान दें।",
      steady: "पहले जैसा ही। इतने शब्दों में छोटा बदलाव संयोग भी हो सकता है।",
      tooEarly: "अभी तुलना के लिए कम से कम 3 पिछले अभ्यास चाहिए।",
    },
    next: "आगे क्या करें",
    level: {
      up: "शाबाश! अगला स्तर खुल गया।",
      stay: "इसी स्तर पर अभ्यास जारी रखें।",
      easeOff: "अगली बार कुछ आसान शब्द भी मिलाए जाएँगे, ताकि हिम्मत बनी रहे।",
      tooFew: "स्तर बदलने का फ़ैसला 2 अभ्यास के बाद होगा।",
    },
    focus: "इन शब्दों का अभ्यास ज़्यादा करें",
    therapist: "लगातार 3 अभ्यास में कोई शब्द खुद नहीं बोला गया। कृपया यह रिपोर्ट स्पीच थेरेपिस्ट को दिखाएँ।",
    carer: "आपने बटन से तय किए",
    words: "शब्द-दर-शब्द",
    home: "होम पर जाएँ",
  },
  mr: {
    title: "आजचा सराव: विश्लेषण",
    alone: "स्वतः बोलले (मदतीशिवाय)",
    help: "किती मदत लागली",
    speed: "उत्तर द्यायला लागलेला वेळ (अंदाजे)",
    errors: "पहिल्या प्रयत्नातली चूक कशी होती (अंदाज)",
    errNames: { none: "काहीच बोलले नाहीत", phonemic: "मिळताजुळता आवाज", semantic: "त्याच प्रकारचा दुसरा शब्द", other: "दुसरं काही" },
    probes: "तपासणीचे शब्द (ज्यांचा सराव झाला नाही)",
    trend: "मागच्या 3 सरावांशी तुलना (प्रत्येक वेळी वेगळे शब्द)",
    trendText: {
      improving: "सुधारणा दिसते आहे, आणि ती योगायोगापेक्षा मोठी आहे.",
      slipping: "आज कमी झालं, आणि हा फरक योगायोगापेक्षा मोठा आहे. थकवा, झोप किंवा औषधांकडे लक्ष द्या.",
      steady: "आधीसारखंच. इतक्या शब्दांत छोटा बदल योगायोगही असू शकतो.",
      tooEarly: "तुलनेसाठी आधी किमान 3 सराव हवेत.",
    },
    next: "पुढे काय करायचं",
    level: {
      up: "शाब्बास! पुढची पातळी उघडली.",
      stay: "याच पातळीवर सराव सुरू ठेवा.",
      easeOff: "पुढच्या वेळी काही सोपे शब्दही मिसळले जातील, म्हणजे हुरूप टिकेल.",
      tooFew: "पातळी बदलण्याचा निर्णय 2 सरावांनंतर होईल.",
    },
    focus: "या शब्दांचा सराव जास्त करा",
    therapist: "सलग 3 सरावांत एकही शब्द स्वतः बोलला गेला नाही. कृपया हा अहवाल स्पीच थेरपिस्टना दाखवा.",
    carer: "तुम्ही बटणाने ठरवले",
    words: "शब्दवार",
    home: "मुख्य पानावर जा",
  },
  en: {
    title: "Today's practice: analysis",
    alone: "Said alone (no help)",
    help: "How much help was needed",
    speed: "Time to answer (approx., median)",
    errors: "Kind of mistake on the first try (estimated)",
    errNames: { none: "Said nothing", phonemic: "Similar sound", semantic: "Related word", other: "Something else" },
    probes: "Check words (not practised)",
    trend: "Compared with the last 3 sessions (different words each time)",
    trendText: {
      improving: "Improving, by more than chance would explain.",
      slipping: "Lower today, by more than chance would explain. Watch for tiredness, sleep or medicines.",
      steady: "About the same. With this many words, a small change could be chance.",
      tooEarly: "At least 3 earlier sessions are needed before comparing.",
    },
    next: "What to do next",
    level: {
      up: "Well done! The next level is unlocked.",
      stay: "Keep practising at this level.",
      easeOff: "Next time some easier words will be mixed in, to keep confidence up.",
      tooFew: "The level will be decided after 2 sessions.",
    },
    focus: "Practise these words more",
    therapist: "No word was said alone in 3 sessions in a row. Please show this report to the speech therapist.",
    carer: "Decided by you with the buttons",
    words: "Word by word",
    home: "Go home",
  },
};

export function ReportView({ report, lang, attempts, words }: { report: SessionReport; lang: Lang; attempts: Attempt[]; words: Map<string, Word> }) {
  const c = COPY[lang];
  const total = Math.max(1, report.trainedN);
  const labels = OUTCOME_LABEL[lang];
  const allWords = [...words.values()];
  /** How close the app heard a missed first try (null when it can't be scored fairly). */
  const closeOf = (a: Attempt) => (a.cueLevel > 0 ? firstTryCloseness(a, words.get(a.wordId), allWords) : null);
  const anyClose = attempts.some((a) => closeOf(a) !== null);
  // Hidden until the carer taps: the patient may still be sitting beside them.
  const [showClose, setShowClose] = useState(false);
  return (
    <div className="stack">
      <section className="card stack">
        <div className="headline-stat">
          <b>{report.trainedAlone}/{report.trainedN}</b>
          <span>{c.alone}</span>
        </div>
        <p className="muted">
          {pick(
            lang,
            `असली स्तर शायद ${pct(report.aloneCI.low)} से ${pct(report.aloneCI.high)} के बीच है (95% भरोसा)। ज़्यादा शब्दों से यह दायरा छोटा होगा।`,
            `खरी पातळी बहुधा ${pct(report.aloneCI.low)} ते ${pct(report.aloneCI.high)} दरम्यान आहे (95% खात्री). जास्त शब्दांनी ही मर्यादा लहान होईल.`,
            `The true rate is likely between ${pct(report.aloneCI.low)} and ${pct(report.aloneCI.high)} (95% confidence). More words will narrow this.`,
          )}
        </p>
        <div className="stats">
          <div className="stat">
            <small>{c.speed}</small>
            <b>{report.medianLatencyMs === null ? "—" : `${(report.medianLatencyMs / 1000).toFixed(1)} s`}</b>
          </div>
          <div className="stat">
            <small>{pick(lang, "औसत मदत (0 सबसे अच्छा)", "सरासरी मदत (0 सर्वोत्तम)", "Average help (0 is best)")}</small>
            <b>{report.meanCue.toFixed(1)} / 4</b>
          </div>
          <div className="stat">
            <small>{t("level", lang)}</small>
            <b>{report.level}</b>
            <small>{LEVELS[report.level - 1].name[lang]}</small>
          </div>
        </div>
      </section>

      <section className="card stack">
        <h2>{c.help}</h2>
        <div className="bars">
          {report.cueCounts.map((n, i) => (
            <div className="bar" key={i}>
              <span>
                {labels[i]}
                {i === 4 && !!report.saidTogether && (
                  <small> ({pick(lang, `${report.saidTogether} साथ में बोले`, `${report.saidTogether} सोबत म्हटले`, `${report.saidTogether} said together`)})</small>
                )}
              </span>
              <span className="track"><span className="fill" style={{ display: "block", width: `${(n / total) * 100}%`, background: i === 0 ? "var(--ok)" : i === 4 ? "var(--miss)" : "var(--ink-2)" }} /></span>
              <b>{n}</b>
            </div>
          ))}
        </div>
      </section>

      <section className="card stack">
        <h2>{c.errors}</h2>
        <div className="bars">
          {(Object.keys(report.errors) as (keyof typeof report.errors)[]).map((k) => (
            <div className="bar" key={k}>
              <span>{c.errNames[k]}</span>
              <span className="track"><span className="fill" style={{ display: "block", width: `${(report.errors[k] / total) * 100}%` }} /></span>
              <b>{report.errors[k]}</b>
            </div>
          ))}
        </div>
        {report.carerDecided > 0 && <p className="muted">{c.carer}: {report.carerDecided}</p>}
      </section>

      {report.probeN > 0 && (
        <section className="card">
          <h2>{c.probes}</h2>
          <p>
            <b>{report.probeAlone}/{report.probeN}</b>{" "}
            {pick(lang, "खुद बोले। अगर अभ्यास वाले शब्द सुधरें और ये नहीं, तो सुधार अभ्यास से है, पर अभी दूसरे शब्दों तक नहीं पहुँचा।", "स्वतः बोलले. सराव केलेले शब्द सुधारले आणि हे नाही, तर सुधारणा सरावामुळे आहे, पण अजून इतर शब्दांपर्यंत पोचलेली नाही.", "said alone. If practised words improve and these don't, the gain comes from practice and hasn't carried over to other words yet.")}
          </p>
        </section>
      )}

      <section className="card stack">
        <h2>{c.trend}</h2>
        <p>{c.trendText[report.trend]}</p>
        <small>
          {pick(
            lang,
            "सबसे सही तुलना हफ़्ते की शब्द-जाँच से होती है, जिसमें हर बार वही शब्द होते हैं (प्रगति पेज देखें)।",
            "सर्वात योग्य तुलना आठवड्याच्या शब्द-तपासणीतून होते, ज्यात प्रत्येक वेळी तेच शब्द असतात (प्रगती पान पाहा).",
            "The fairest comparison is the weekly naming check, which uses the same words every time (see Progress).",
          )}
        </small>
        {report.baselineRate !== null && (
          <p className="muted">
            {pick(lang, "पहले का औसत", "आधीचं सरासरी", "Earlier average")}: {pct(report.baselineRate)} → {pick(lang, "आज", "आज", "today")}: {pct(report.aloneRate)}
          </p>
        )}
      </section>

      <section className="card stack">
        <h2>{c.next}</h2>
        {report.tellTherapist && (
          <div className="alert stack">
            <p>{c.therapist}</p>
            <TherapistLinks lang={lang} />
          </div>
        )}
        <p>{c.level[report.levelDecision]}</p>
        {report.focusWords.length > 0 && (
          <p>
            {c.focus}: <b>{report.focusWords.map((id) => words.get(id)?.text ?? "?").join(", ")}</b>
          </p>
        )}
      </section>

      {attempts.length > 0 && (
        <section className="card">
          <h2>{c.words}</h2>
          <table>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.id}>
                  <td><b>{words.get(a.wordId)?.text ?? "?"}</b>{a.probe && <span className="chip" style={{ marginLeft: 6 }}>check</span>}</td>
                  <td>{labels[a.cueLevel]}</td>
                  <td className="muted">
                    {a.firstHeard && (
                      <span className="heard-cell">
                        <span>“{a.firstHeard}”</span>
                        {a.cueLevel > 0 && a.firstError && a.firstError !== "none" && (
                          <>
                            {(a.firstError === "phonemic" || a.firstError === "semantic") && <span className="chip">{c.errNames[a.firstError]}</span>}
                            {a.firstError !== "semantic" && <small>{explainMiss(a.firstHeard, words.get(a.wordId)?.text ?? "", a.firstError, lang)}</small>}
                          </>
                        )}
                        {showClose && closeOf(a) !== null && (
                          <small className="closeness">
                            {pick(lang, "कितना पास सुना", "किती जवळ ऐकलं", "How close it was heard")}: <b>{closeOf(a)}%</b>
                          </small>
                        )}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {anyClose && (
            <button className="close-toggle" aria-expanded={showClose} onClick={() => setShowClose((x) => !x)}>
              {showClose
                ? pick(lang, "“कितना पास सुना” छिपाएँ", "“किती जवळ ऐकलं” लपवा", "Hide “how close it was heard”")
                : pick(lang, "“कितना पास सुना” देखें", "“किती जवळ ऐकलं” पाहा", "Show “how close it was heard”")}
            </button>
          )}
          {anyClose && showClose && (
            <p className="muted">
              {pick(
                lang,
                "“कितना पास सुना”: पहली कोशिश में ऐप ने जो सुना, वह सही शब्द के कितना करीब था (आवाज़ें, पहली और आख़िरी आवाज़)। यह ऐप की सुनने की क्षमता पर भी निर्भर है, इसलिए इसे अनुमान मानें।",
                "“किती जवळ ऐकलं”: पहिल्या प्रयत्नात ॲपने जे ऐकलं, ते बरोबर शब्दाच्या किती जवळ होतं (आवाज, पहिला आणि शेवटचा आवाज). हे ॲपच्या ऐकण्यावरही अवलंबून आहे, म्हणून अंदाज समजा.",
                "“How close it was heard”: how near the app's hearing of the first try was to the word (shared sounds, first and last sound). It depends on the speech recognizer too, so treat it as an estimate.",
              )}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

