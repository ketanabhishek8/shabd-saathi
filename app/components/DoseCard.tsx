import { DOSE, totalHoursLabel, weekMinutesLabel, type DoseSummary } from "@/lib/dose";
import { pick } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

const DAY_LETTERS: Record<Lang, string[]> = {
  hi: ["सो", "मं", "बु", "गु", "शु", "श", "र"],
  mr: ["सो", "मं", "बु", "गु", "शु", "श", "र"],
  en: ["M", "T", "W", "T", "F", "S", "S"],
};

/** Practice dose this week and in total, against the RELEASE (2022) ranges. */
export function DoseCard({ dose, lang }: { dose: DoseSummary; lang: Lang }) {
  const max = DOSE.totalHours.high;
  const pct = (h: number) => `${Math.min(100, (h / max) * 100)}%`;
  return (
    <section className="card dose">
      <h2>{pick(lang, "अभ्यास की मात्रा", "सरावाचं प्रमाण", "Practice dose")}</h2>

      <div className="dose-row">
        <div className="top-line">
          <span>{pick(lang, "इस हफ़्ते अभ्यास के दिन", "या आठवड्यातले सरावाचे दिवस", "Practice days this week")}</span>
          <span>{dose.daysThisWeek} / 7</span>
        </div>
        <div className="week-days" aria-hidden>
          {dose.weekDays.map((on, i) => (
            <i key={i} className={on ? "on" : ""}>{DAY_LETTERS[lang][i]}</i>
          ))}
        </div>
        <small>
          {pick(
            lang,
            `लक्ष्य: हफ़्ते में ${DOSE.daysPerWeek.low}–${DOSE.daysPerWeek.high} दिन।`,
            `लक्ष्य: आठवड्यात ${DOSE.daysPerWeek.low}–${DOSE.daysPerWeek.high} दिवस.`,
            `Aim for ${DOSE.daysPerWeek.low}–${DOSE.daysPerWeek.high} days a week.`,
          )}
        </small>
      </div>

      <div className="dose-row">
        <div className="top-line">
          <span>{pick(lang, "इस हफ़्ते ऐप पर", "या आठवड्यात ॲपवर", "In the app this week")}</span>
          <span>{weekMinutesLabel(dose)}</span>
        </div>
        <small>
          {pick(
            lang,
            `थेरेपिस्ट के साथ और घर पर मिलाकर हफ़्ते में ${DOSE.hoursPerWeek.low}–${DOSE.hoursPerWeek.high} घंटे सबसे फ़ायदेमंद पाए गए हैं।`,
            `थेरपिस्टसोबत आणि घरी मिळून आठवड्यात ${DOSE.hoursPerWeek.low}–${DOSE.hoursPerWeek.high} तास सर्वात फायदेशीर आढळले आहेत.`,
            `${DOSE.hoursPerWeek.low}–${DOSE.hoursPerWeek.high} hours a week in total, with a therapist and at home, helped most.`,
          )}
        </small>
      </div>

      <div className="dose-row">
        <div className="top-line">
          <span>{pick(lang, "कुल अभ्यास", "एकूण सराव", "Total practice")}</span>
          <span>{totalHoursLabel(dose)}</span>
        </div>
        <div className="dose-track" aria-hidden>
          <span className="dose-band" style={{ left: pct(DOSE.totalHours.low), right: 0 }} />
          <div className="dose-fill" style={{ width: pct(dose.totalHours) }} />
        </div>
        <small>
          {pick(
            lang,
            `सबसे ज़्यादा सुधार कुल ${DOSE.totalHours.low}–${DOSE.totalHours.high} घंटे की थेरेपी के साथ देखा गया (RELEASE, 2022)।`,
            `सर्वात जास्त सुधारणा एकूण ${DOSE.totalHours.low}–${DOSE.totalHours.high} तासांच्या थेरपीसोबत दिसली (RELEASE, 2022).`,
            `The largest gains came with ${DOSE.totalHours.low}–${DOSE.totalHours.high} hours of therapy in total (RELEASE, 2022).`,
          )}
        </small>
      </div>
    </section>
  );
}
