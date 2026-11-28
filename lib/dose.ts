// Practice dose, compared with the RELEASE Collaboration findings (Stroke 2022):
// the biggest language gains went with 20–50 hours of therapy in total,
// 2–4 hours a week, spread over 3–5 days a week. Those totals include therapy
// with a speech therapist, so the app shows its own share, not a verdict.

export const DOSE = {
  daysPerWeek: { low: 3, high: 5 },
  hoursPerWeek: { low: 2, high: 4 },
  totalHours: { low: 20, high: 50 },
};

export interface DoseSession {
  startedAt: number;
  endedAt: number;
}

export interface DoseSummary {
  /** Monday-first flags for the current week: did practice happen that day? */
  weekDays: boolean[];
  daysThisWeek: number;
  minutesThisWeek: number;
  totalHours: number;
}

/** Start (local midnight) of the Monday of the week containing `now`. */
export function weekStart(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const sinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - sinceMonday);
  return d.getTime();
}

export function summariseDose(sessions: DoseSession[], now = Date.now()): DoseSummary {
  const start = weekStart(now);
  const weekDays = [false, false, false, false, false, false, false];
  let weekMs = 0;
  let totalMs = 0;
  for (const s of sessions) {
    const ms = Math.max(0, s.endedAt - s.startedAt);
    totalMs += ms;
    if (s.startedAt >= start) {
      weekMs += ms;
      const day = Math.floor((s.startedAt - start) / 86_400_000);
      if (day >= 0 && day < 7) weekDays[day] = true;
    }
  }
  return {
    weekDays,
    daysThisWeek: weekDays.filter(Boolean).length,
    minutesThisWeek: Math.round(weekMs / 60_000),
    totalHours: Math.round((totalMs / 3_600_000) * 10) / 10,
  };
}

/** "12 min", or "< 1 min" when there was practice but under a minute. */
export function weekMinutesLabel(d: DoseSummary): string {
  return d.daysThisWeek && d.minutesThisWeek < 1 ? "< 1 min" : `${d.minutesThisWeek} min`;
}

/** "3.5 h", or "< 0.1 h" for a very small total. */
export function totalHoursLabel(d: DoseSummary): string {
  return d.totalHours < 0.1 ? "< 0.1 h" : `${d.totalHours} h`;
}
