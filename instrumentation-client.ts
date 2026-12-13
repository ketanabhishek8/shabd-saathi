// TESTING MODE. Shifts the app's clock by whole days so spaced review, the weekly naming check and the
// 7-day / 4-week reports can be shown without waiting. Next.js runs this file in the browser before the
// app starts, so no app code imports it.
//
// It is OFF by default, on every address including localhost. It switches on only when "Testing mode" is
// ticked on the setup screen (the setup form sends a "shabd:testing" event), and off again when all data is
// erased. Only then does it remember a flag and a day number in this browser; everyone else stores nothing.

const KEY = "dev-day-offset";
const FLAG = "testing-mode";
const EVENT = "shabd:testing";
const DAY = 86_400_000;

let bar: HTMLElement | null = null;
const dayOffset = () => Number(localStorage.getItem(KEY) || 0) || 0;

/** "now" moves by the offset; dates built from a given time stay as they are. */
function shiftClock(days: number) {
  if (!days) return;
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

function mountBar() {
  if (bar) return;
  // The phone frame on desktop runs the app in an iframe: the clock shifts in both, the buttons show once (outside).
  if (window.self !== window.top && window.matchMedia("(max-width: 719px)").matches && window.parent !== window) {
    try {
      // Inside the desktop phone frame the outer page already shows the buttons.
      if (window.parent.document.querySelector("[data-dev-clock], .pf-backdrop")) return;
    } catch {
      /* a different origin: show the buttons here */
    }
  }
  const days = dayOffset();
  const set = (n: number) => {
    if (n) localStorage.setItem(KEY, String(n));
    else localStorage.removeItem(KEY);
    location.reload();
  };
  const el = document.createElement("div");
  el.setAttribute("data-dev-clock", "");
  const hide = document.createElement("style");
  hide.textContent = "@media print { [data-dev-clock] { display: none !important; } }";
  document.head.appendChild(hide);
  el.style.cssText =
    "position:fixed;top:4px;left:4px;z-index:99999;display:flex;align-items:center;gap:4px;" +
    "padding:3px;border-radius:999px;background:#1d1a16;color:#fff;font:600 12px/1 system-ui,sans-serif;" +
    "box-shadow:0 2px 8px rgba(0,0,0,.25);opacity:.8";
  const btn = (label: string, title: string, onClick: () => void) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.title = title;
    b.style.cssText = "all:unset;cursor:pointer;padding:4px 7px;border-radius:999px;background:rgba(255,255,255,.14)";
    b.onclick = onClick;
    return b;
  };
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const controls = [
    btn("−1", "One day back", () => set(days - 1)),
    btn("+1", "One day forward", () => set(days + 1)),
    btn("+7", "One week forward", () => set(days + 7)),
    ...(days ? [btn("Reset", "Back to the real date", () => set(0))] : []),
  ];
  controls.forEach((c) => (c.style.display = "none"));
  // Small pill until tapped, so it doesn't cover the app.
  const pill = btn(days ? `Day ${days > 0 ? "+" : ""}${days} · ${today}` : `Day 0`, "Testing mode: shifts the app's clock", () => {
    const open = controls[0].style.display === "none";
    controls.forEach((c) => (c.style.display = open ? "" : "none"));
  });
  el.append(pill, ...controls);
  document.body.append(el);
  bar = el;
}

function unmountBar() {
  bar?.remove();
  bar = null;
}

if (typeof window !== "undefined") {
  localStorage.removeItem("dev-demo"); // the old ?demo=1 switch no longer exists

  const ready = (fn: () => void) => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn) : fn());

  if (localStorage.getItem(FLAG) === "1") {
    shiftClock(dayOffset());
    ready(mountBar);
  }

  // Ticked at setup (or erased in settings) in this window.
  window.addEventListener(EVENT, (e) => {
    if ((e as CustomEvent<boolean>).detail) {
      localStorage.setItem(FLAG, "1");
      ready(mountBar);
    } else {
      const shifted = dayOffset() !== 0;
      localStorage.removeItem(FLAG);
      localStorage.removeItem(KEY);
      unmountBar();
      if (shifted) location.reload();
    }
  });

  // The same change seen from another window of this site (the desktop phone frame's outer page).
  window.addEventListener("storage", (e) => {
    if (e.key !== FLAG) return;
    if (e.newValue === "1") ready(mountBar);
    else unmountBar();
  });
}
