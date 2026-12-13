// Speech to text, behind one small interface so the practice screen doesn't
// care which engine is listening:
//   webspeech – the browser's own recognizer (on-device where Chrome offers it)
//   none      – no recognizer: the carer marks each answer by tapping

import type { Lang } from "./types";

export type EngineKind = "webspeech" | "none";

export interface ListenOptions {
  lang: Lang;
  /** How long to wait for an answer before calling it silence. */
  windowMs: number;
  /**
   * Called with every set of transcript alternatives as it arrives (interim and
   * final). Return true to stop listening: the answer has been accepted.
   */
  onHeard: (alternatives: string[], final: boolean) => boolean;
}

export type ListenEnd = "accepted" | "silence" | "denied" | "error";

export interface Engine {
  kind: EngineKind;
  listen(opts: ListenOptions): Promise<ListenEnd>;
  cancel(): void;
}

import { langTag } from "./i18n";

// Minimal typing for the Web Speech API (not in TypeScript's DOM lib everywhere).
interface SRAlternative { transcript: string }
interface SRResult { isFinal: boolean; length: number; [i: number]: SRAlternative }
interface SREvent { resultIndex: number; results: { length: number; [i: number]: SRResult } }
interface SR {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SRCtor = (new () => SR) & {
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>;
};

function srCtor(): SRCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function hasWebSpeech(): boolean {
  return !!srCtor();
}

/** How long a pause must last before a not-yet-right answer is judged (slow speech gets this long between parts). */
export const SETTLE_MS = 1200;
/** How much longer than the answer window someone who is still speaking may go on. */
const EXTRA_MS = 4000;

const localCache = new Map<string, boolean>();

/** True when Chrome can recognize this language on the device itself. */
async function canRunLocally(Ctor: SRCtor, tag: string): Promise<boolean> {
  if (localCache.has(tag)) return localCache.get(tag)!;
  let ok = false;
  try {
    ok = typeof Ctor.available === "function" && (await Ctor.available({ langs: [tag], processLocally: true })) === "available";
  } catch {
    ok = false;
  }
  localCache.set(tag, ok);
  return ok;
}

class WebSpeechEngine implements Engine {
  kind: EngineKind = "webspeech";
  private rec: SR | null = null;
  private finish: ((e: ListenEnd) => void) | null = null;
  /** Bumped by cancel(), so a listen() cancelled while still starting never opens the mic. */
  private generation = 0;

  async listen({ lang, windowMs, onHeard }: ListenOptions): Promise<ListenEnd> {
    const Ctor = srCtor();
    if (!Ctor) return "error";
    const tag = langTag(lang);
    const started = this.generation;
    const local = await canRunLocally(Ctor, tag);
    if (started !== this.generation) return "silence";

    return new Promise<ListenEnd>((resolve) => {
      const rec = new Ctor();
      this.rec = rec;
      rec.lang = tag;
      rec.continuous = true;
      rec.interimResults = true; // accept the word the moment it's heard
      rec.maxAlternatives = 5;
      if (local) rec.processLocally = true;

      let ended = false;
      let settle: ReturnType<typeof setTimeout> | undefined;
      let windowTimer: ReturnType<typeof setTimeout> | undefined;
      const done = (e: ListenEnd) => {
        if (ended) return;
        ended = true;
        clearTimeout(windowTimer);
        clearTimeout(settle);
        this.finish = null;
        try {
          rec.abort();
        } catch {
          /* already stopped */
        }
        resolve(e);
      };
      this.finish = done;

      // Everything said so far, kept across Chrome's automatic restarts after a pause, so a
      // slowly spoken word ("चा… य") is judged as a whole, not piece by piece.
      let carried = ""; // finished text from earlier recognition rounds
      let roundFinal = ""; // finished text in this round
      let latest: string[] = []; // alternatives for everything said so far
      let speaking = false; // Chrome still has unfinished (interim) text
      let lastHeardAt = 0;
      const join = (...parts: string[]) => parts.map((x) => x.trim()).filter(Boolean).join(" ");

      /** The speaker seems to have finished: let the screen judge the whole answer. */
      const settleNow = () => {
        clearTimeout(settle);
        if (ended || !latest.length) return;
        if (onHeard(latest, true)) done("accepted");
      };

      rec.onresult = (e) => {
        if (ended) return; // a late result after the answer was settled
        lastHeardAt = Date.now();
        clearTimeout(settle);
        // e.results holds this round's results so far: finished ones first, then the one still forming.
        const done_: string[] = [];
        const forming: string[] = [];
        for (let i = 0; i < e.results.length; i++) (e.results[i].isFinal ? done_ : forming).push(e.results[i][0]?.transcript ?? "");
        roundFinal = join(...done_);
        speaking = forming.some((x) => x.trim());
        const full = join(carried, roundFinal, ...forming);
        // Other spellings the recognizer offers for its newest piece, with what came before it.
        const last = e.results[e.results.length - 1];
        const before = join(carried, ...done_.slice(0, last?.isFinal ? -1 : undefined), ...forming.slice(0, -1));
        const alts = [full];
        if (last) for (let j = 1; j < last.length; j++) alts.push(join(before, last[j].transcript));
        latest = [...new Set(alts.filter(Boolean))];
        if (!latest.length) return;
        // Accept the moment the word is heard, even mid-sentence.
        if (onHeard(latest, false)) return done("accepted");
        // Not the word yet: wait a moment for more before calling it a miss (slow speech).
        if (!speaking) settle = setTimeout(settleNow, SETTLE_MS);
      };

      // When the answer window ends, someone still speaking gets a little longer.
      const hardStop = Date.now() + windowMs + EXTRA_MS;
      const onWindowEnd = () => {
        const busy = speaking || Date.now() - lastHeardAt < SETTLE_MS;
        if (busy && Date.now() < hardStop) {
          windowTimer = setTimeout(onWindowEnd, 250);
          return;
        }
        settleNow();
        done("silence");
      };
      windowTimer = setTimeout(onWindowEnd, windowMs);

      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") done("denied");
        else if (e.error === "no-speech" || e.error === "aborted") {
          /* keep waiting until the window ends */
        } else done("error");
      };
      // Chrome stops by itself after a pause; restart until the window is over,
      // keeping what was already said.
      rec.onend = () => {
        if (ended) return;
        carried = join(carried, roundFinal);
        roundFinal = "";
        // Chrome stopped mid-phrase: the pause counts, so judge after the usual wait unless more comes.
        if (speaking && latest.length) {
          clearTimeout(settle);
          settle = setTimeout(settleNow, SETTLE_MS);
        }
        speaking = false;
        try {
          rec.start();
        } catch {
          done("silence");
        }
      };
      try {
        rec.start();
      } catch {
        done("error");
      }
    });
  }

  cancel() {
    this.generation++;
    this.finish?.("silence");
  }
}

class NoEngine implements Engine {
  kind: EngineKind = "none";
  async listen(): Promise<ListenEnd> {
    return "denied";
  }
  cancel() {}
}

/** The browser's own recognizer if it has one, otherwise carer-only mode. */
export async function pickEngine(): Promise<Engine> {
  return hasWebSpeech() ? new WebSpeechEngine() : new NoEngine();
}
