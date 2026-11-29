// Taking turns: the app talks, then the patient answers. The mic must never be
// open while the app is talking, or the recognizer hears the app's own voice
// and can count it as a wrong answer. Pages don't call engine.listen() directly;
// they go through askThenListen(), so the order can't be gotten wrong
// (tests/turns.test.ts and the rule check in tests/rules.test.ts keep it that way).

import type { Engine, ListenEnd, ListenOptions } from "./stt";

export interface Turn {
  /** Resolves when anything the app is already saying has finished. */
  quiet: () => Promise<void>;
  /** Says the prompt (optional) and resolves when it has finished playing. */
  ask?: () => Promise<void>;
  /** False once the screen has moved on: nothing more should happen. */
  live: () => boolean;
  /** Called after the app stops talking, just before the mic opens. */
  onReady?: () => void;
}

/**
 * Waits for silence, asks the question, then listens. Resolves with how listening
 * ended, or "cancelled" if the screen moved on first (the mic is then never opened).
 */
export async function askThenListen(engine: Engine, turn: Turn, opts: ListenOptions): Promise<ListenEnd | "cancelled"> {
  await turn.quiet();
  if (!turn.live()) return "cancelled";
  if (turn.ask) await turn.ask();
  if (!turn.live()) return "cancelled";
  turn.onReady?.();
  if (engine.kind === "none") return "denied";
  return engine.listen(opts);
}
