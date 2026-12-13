// Levels go from easy to hard along the word properties known to affect naming:
// personal and very common words first, then everyday objects, then rarer or
// longer words, then actions (verbs are harder than nouns), then naming from a
// category with no picture. The numbers here are our settings, not a published
// norm; a speech therapist can change them in this one file.

export interface LevelInfo {
  id: number;
  name: { hi: string; mr: string; en: string };
  about: { hi: string; mr: string; en: string };
}

export const LEVELS: LevelInfo[] = [
  {
    id: 1,
    name: { hi: "अपने शब्द", mr: "आपले शब्द", en: "Own words" },
    about: { hi: "घर के लोग और रोज़ की छोटी चीज़ें", mr: "घरची माणसं आणि रोजच्या छोट्या वस्तू", en: "Family and very common short words" },
  },
  {
    id: 2,
    name: { hi: "रोज़ की चीज़ें", mr: "रोजच्या वस्तू", en: "Everyday objects" },
    about: { hi: "घर की आम चीज़ें", mr: "घरातल्या नेहमीच्या वस्तू", en: "Common things around the house" },
  },
  {
    id: 3,
    name: { hi: "कम बोले जाने वाले", mr: "कमी वापरले जाणारे", en: "Less common words" },
    about: { hi: "लंबे या कम बोले जाने वाले शब्द", mr: "लांब किंवा कमी वापरले जाणारे शब्द", en: "Longer or rarer words" },
  },
  {
    id: 4,
    name: { hi: "काम", mr: "क्रिया", en: "Actions" },
    about: { hi: "तस्वीर में क्या हो रहा है", mr: "चित्रात काय चाललंय", en: "What is happening in the picture (verbs)" },
  },
  {
    id: 5,
    name: { hi: "श्रेणी", mr: "गट", en: "Categories" },
    about: { hi: "बिना तस्वीर के नाम बताना", mr: "चित्राशिवाय नावं सांगणं", en: "Naming from a category, no picture" },
  },
];

export const MAX_LEVEL = LEVELS.length;

export const RULES = {
  /** Share of the level's words said alone, over the window, to unlock the next level. */
  unlockAt: 0.8,
  /** At or below this share, the next session mixes in easier words. */
  easeOffAt: 0.4,
  /** How many recent sessions the level decision looks at. */
  windowSessions: 2,
  /** Fewer attempts than this in the window: too little to decide. */
  minAttempts: 6,
  /** Words per session, and how many new words may join each time. */
  sessionSize: 12,
  newPerSession: 3,
  /** Every Nth session includes untrained check words. */
  probeEvery: 4,
  probesPerSession: 2,
};

export type LevelDecision = "up" | "stay" | "easeOff" | "tooFew";

/** Decides the level move from the recent sessions' attempts at the current level. */
export function decideLevel(
  recent: { level: number; trainedN: number; trainedAlone: number }[],
  currentLevel: number,
): LevelDecision {
  const window = recent.filter((s) => s.level === currentLevel).slice(-RULES.windowSessions);
  if (window.length < RULES.windowSessions) return "tooFew";
  const n = window.reduce((sum, s) => sum + s.trainedN, 0);
  const alone = window.reduce((sum, s) => sum + s.trainedAlone, 0);
  if (n < RULES.minAttempts) return "tooFew";
  const rate = alone / n;
  if (rate >= RULES.unlockAt && currentLevel < MAX_LEVEL) return "up";
  if (rate <= RULES.easeOffAt) return "easeOff";
  return "stay";
}

export interface LevelProgress {
  /** Share said alone over the sessions counted so far at this level (0–1), or null with none yet. */
  rate: number | null;
  /** Sessions at this level counted (up to the window). */
  sessions: number;
  /** True when the next decision has enough to go on (same test as decideLevel). */
  enough: boolean;
  /** True at the top level: there's nothing more to unlock. */
  top: boolean;
}

/** How close the current level is to unlocking the next, using the same window as decideLevel. */
export function levelProgress(
  recent: { level: number; trainedN: number; trainedAlone: number }[],
  currentLevel: number,
): LevelProgress {
  const window = recent.filter((s) => s.level === currentLevel).slice(-RULES.windowSessions);
  const n = window.reduce((sum, s) => sum + s.trainedN, 0);
  const alone = window.reduce((sum, s) => sum + s.trainedAlone, 0);
  return {
    rate: n ? alone / n : null,
    sessions: window.length,
    enough: window.length >= RULES.windowSessions && n >= RULES.minAttempts,
    top: currentLevel >= MAX_LEVEL,
  };
}
