// The speech engine with a fake browser recognizer: slow speech, pauses, Chrome's restarts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pickEngine, SETTLE_MS } from "@/lib/stt";

type Piece = { text: string; final: boolean; alts?: string[] };
class FakeRec {
  static last: FakeRec;
  lang = ""; continuous = false; interimResults = false; maxAlternatives = 1;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  starts = 0;
  constructor() { FakeRec.last = this; }
  start() { this.starts++; }
  stop() {}
  abort() {}
  /** Sends this round's results so far, the way Chrome does. */
  say(pieces: Piece[]) {
    const results = pieces.map((p) => Object.assign([p.text, ...(p.alts ?? [])].map((t) => ({ transcript: t })), { isFinal: p.final }));
    this.onresult?.({ resultIndex: 0, results });
  }
  pause() { this.onend?.(); } // Chrome stops after a pause; the engine restarts it
}

const heard: { alts: string[]; final: boolean }[] = [];
async function listen(accept: (alts: string[], final: boolean) => boolean, windowMs = 8000) {
  const engine = await pickEngine();
  const p = engine.listen({ lang: "hi", windowMs, onHeard: (alts, final) => (heard.push({ alts, final }), accept(alts, final)) });
  await vi.advanceTimersByTimeAsync(0); // past the on-device check
  return p;
}
import { matchUtterance } from "@/lib/match";
const has = (word: string) => (alts: string[]) => matchUtterance(alts, { text: word }).verdict === "match";

beforeEach(() => {
  vi.useFakeTimers();
  heard.length = 0;
  (globalThis as unknown as { window: unknown }).window = { SpeechRecognition: FakeRec };
});
afterEach(() => vi.useRealTimers());

describe("listening to slow speech", () => {
  it("accepts the word the moment it is heard, even while still forming", async () => {
    const p = listen((alts) => has("चाय")(alts));
    await vi.advanceTimersByTimeAsync(0);
    FakeRec.last.say([{ text: "चाय", final: false }]);
    expect(await p).toBe("accepted");
    expect(heard[0].final).toBe(false);
  });

  it("does not call a slow word a miss after its first piece", async () => {
    const p = listen((alts, final) => has("चाय")(alts) || final);
    await vi.advanceTimersByTimeAsync(0);
    FakeRec.last.say([{ text: "चा", final: true }]); // Chrome finishes a piece early
    await vi.advanceTimersByTimeAsync(SETTLE_MS - 200); // still within the pause allowance
    expect(heard.every((h) => !h.final)).toBe(true);
    FakeRec.last.say([{ text: "चा", final: true }, { text: "य", final: true }]);
    expect(await p).toBe("accepted");
    expect(heard.at(-1)!.alts[0]).toBe("चा य"); // the matcher joins the pieces
    expect(heard.at(-1)!.final).toBe(false); // accepted as soon as it was whole, not as a miss
  });

  it("judges a wrong answer only after a pause, with everything that was said", async () => {
    const p = listen((alts, final) => has("चाय")(alts) || final);
    await vi.advanceTimersByTimeAsync(0);
    FakeRec.last.say([{ text: "यह", final: true }]);
    await vi.advanceTimersByTimeAsync(500);
    FakeRec.last.say([{ text: "यह", final: true }, { text: "चाक", final: true }]);
    await vi.advanceTimersByTimeAsync(SETTLE_MS);
    expect(await p).toBe("accepted");
    expect(heard.at(-1)).toMatchObject({ final: true });
    expect(heard.at(-1)!.alts[0]).toBe("यह चाक");
  });

  it("keeps what was said when Chrome restarts after a pause", async () => {
    const p = listen((alts, final) => has("चाय")(alts) || final);
    await vi.advanceTimersByTimeAsync(0);
    FakeRec.last.say([{ text: "यह", final: true }]);
    FakeRec.last.pause();
    expect(FakeRec.last.starts).toBe(2);
    FakeRec.last.say([{ text: "गरम", final: false }]); // a new round starts empty in Chrome
    expect(heard.at(-1)!.alts[0]).toBe("यह गरम");
    FakeRec.last.say([{ text: "गरम चाय", final: false }]);
    expect(await p).toBe("accepted");
  });

  it("uses the recognizer's other spellings for the newest piece", async () => {
    const p = listen((alts) => has("चाय")(alts));
    await vi.advanceTimersByTimeAsync(0);
    FakeRec.last.say([{ text: "यह", final: true }, { text: "चार", final: false, alts: ["चाय"] }]);
    expect(await p).toBe("accepted");
    expect(heard[0].alts).toContain("यह चाय");
  });

  it("gives someone still speaking a little longer when the time runs out", async () => {
    const p = listen((alts, final) => has("चाय")(alts) || final, 3000);
    await vi.advanceTimersByTimeAsync(2900);
    FakeRec.last.say([{ text: "चा", final: false }]);
    await vi.advanceTimersByTimeAsync(800); // past the window, but they're mid-word
    FakeRec.last.say([{ text: "चाय", final: false }]);
    expect(await p).toBe("accepted");
  });

  it("ignores a late result once the answer is settled", async () => {
    let calls = 0;
    const p = listen((alts) => (calls++, has("चाय")(alts)));
    await vi.advanceTimersByTimeAsync(0);
    const rec = FakeRec.last;
    rec.say([{ text: "चाय", final: false }]);
    expect(await p).toBe("accepted");
    rec.say([{ text: "चाय पानी", final: true }]);
    expect(calls).toBe(1);
  });

  it("still waits for the pause when Chrome stops mid-phrase", async () => {
    const p = listen((alts, final) => has("चाय")(alts) || final);
    await vi.advanceTimersByTimeAsync(0);
    FakeRec.last.say([{ text: "गाय", final: false }]);
    FakeRec.last.pause(); // Chrome ends the round without finishing the text
    await vi.advanceTimersByTimeAsync(SETTLE_MS);
    expect(await p).toBe("accepted");
    expect(heard.at(-1)).toMatchObject({ final: true, alts: ["गाय"] });
  });

  it("ends as silence when nothing was said", async () => {
    const p = listen(() => false, 3000);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await p).toBe("silence");
    expect(heard).toEqual([]);
  });
});
