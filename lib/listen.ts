// Listening: the app says a word, the patient touches the matching picture out of three.
// It checks understanding of spoken words (comprehension), which naming practice does not, and
// it needs no speech from the patient, so it works when speaking is hard or the mic fails.
//
// Plain logic, no AI: one target, one distractor from the same category (a related word, the
// hardest kind) and one from another category. Chance is 1 in 3, so the report says so.

import { pick } from "./i18n";
import type { Lang, Word } from "./types";

export interface Round {
  target: Word;
  /** The target and two distractors, in the order shown. */
  options: Word[];
}

/** Words that can be a picture choice: a single word with a picture. */
export function pointable(words: Word[]): Word[] {
  return words.filter((w) => w.kind !== "category" && !!w.photo && w.text.trim());
}

function shuffle<T>(a: T[], rng: () => number): T[] {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * `size` rounds. Targets are spread over the levels the patient has reached, and each target
 * gets a distractor of the same kind (nouns with nouns, actions with actions).
 */
export function buildRounds(words: Word[], size: number, maxLevel: number, rng: () => number = Math.random): Round[] {
  const pool = pointable(words);
  const reachable = pool.filter((w) => w.level <= maxLevel);
  const targets = shuffle(reachable.length >= 3 ? reachable : pool, rng).slice(0, size);
  const rounds: Round[] = [];
  for (const target of targets) {
    const sameKind = pool.filter((w) => w.id !== target.id && w.kind === target.kind);
    const same = shuffle(sameKind.filter((w) => w.category === target.category), rng)[0];
    const other = shuffle(sameKind.filter((w) => w.category !== target.category && w.id !== same?.id), rng)[0];
    const distractors = [same, other].filter(Boolean) as Word[];
    // Fill from the same kind first (actions with actions), then from anything, so there are always three pictures.
    for (const w of [...shuffle(sameKind, rng), ...shuffle(pool.filter((w) => w.id !== target.id), rng)]) {
      if (distractors.length >= 2) break;
      if (!distractors.includes(w)) distractors.push(w);
    }
    if (distractors.length < 2) continue;
    rounds.push({ target, options: shuffle([target, ...distractors], rng) });
  }
  return rounds;
}

/** What a wrong touch was: the same category (a related word) or something unrelated. */
export function wrongKind(target: Word, picked: Word): "related" | "unrelated" {
  return picked.category === target.category ? "related" : "unrelated";
}

export interface ListenEntry {
  id: string;
  at: number;
  wordId: string;
  /** Right on the first touch. */
  correct: boolean;
  /** How many touches it took. */
  touches: number;
  /** What a wrong first touch was, if it was wrong. */
  wrong?: "related" | "unrelated";
  /** The word whose picture was touched by mistake first. */
  picked?: string;
  /** The practice session this belongs to. */
  session?: string;
}

export const LISTEN_KEEP = 400;

export interface ListenSummary {
  tried: number;
  correct: number;
  /** Share right on the first touch; chance is 1/3. */
  share: number;
  related: number;
}

export function summariseListen(entries: ListenEntry[], sinceMs = 0): ListenSummary {
  const e = entries.filter((x) => x.at >= sinceMs);
  const correct = e.filter((x) => x.correct).length;
  return { tried: e.length, correct, share: e.length ? correct / e.length : 0, related: e.filter((x) => x.wrong === "related").length };
}

/** The entries grouped by session, oldest first. Entries without a session id are grouped by gaps of 30 minutes. */
export function listenSessions(entries: ListenEntry[]): ListenEntry[][] {
  const sorted = [...entries].sort((a, b) => a.at - b.at);
  const out: ListenEntry[][] = [];
  const bySession = new Map<string, ListenEntry[]>();
  let last: ListenEntry | undefined;
  for (const e of sorted) {
    if (e.session) {
      let g = bySession.get(e.session);
      if (!g) { g = []; bySession.set(e.session, g); out.push(g); }
      g.push(e);
    } else if (last && !last.session && e.at - last.at < 30 * 60_000) {
      out[out.length - 1].push(e);
    } else out.push([e]);
    last = e;
  }
  return out;
}

export interface ListenReading {
  /** few: too little to read; good, mixed, low: how the first touches went against guessing (1 in 3). */
  level: "few" | "good" | "mixed" | "low";
  headline: string;
  lines: string[];
}

/** Plain-language reading of a session (or a week). Careful: practice data, not a test of comprehension. */
export function interpretListen(cur: ListenEntry[], earlier: ListenEntry[], lang: Lang): ListenReading {
  const n = cur.length;
  const right = cur.filter((e) => e.correct).length;
  const share = n ? right / n : 0;
  const lines: string[] = [];
  if (n < 4) {
    return { level: "few", headline: pick(lang, "अभी पढ़ने के लिए बहुत कम फ़ोटो हुए हैं।", "अजून वाचण्यासाठी खूप कमी फोटो झाले आहेत.", "Too few pictures so far to read anything from."), lines };
  }
  const level = share >= 0.8 ? "good" : share >= 0.5 ? "mixed" : "low";
  const headline =
    level === "good"
      ? pick(lang, "ज़्यादातर सुने हुए शब्द सही फ़ोटो से जुड़े। इन शब्दों की समझ अच्छी लगती है।", "बहुतेक ऐकलेले शब्द योग्य फोटोशी जुळले. या शब्दांची समज चांगली दिसते.", "Most spoken words were matched to the right picture. Understanding of these words looks good.")
      : level === "mixed"
        ? pick(lang, "आधे से ज़्यादा सही, पर कुछ शब्द अभी पक्के नहीं हैं।", "अर्ध्यापेक्षा जास्त बरोबर, पण काही शब्द अजून पक्के नाहीत.", "More than half right, but some words are not secure yet.")
        : pick(lang, "अंदाज़े (तीन में से एक) के क़रीब। इन शब्दों को समझना अभी मुश्किल हो सकता है। यह अभ्यास का आँकड़ा है, जाँच नहीं: थेरेपिस्ट को बताएँ।", "अंदाजाच्या (तीनपैकी एक) जवळ. हे शब्द समजणं सध्या कठीण असू शकतं. हा सरावाचा आकडा आहे, तपासणी नाही: थेरपिस्टना सांगा.", "Close to guessing level (one in three). Understanding these words may be hard right now. This is practice data, not a test: tell the speech therapist.");
  const wrong = cur.filter((e) => !e.correct);
  const related = wrong.filter((e) => e.wrong === "related").length;
  if (wrong.length && related * 2 >= wrong.length) {
    lines.push(pick(lang, "ज़्यादातर गलतियाँ उसी समूह के फ़ोटो से हुईं (जैसे चाय की जगह दूध): मतलब पास का है, सही शब्द अभी पक्का नहीं।", "बहुतेक चुका त्याच गटातल्या फोटोशी झाल्या (उदा. चहाऐवजी दूध): अर्थ जवळचा आहे, अचूक शब्द अजून पक्का नाही.", "Most mix-ups were with a picture from the same group (like milk for tea): the meaning is close but the exact word is not secure."));
  } else if (wrong.length) {
    lines.push(pick(lang, "गलतियाँ बेमेल फ़ोटो से हुईं, यानी शब्द का मतलब अभी पकड़ में नहीं आ रहा।", "चुका बेमेल फोटोशी झाल्या, म्हणजे शब्दाचा अर्थ अजून पकडला जात नाही.", "Mix-ups were with unrelated pictures, so the word's meaning is not being picked up yet."));
  }
  const retried = cur.filter((e) => e.touches > 1).length;
  if (retried) lines.push(pick(lang, `${retried} शब्द दोबारा सुनने पर सही हुए: दोहराकर सुनाने से मदद मिलती है।`, `${retried} शब्द पुन्हा ऐकल्यावर बरोबर झाले: पुन्हा ऐकवल्याने मदत होते.`, `${retried} word${retried === 1 ? "" : "s"} came right after hearing it again: hearing it twice helps.`));
  if (earlier.length >= 6) {
    const before = earlier.filter((e) => e.correct).length / earlier.length;
    const diff = share - before;
    lines.push(
      diff >= 0.17
        ? pick(lang, "पिछले अभ्यासों से बेहतर।", "मागच्या सरावांपेक्षा चांगलं.", "Better than the earlier sessions.")
        : diff <= -0.17
          ? pick(lang, "पिछले अभ्यासों से कम। थकान, नींद या दवा पर ध्यान दें। थोड़े शब्द, इसलिए यह संयोग भी हो सकता है।", "मागच्या सरावांपेक्षा कमी. थकवा, झोप किंवा औषधांकडे लक्ष द्या. थोडे शब्द, त्यामुळे योगायोगही असू शकतो.", "Lower than the earlier sessions. Watch for tiredness, sleep or medicines. With few words it could also be chance.")
          : pick(lang, "पिछले अभ्यासों जैसा ही।", "मागच्या सरावांसारखंच.", "About the same as the earlier sessions."),
    );
  }
  return { level, headline, lines };
}
