// DEMO CLOCK. Shifts the app's clock by whole days so spaced review, the weekly naming check and the
// 7-day / 4-week reports can be shown without waiting. Next.js runs this file in the browser before the
// app starts, so no app code imports it.
//
// It is OFF for everyone by default. It appears on localhost, or on any address where it has been
// switched on once by opening  /?demo=1  (switch it off again with  /?demo=0 ). Only then does it
// remember a flag and a day number in this browser; visitors who never use it store nothing.

const KEY = "dev-day-offset";
const FLAG = "dev-demo";
const DAY = 86_400_000;

const local = typeof window !== "undefined" && ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
if (typeof window !== "undefined") {
  const ask = new URLSearchParams(location.search).get("demo");
  if (ask === "1") localStorage.setItem(FLAG, "1");
  if (ask === "0") {
    localStorage.removeItem(FLAG);
    localStorage.removeItem(KEY);
  }
}

if (typeof window !== "undefined" && (local || localStorage.getItem(FLAG) === "1")) {
  const days = Number(localStorage.getItem(KEY) || 0) || 0;

  if (days) {
    const offset = days * DAY;
    const RealDate = Date;
    // "now" moves by the offset; dates built from a given time stay as they are.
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

  const set = (n: number) => {
    if (n) localStorage.setItem(KEY, String(n));
    else localStorage.removeItem(KEY);
    location.reload();
  };

  // The phone frame on desktop runs the app in an iframe: the clock shifts in both, the buttons show once (outside).
  const mount = () => {
    if (window.self !== window.top && window.matchMedia("(max-width: 719px)").matches && window.parent !== window) {
      try {
        // Inside the desktop phone frame the outer page already shows the buttons.
        if (window.parent.document.querySelector("[data-dev-clock], .pf-backdrop")) return;
      } catch {
        /* a different origin: show the buttons here */
      }
    }
    const bar = document.createElement("div");
    bar.setAttribute("data-dev-clock", "");
    const hide = document.createElement("style");
    hide.textContent = "@media print { [data-dev-clock] { display: none !important; } }";
    document.head.appendChild(hide);
    bar.style.cssText =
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
    const pill = btn(days ? `Day ${days > 0 ? "+" : ""}${days} · ${today}` : `Day 0`, "Demo date: shifts the app's clock", () => {
      const open = controls[0].style.display === "none";
      controls.forEach((c) => (c.style.display = open ? "" : "none"));
    });
    bar.append(pill, ...controls);
    document.body.append(bar);
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
}
