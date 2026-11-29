// Speech to text, behind one small interface so the practice screen doesn't
// care which engine is listening:
//   webspeech – the browser's own recognizer (default; on-device where Chrome offers it)
//   wispr     – Wispr Flow API through our /api/stt route, only if a key is set
//   none      – no recognizer: the carer marks each answer by tapping

import type { Lang } from "./types";
import { toWav16k } from "./media";

export type EngineKind = "webspeech" | "wispr" | "none";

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
      const done = (e: ListenEnd) => {
        if (ended) return;
        ended = true;
        clearTimeout(timer);
        this.finish = null;
        try {
          rec.abort();
        } catch {
          /* already stopped */
        }
        resolve(e);
      };
      this.finish = done;
      const timer = setTimeout(() => done("silence"), windowMs);

      rec.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          const alts: string[] = [];
          for (let j = 0; j < r.length; j++) alts.push(r[j].transcript);
          if (onHeard(alts, r.isFinal)) return done("accepted");
        }
      };
      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") done("denied");
        else if (e.error === "no-speech" || e.error === "aborted") {
          /* keep waiting until the window ends */
        } else done("error");
      };
      // Chrome stops by itself after a pause; restart until the window is over.
      rec.onend = () => {
        if (ended) return;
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

class WisprEngine implements Engine {
  kind: EngineKind = "wispr";
  private stopRec: (() => void) | null = null;
  private cancelled = false;

  async listen({ lang, windowMs, onHeard }: ListenOptions): Promise<ListenEnd> {
    this.cancelled = false;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return "denied";
    }
    if (this.cancelled) {
      stream.getTracks().forEach((t) => t.stop());
      return "silence";
    }
    const rec = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const stopped = new Promise<void>((r) => (rec.onstop = () => r()));
    rec.start();
    this.stopRec = () => rec.state === "recording" && rec.stop();
    const timer = setTimeout(() => this.stopRec?.(), Math.min(windowMs, 6000));
    await stopped;
    clearTimeout(timer);
    stream.getTracks().forEach((t) => t.stop());
    if (this.cancelled) return "silence";

    try {
      const wav = await toWav16k(new Blob(chunks, { type: rec.mimeType }));
      const res = await fetch("/api/stt", {
        method: "POST",
        headers: { "content-type": "audio/wav", "x-lang": lang },
        body: wav,
      });
      if (!res.ok) return "error";
      const { text } = (await res.json()) as { text?: string };
      if (!text?.trim()) return "silence";
      return onHeard([text], true) ? "accepted" : "silence";
    } catch {
      return "error";
    }
  }

  cancel() {
    this.cancelled = true;
    this.stopRec?.();
  }
}

class NoEngine implements Engine {
  kind: EngineKind = "none";
  async listen(): Promise<ListenEnd> {
    return "denied";
  }
  cancel() {}
}

/** Whether the server has a Wispr key configured (never exposes the key). */
export async function wisprAvailable(): Promise<boolean> {
  try {
    const res = await fetch("/api/stt", { cache: "no-store" });
    return ((await res.json()) as { enabled?: boolean }).enabled === true;
  } catch {
    return false;
  }
}

/** The best engine on this device: the browser's own, else Wispr if configured, else none. */
export async function pickEngine(preferWispr: boolean): Promise<Engine> {
  if (preferWispr && (await wisprAvailable())) return new WisprEngine();
  if (hasWebSpeech()) return new WebSpeechEngine();
  if (await wisprAvailable()) return new WisprEngine();
  return new NoEngine();
}
