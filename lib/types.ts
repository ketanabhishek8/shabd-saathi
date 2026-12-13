export type Lang = "hi" | "mr" | "en";

export type WordKind = "noun" | "verb" | "category";

export interface Profile {
  id: "me";
  patientName: string;
  carerName: string;
  lang: Lang;
  /** Other languages the patient also speaks: their names for built-in words count as right too. */
  alsoAccept?: Lang[];
  /** When the carer accepted the data notice at setup (DPDP Act 2023). */
  consentAt?: number;
  /** The highest level unlocked so far (1–5). */
  level: number;
  /** True when the carer or therapist chose the level: the app then never moves it by itself. */
  levelLock?: boolean;
  /** Testing mode (ticked at setup): shows the demo day buttons. */
  testing?: boolean;
  createdAt: number;
}

export interface Word {
  id: string;
  text: string;
  variants: string[];
  /** Sentence with "___" where the word goes: "सुबह मैं ___ पीता हूँ". */
  sentence: string;
  level: number;
  kind: WordKind;
  /** Grouping used to spot "related word" mistakes: drink, fruit, family… */
  category: string;
  /** Personal words come from the family's own photos. */
  personal: boolean;
  /** Key in the media store, or a path under /starter for built-in pictures. */
  photo?: string;
  /** Key in the media store for the carer's recording of the word. */
  audio?: string;
  /** For level-5 category prompts: how many answers are wanted. */
  answersWanted?: number;
  createdAt: number;
}

/** Spaced-practice state for a word the patient has started practising. */
export interface Card {
  wordId: string;
  /** Leitner box 0–4. */
  box: number;
  /** Day number (days since epoch, local time) when it's next due. */
  due: number;
  lastSeen: number;
}

export type ErrorType = "none" | "phonemic" | "semantic" | "other";

export interface Attempt {
  id: string;
  sessionId: string;
  wordId: string;
  level: number;
  category: string;
  /** Untrained check word: measures carry-over, never scheduled. */
  probe: boolean;
  /** 0 = said alone, 1 = after sentence cue, 2 = after first sound, 3 = after hearing it, 4 = not said. */
  cueLevel: number;
  /** ms from the photo appearing to the correct word (speech only). */
  latencyMs?: number;
  /** What the recognizer heard on the very first try. */
  firstHeard?: string;
  /** Kind of mistake on the first try, if it wasn't correct. */
  firstError?: ErrorType;
  /** Who decided the final outcome. */
  source: "speech" | "carer";
  /** Not said after every cue, then said together with the app ("say it with me")? */
  saidTogether?: boolean;
  at: number;
}

export interface SessionRecord {
  id: string;
  startedAt: number;
  endedAt: number;
  level: number;
  mode: "carer" | "solo";
  report: import("./analysis").SessionReport;
  /** How the patient seemed after practice, chosen by the carer: 1 low, 2 okay, 3 good. */
  mood?: 1 | 2 | 3;
}

/**
 * One word in a naming check: named with no cues and no feedback, so results
 * can be compared on the same words over time (baseline, then weekly).
 */
export interface ProbeResult {
  id: string;
  /** Which check this was: 0, 1, 2… in order. */
  round: number;
  wordId: string;
  /** Practised words vs untrained control words, which are never practised. */
  control: boolean;
  correct: boolean;
  /** What the recognizer heard, if anything. */
  heard?: string;
  source: "speech" | "carer";
  at: number;
}
