"use client";

// TESTING MODE. When "Testing mode" was ticked at setup, shows a small "Day 0" pill in the corner. Tap it for
// -1 / +1 / +7 buttons that move the app's clock by whole days, so spaced review, the weekly naming check and
// the 7-day / 4-week reports can be shown without waiting. Off for everyone else: nothing is shown or stored.
// The setting lives in the profile and the day count in IndexedDB (lib/db.ts), so "Erase all data" clears both.

import { Fragment, useCallback, useEffect, useState } from "react";
import { getMeta, getProfile, setMeta } from "@/lib/db";

const DAY = 86_400_000;
export const TESTING_EVENT = "shabd:testing";

/** Days the clock is currently moved by in this page. */
let shifted = 0;

/** "now" moves by whole days; dates built from a given time stay as they are. */
function shiftClock(days: number) {
  if (shifted || !days) return;
  shifted = days;
  const offset = days * DAY;
  const RealDate = Date;
  class ShiftedDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(RealDate.now() + offset);
      else super(...(args as [string | number | Date]));
    }
    static now() {
      return RealDate.now() + offset;
    }
  }
  globalThis.Date = ShiftedDate as DateConstructor;
}

export function TestingClock({ children }: { children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  const [days, setDays] = useState(0);
  const [open, setOpen] = useState(false);
  // Bumped once when the clock is first moved, so the page reads its data again with the new date.
  const [epoch, setEpoch] = useState(0);

  const load = useCallback(async () => {
    const enabled = !!(await getProfile())?.testing;
    const d = enabled ? ((await getMeta<number>("dayOffset")) ?? 0) : 0;
    if (!enabled && shifted) {
      location.reload(); // switched off or erased: back to the real date
      return;
    }
    if (d && !shifted) {
      shiftClock(d);
      setEpoch((e) => e + 1);
    }
    setOn(enabled);
    setDays(d);
  }, []);

  useEffect(() => {
    void load();
    window.addEventListener(TESTING_EVENT, load);
    return () => window.removeEventListener(TESTING_EVENT, load);
  }, [load]);

  const move = async (n: number) => {
    await setMeta("dayOffset", n);
    location.reload();
  };

  const btn: React.CSSProperties = { all: "unset", cursor: "pointer", padding: "4px 7px", borderRadius: 999, background: "rgba(255,255,255,.14)" };
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  return (
    <>
      <Fragment key={epoch}>{children}</Fragment>
      {on && (
        <div
          data-testing-clock
          style={{
            position: "fixed", top: 4, left: 4, zIndex: 99999, display: "flex", alignItems: "center", gap: 4, padding: 3,
            borderRadius: 999, background: "#17204d", color: "#fff", font: "600 12px/1 system-ui, sans-serif",
            boxShadow: "0 2px 8px rgba(0,0,0,.25)", opacity: 0.85,
          }}
        >
          <style>{"@media print { [data-testing-clock] { display: none !important; } }"}</style>
          <button type="button" style={btn} title="Testing mode: moves the app's clock" onClick={() => setOpen(!open)}>
            {days ? `Day ${days > 0 ? "+" : ""}${days} · ${today}` : "Day 0"}
          </button>
          {open && (
            <>
              <button type="button" style={btn} title="One day back" onClick={() => move(days - 1)}>−1</button>
              <button type="button" style={btn} title="One day forward" onClick={() => move(days + 1)}>+1</button>
              <button type="button" style={btn} title="One week forward" onClick={() => move(days + 7)}>+7</button>
              {days !== 0 && <button type="button" style={btn} title="Back to the real date" onClick={() => move(0)}>Reset</button>}
            </>
          )}
        </div>
      )}
    </>
  );
}
