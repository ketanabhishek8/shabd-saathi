import Link from "next/link";
import type { ProbeSummary } from "@/lib/probes";
import { pick } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

const frac = (x: { correct: number; total: number }) => `${x.correct}/${x.total}`;

/** Progress on the same words over time: baseline vs later weekly checks. */
export function ProbeCard({ summary, maintained, lang }: { summary: ProbeSummary; maintained: { kept: number; total: number }; lang: Lang }) {
  const { rounds, latest } = summary;
  const base = rounds.filter((r) => r.baseline);
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  return (
    <section className="card stack">
      <h2>{pick(lang, "वही शब्द, समय के साथ", "तेच शब्द, कालांतराने", "Same words over time")}</h2>
      {!rounds.length ? (
        <>
          <p className="muted">
            {pick(
              lang,
              "अभी कोई शब्द-जाँच नहीं हुई। जाँच से पता चलता है कि अभ्यास से असल में कितना बदला।",
              "अजून शब्द-तपासणी झालेली नाही. तपासणीतून कळतं की सरावाने खरोखर किती बदललं.",
              "No naming check yet. Checks show what practice has really changed.",
            )}
          </p>
          <Link className="btn" href="/check">{pick(lang, "जाँच शुरू करें", "तपासणी सुरू करा", "Start the check")}</Link>
        </>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th>{pick(lang, "जाँच", "तपासणी", "Check")}</th>
                <th>{pick(lang, "अभ्यास वाले", "सरावाचे", "Practised")}</th>
                <th>{pick(lang, "बिना अभ्यास", "सरावाशिवाय", "Not practised")}</th>
              </tr>
            </thead>
            <tbody>
              {rounds.map((r) => (
                <tr key={r.round}>
                  <td>
                    {new Date(r.at).toLocaleDateString(lang === "en" ? "en-IN" : lang === "mr" ? "mr-IN" : "hi-IN", { day: "numeric", month: "short" })}
                    {r.baseline && <span className="chip" style={{ marginLeft: 6 }}>{pick(lang, "शुरुआत", "सुरुवात", "baseline")}</span>}
                  </td>
                  <td>{frac(r.trained)}</td>
                  <td>{r.control.total ? frac(r.control) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {latest && summary.changeTrained !== null ? (
            <p>
              {pick(lang, "शुरुआत से बदलाव: ", "सुरुवातीपासून बदल: ", "Change since baseline: ")}
              <b>{sign(summary.changeTrained)}%</b> {pick(lang, "अभ्यास वाले शब्दों पर", "सरावाच्या शब्दांवर", "on practised words")}
              {summary.changeControl !== null && (
                <>
                  {", "}
                  <b>{sign(summary.changeControl)}%</b> {pick(lang, "बिना अभ्यास वाले शब्दों पर", "सरावाशिवायच्या शब्दांवर", "on words not practised")}
                </>
              )}
              .
            </p>
          ) : (
            <p className="muted">
              {pick(
                lang,
                "अभ्यास के एक हफ़्ते बाद अगली जाँच से बदलाव दिखेगा।",
                "सरावानंतर एका आठवड्याने पुढच्या तपासणीत बदल दिसेल.",
                "The next check, a week into practice, will show the change.",
              )}
            </p>
          )}
          <small>
            {pick(
              lang,
              "अगर अभ्यास वाले शब्द सुधरें और बाकी नहीं, तो सुधार अभ्यास से है। दोनों सुधरें तो इसमें स्वाभाविक रिकवरी भी हो सकती है।",
              "सरावाचे शब्द सुधारले आणि बाकीचे नाही, तर सुधारणा सरावामुळे आहे. दोन्ही सुधारले तर त्यात नैसर्गिक रिकव्हरीही असू शकते.",
              "If practised words improve and the others don't, the gain comes from practice. If both improve, natural recovery may be part of it.",
            )}
            {base.length < 2 &&
              " " +
                pick(
                  lang,
                  "पहले हफ़्ते में 2 बार जाँच करने से तुलना और पक्की होती है।",
                  "पहिल्या आठवड्यात 2 वेळा तपासणी केल्यास तुलना जास्त पक्की होते.",
                  "Doing the check twice before practice starts makes the comparison more reliable.",
                )}
          </small>
        </>
      )}
      {maintained.total > 0 && (
        <p>
          {pick(lang, "एक हफ़्ते बाद भी याद: ", "एका आठवड्यानंतरही लक्षात: ", "Still said alone a week later: ")}
          <b>{maintained.kept}/{maintained.total}</b>
        </p>
      )}
    </section>
  );
}
