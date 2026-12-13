import { pick } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

/** The seven days of this week, Monday first: a tick for practised days, the date for the others. */
export function WeekRow({ weekDays, todayIdx, monday, letters, lang, days, pop }: { weekDays: boolean[]; todayIdx: number; monday: number; letters: string[]; lang: Lang; days: number; pop?: boolean }) {
  return (
    <ol className="week" aria-label={pick(lang, `इस हफ़्ते ${days} दिन अभ्यास`, `या आठवड्यात ${days} दिवस सराव`, `${days} days practised this week`)}>
      {weekDays.map((on, i) => (
        <li
          key={i}
          className={[on ? "done" : "", i === todayIdx ? "is-today" : "", i > todayIdx ? "future" : "", pop && on && i === todayIdx ? "pop" : ""].join(" ").trim()}
          style={{ "--i": i } as React.CSSProperties}
          aria-hidden
        >
          <em>{on ? "✓" : new Date(monday + i * 86_400_000 + 3_600_000 * 12).getDate()}</em>
          <span>{letters[i]}</span>
        </li>
      ))}
    </ol>
  );
}
