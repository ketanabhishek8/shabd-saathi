// Loads everything needed to plan today's practice from this device.

import { allCards, allSessions, allWords, getMeta } from "./db";
import { dayNumber, planSession, type PlannedItem } from "./schedule";
import type { Profile } from "./types";

export async function planToday(profile: Profile, now = Date.now()): Promise<PlannedItem[]> {
  const [words, cards, sessions, usedProbes] = await Promise.all([
    allWords(),
    allCards(),
    allSessions(),
    getMeta<string[]>("usedProbes"),
  ]);
  const last = sessions[sessions.length - 1];
  return planSession({
    words,
    cards,
    today: dayNumber(now),
    level: profile.level,
    sessionsDone: sessions.length,
    easeOff: last?.report.levelDecision === "easeOff",
    usedProbes: new Set(usedProbes ?? []),
  });
}
