// Days in a row with practice, counted on the phone's own calendar days.
// A streak stays alive through today: if today has no session yet, it counts from yesterday.

const dayOf = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
const prevDay = (day: number) => {
  const d = new Date(day);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1).getTime();
};

export interface Streak {
  /** Days in a row up to today (or up to yesterday, if today isn't done yet). */
  current: number;
  /** The longest run ever. */
  longest: number;
  /** Today already has a session. */
  today: boolean;
}

export function streaks(times: number[], now = Date.now()): Streak {
  const days = new Set(times.map(dayOf));
  const today = dayOf(now);
  let current = 0;
  for (let d = days.has(today) ? today : prevDay(today); days.has(d); d = prevDay(d)) current++;
  let longest = 0;
  for (const d of days) {
    if (days.has(prevDay(d))) continue; // not the start of a run
    let n = 0;
    for (let x = d; days.has(x); ) {
      n++;
      const next = new Date(x);
      x = new Date(next.getFullYear(), next.getMonth(), next.getDate() + 1).getTime();
    }
    longest = Math.max(longest, n);
  }
  return { current, longest, today: days.has(today) };
}
