import { describe, expect, it } from "vitest";
import { askThenListen, dictate } from "@/lib/turns";
import type { Engine, ListenEnd } from "@/lib/stt";

/** A fake recognizer and speaker that write down the order things happen in. */
function setup(kind: Engine["kind"] = "webspeech") {
  const log: string[] = [];
  const engine: Engine = {
    kind,
    listen: async () => {
      log.push("mic opens");
      return "silence" as ListenEnd;
    },
    cancel() {},
  };
  const later = (what: string, ms: number) => () =>
    new Promise<void>((r) => setTimeout(() => (log.push(what), r()), ms));
  return { log, engine, later };
}

const opts = { lang: "hi" as const, windowMs: 1000, onHeard: () => false };

describe("taking turns: the mic never opens while the app is talking", () => {
  it("waits for earlier speech, then the question, then listens", async () => {
    const { log, engine, later } = setup();
    const end = await askThenListen(
      engine,
      { quiet: later("earlier clip ends", 15), ask: later("question ends", 10), live: () => true, onReady: () => log.push("ready") },
      opts,
    );
    expect(log).toEqual(["earlier clip ends", "question ends", "ready", "mic opens"]);
    expect(end).toBe("silence");
  });

  it("never opens the mic if the screen moved on while the app was talking", async () => {
    const { log, engine, later } = setup();
    let live = true;
    const ask = later("question ends", 10);
    const end = await askThenListen(
      engine,
      { quiet: async () => {}, ask: () => ask().then(() => void (live = false)), live: () => live },
      opts,
    );
    expect(end).toBe("cancelled");
    expect(log).not.toContain("mic opens");
  });

  it("in carer-only mode it still asks, but doesn't listen", async () => {
    const { log, engine, later } = setup("none");
    const end = await askThenListen(engine, { quiet: async () => {}, ask: later("question ends", 1), live: () => true }, opts);
    expect(log).toEqual(["question ends"]);
    expect(end).toBe("denied");
  });
});

describe("dictation (adding a word by voice)", () => {
  function engineSaying(events: { text: string; final: boolean }[], end: ListenEnd = "silence"): Engine {
    return {
      kind: "webspeech",
      listen: async ({ onHeard }) => {
        for (const e of events) if (onHeard([e.text], e.final)) return "accepted";
        return end;
      },
      cancel() {},
    };
  }
  const base = { lang: "hi" as const, windowMs: 1000, quiet: async () => {}, live: () => true };

  it("shows the words as they form and returns the first final result", async () => {
    const interim: string[] = [];
    const r = await dictate(engineSaying([{ text: "चा", final: false }, { text: "चाय", final: true }, { text: "ignored", final: true }]), {
      ...base,
      onInterim: (t) => interim.push(t),
    });
    expect(interim).toEqual(["चा"]);
    expect(r).toEqual({ text: "चाय" });
  });

  it("reports silence, a blocked mic, and a screen that moved on", async () => {
    expect(await dictate(engineSaying([]), base)).toEqual({ error: "silence" });
    expect(await dictate(engineSaying([], "denied"), base)).toEqual({ error: "denied" });
    expect(await dictate(engineSaying([{ text: "चाय", final: true }]), { ...base, live: () => false })).toEqual({ error: "cancelled" });
    const none: Engine = { kind: "none", listen: async () => "denied", cancel() {} };
    expect(await dictate(none, base)).toEqual({ error: "denied" });
  });

  it("waits for the app to stop talking before listening", async () => {
    const order: string[] = [];
    const engine: Engine = { kind: "webspeech", listen: async () => (order.push("mic opens"), "silence"), cancel() {} };
    await dictate(engine, { ...base, quiet: () => new Promise((r) => setTimeout(() => (order.push("quiet"), r()), 10)) });
    expect(order).toEqual(["quiet", "mic opens"]);
  });
});
