"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { PHONE_VIEW } from "@/lib/viewMode";

const WIDE = "(min-width: 720px)";

/**
 * On a wide screen, shows the app in a phone-sized frame. The app runs inside an iframe of
 * its own address, so every phone layout rule (tab bar, sticky bars, full-height screens)
 * behaves exactly as on a phone. Narrow screens, and ?view=laptop, get the page as it is.
 */
export function PhoneFrame({ children }: { children: React.ReactNode }) {
  const [frame, setFrame] = useState(false);
  const src = useRef("/");
  const path = usePathname();

  useEffect(() => {
    if (!PHONE_VIEW) return;
    const q = matchMedia(WIDE);
    const decide = () => {
      const outer = window.self === window.top;
      const laptop = new URLSearchParams(location.search).get("view") === "laptop";
      const on = outer && q.matches && !laptop;
      if (on) src.current = location.pathname + location.search + location.hash;
      // Wide screens start with the page hidden (see globals.css); this tells the page whether the frame or the laptop layout wins.
      document.documentElement.dataset.view = on || window.self !== window.top ? "phone" : "laptop";
      setFrame(on);
    };
    decide();
    q.addEventListener("change", decide);
    // The framed app says which page it is on, so the address bar and a refresh stay right.
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || typeof e.data?.shabdPath !== "string") return;
      history.replaceState(null, "", e.data.shabdPath);
    };
    window.addEventListener("message", onMessage);
    return () => {
      q.removeEventListener("change", decide);
      window.removeEventListener("message", onMessage);
    };
  }, []);

  // Inside the frame: tell the outer page where we are.
  useEffect(() => {
    if (PHONE_VIEW && window.self !== window.top) parent.postMessage({ shabdPath: location.pathname + location.search }, location.origin);
  }, [path]);

  if (frame) {
    return (
      <div className="pf-backdrop">
        <div className="pf-phone">
          <iframe title="Shabd Saathi" src={src.current} allow="microphone; camera" />
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
