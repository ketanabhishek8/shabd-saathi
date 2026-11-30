// The cue engine for one word: a small state machine, with no browser code, so
// it can be tested on its own.
//
// Order of help (an increasing cueing hierarchy, as used in naming therapy):
//   level 0  the photo alone            – "said alone"
//   level 1  the sentence to complete   – a meaning cue
//   level 2  the first sound (akshara)  – a sound cue
//   level 3  hearing the whole word     – then the patient repeats it
// If it still isn't said after level 3, the outcome is 4 ("not said"), but the word
// doesn't end there: the app says it once more and asks the patient to say it together
// ("say it with me"), so every word ends with a try at saying it. That last try never
// changes the score; it is kept as `saidTogether` for the report.
// The patient always tries before the next cue: retrieval first, help second.

import type { ErrorType } from "./types";
import type { Verdict } from "./match";

export const MAX_CUE = 3;
export const NOT_SAID = 4;
/** The "say it with me" step after the last cue. It shares the number 4 with NOT_SAID,
 *  so a word finished there is scored "not said" whatever happens. */
export const TOGETHER = 4;

export type Mode = "carer" | "solo";

export type Phase =
  | { kind: "listening"; cue: number } // waiting for the patient at this cue level
  | { kind: "cueing"; cue: number } // showing/playing the cue for this level
  | { kind: "done"; outcome: number; source: "speech" | "carer" | "unsure" | "skipped" };

export interface WordState {
  mode: Mode;
  phase: Phase;
  /** First thing heard and what kind of mistake it was, for the report. */
  firstHeard?: string;
  firstError?: ErrorType;
  /** ms from start to the correct answer, when speech decided it. */
  latencyMs?: number;
  /** After every cue failed: did the patient say it together with the app? */
  saidTogether?: boolean;
  startedAt: number;
}

export type WordEvent =
  | { type: "heard"; verdict: Verdict; heard: string; error?: ErrorType; at: number }
  | { type: "silence"; at: number } // the listening window ended with nothing usable
  | { type: "cueShown" } // the cue finished playing; listen again
  | { type: "ready"; at: number } // the question finished playing; the answer time starts now
  | { type: "carer"; correct: boolean; at: number }
  /** The recognizer accepted the word, but the carer says it wasn't right: carry on with the next cue. */
  | { type: "overrule"; heard: string; error?: ErrorType; at: number }
  | { type: "skip" };

export function startWord(mode: Mode, now: number): WordState {
  return { mode, phase: { kind: "listening", cue: 0 }, startedAt: now };
}

function failAt(state: WordState, cue: number, heard: string | undefined, error: ErrorType | undefined): WordState {
  const first = state.phase.kind === "listening" && cue === 0 && state.firstError === undefined;
  const base: WordState = first ? { ...state, firstHeard: heard, firstError: error } : state;
  if (cue === MAX_CUE) return { ...base, phase: { kind: "cueing", cue: TOGETHER } };
  if (cue >= TOGETHER) {
    // In solo mode nobody can confirm, so an unclear last try is "unsure", for the carer to review.
    const source = state.mode === "solo" && error === "phonemic" ? "unsure" : "speech";
    return { ...base, saidTogether: false, phase: { kind: "done", outcome: NOT_SAID, source } };
  }
  return { ...base, phase: { kind: "cueing", cue: cue + 1 } };
}

export function reduceWord(state: WordState, event: WordEvent): WordState {
  const { phase } = state;
  if (phase.kind === "done") {
    // Only a word the recognizer accepted can be reopened, and only by the carer.
    const acceptedBySpeech = phase.source === "speech" && (phase.outcome < NOT_SAID || state.saidTogether);
    if (event.type !== "overrule" || !acceptedBySpeech) return state;
    const cue = phase.outcome;
    const reopened: WordState = { ...state, latencyMs: undefined, saidTogether: undefined, phase: { kind: "listening", cue } };
    const next = failAt(reopened, cue, event.heard, event.error ?? "other");
    return next.phase.kind === "done" ? { ...next, phase: { ...next.phase, source: "carer" } } : next;
  }

  if (event.type === "skip") {
    // A skipped word (blurry photo, wrong word) is not practice: it isn't logged or scheduled.
    return { ...state, phase: { kind: "done", outcome: NOT_SAID, source: "skipped" } };
  }

  if (event.type === "carer") {
    if (state.mode === "solo") return state; // no carer buttons in solo mode
    const cue = phase.cue;
    if (event.correct) {
      const together = cue === TOGETHER ? { saidTogether: true } : {};
      return { ...state, ...together, phase: { kind: "done", outcome: cue, source: "carer" } };
    }
    // "Not right": count it as a miss at this level and move to the next cue.
    if (phase.kind === "cueing") return state; // the cue is still playing
    // Without speech we don't know what kind of mistake it was, so none is recorded.
    const next = failAt(state, cue, state.firstHeard, state.firstError);
    return next.phase.kind === "done" ? { ...next, phase: { ...next.phase, source: "carer" } } : next;
  }

  if (event.type === "ready") {
    // Time to answer is measured from when the question ends, not from when the photo appears.
    return phase.kind === "listening" && phase.cue === 0 ? { ...state, startedAt: event.at } : state;
  }

  if (event.type === "cueShown") {
    return phase.kind === "cueing" ? { ...state, phase: { kind: "listening", cue: phase.cue } } : state;
  }

  if (phase.kind !== "listening") return state;

  if (event.type === "silence") return failAt(state, phase.cue, undefined, "none");

  if (event.type !== "heard") return state; // "overrule" only applies to a finished word
  if (event.verdict === "match") {
    const latencyMs = phase.cue === 0 ? event.at - state.startedAt : undefined;
    const together = phase.cue === TOGETHER ? { saidTogether: true } : {};
    return { ...state, ...together, latencyMs, phase: { kind: "done", outcome: phase.cue, source: "speech" } };
  }
  return failAt(state, phase.cue, event.heard, event.error ?? (event.verdict === "close" ? "phonemic" : "other"));
}

/** Plain-language name of each outcome, for reports. */
export const OUTCOME_LABEL = {
  hi: ["खुद बोला", "वाक्य से बोला", "पहली आवाज़ से बोला", "सुनकर दोहराया", "नहीं बोल पाए"],
  mr: ["स्वतः बोलले", "वाक्यावरून बोलले", "पहिल्या आवाजावरून बोलले", "ऐकून म्हटले", "बोलता आले नाही"],
  en: ["Said alone", "After sentence cue", "After first sound", "Repeated after hearing", "Not said"],
} as const;
