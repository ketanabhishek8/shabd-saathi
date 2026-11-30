"use client";

// A short guide for the family member, shown before the first session and
// always available from the home screen.

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProfile } from "../components/useProfile";
import { TherapistLinks } from "../components/TherapistLinks";
import { getMeta, setMeta } from "@/lib/db";
import { DEFAULT_WAIT, GUIDE_TIPS, WAIT_OPTIONS } from "@/lib/guide";
import { pick, t } from "@/lib/i18n";
import { Skeleton } from "../components/Skeleton";

export default function Guide() {
  const { profile } = useProfile();
  const [wait, setWait] = useState<number>(DEFAULT_WAIT);

  useEffect(() => {
    setMeta("guideSeen", true);
    getMeta<number>("waitSeconds").then((w) => w && setWait(w));
  }, []);

  if (!profile) return <Skeleton kind="doc" />;
  const lang = profile.lang;

  async function chooseWait(seconds: number) {
    setWait(seconds);
    await setMeta("waitSeconds", seconds);
  }

  return (
    <main className="wrap stack" style={{ paddingTop: 10 }}>
      <h1>{pick(lang, "साथ अभ्यास कैसे करें", "सोबत सराव कसा करायचा", "How to practise together")}</h1>
      <p className="muted">
        {pick(
          lang,
          "ये सुझाव भाषा-थेरेपी के शोध पर आधारित हैं। पहले अभ्यास से पहले एक बार पढ़ लीजिए।",
          "या सूचना भाषा-उपचाराच्या संशोधनावर आधारित आहेत. पहिल्या सरावाआधी एकदा वाचा.",
          "These tips come from aphasia therapy research. Please read them once before the first session.",
        )}
      </p>

      <ol className="tips">
        {GUIDE_TIPS.map((tip, i) => (
          <li key={i} className="card">
            <span className="num">{i + 1}</span>
            <span>
              <b>{tip.title[lang]}</b>
              <span className="muted">{tip.body[lang]}</span>
            </span>
          </li>
        ))}
      </ol>

      <section className="card stack">
        <h2>{pick(lang, "जवाब के लिए कितना इंतज़ार", "उत्तरासाठी किती थांबायचं", "How long to wait for an answer")}</h2>
        <p className="muted">
          {pick(
            lang,
            "मदद देने से पहले ऐप इतने सेकंड सुनता है। धीरे बोलने वालों के लिए ज़्यादा समय चुनिए।",
            "मदत देण्यापूर्वी ॲप इतके सेकंद ऐकतं. हळू बोलणाऱ्यांसाठी जास्त वेळ निवडा.",
            "The app listens this long before offering help. Choose more time for people who speak slowly.",
          )}
        </p>
        <div className="lang-options">
          {WAIT_OPTIONS.map((s) => (
            <button key={s} type="button" className="lang-option" aria-pressed={wait === s} onClick={() => chooseWait(s)}>
              <span className="glyph">{s}</span>
              <span>{pick(lang, "सेकंड", "सेकंद", "seconds")}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card stack" id="therapist">
        <h2>{pick(lang, "स्पीच थेरेपिस्ट ढूँढें", "स्पीच थेरपिस्ट शोधा", "Find a speech therapist")}</h2>
        <p className="muted">
          {pick(
            lang,
            "स्ट्रोक के बाद जल्दी और नियमित स्पीच थेरेपी सबसे ज़्यादा मदद करती है।",
            "स्ट्रोकनंतर लवकर आणि नियमित स्पीच थेरपी सर्वात जास्त मदत करते.",
            "Early and regular speech therapy helps most after a stroke.",
          )}
        </p>
        <TherapistLinks lang={lang} />
      </section>

      <Link className="btn primary big" href="/practice">{t("start", lang)}</Link>
    </main>
  );
}
