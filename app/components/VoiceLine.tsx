"use client";

import { useEffect, useRef } from "react";

/**
 * The listening line. It breathes gently while the mic is open, and stretches out each time the
 * recognizer hears more (every new bit of interim text), then settles when the words stop.
 * It follows the recognizer rather than the raw microphone: pages never open the mic themselves.
 */
export function VoiceLine({ listening, heard }: { listening: boolean; heard: string }) {
  const fill = useRef<HTMLElement>(null);
  const energy = useRef(0);
  const strength = useRef(0);
  const speakingUntil = useRef(0);
  const lastLen = useRef(0);

  // New text means the person is speaking: push the line out, more for a bigger jump in text.
  useEffect(() => {
    const len = heard.length;
    if (len > lastLen.current) {
      strength.current = Math.min(1, 0.7 + (len - lastLen.current) * 0.06);
      speakingUntil.current = performance.now() + 450; // interim text arrives every few hundred ms while someone speaks
    }
    lastLen.current = len;
  }, [heard]);

  useEffect(() => {
    if (!listening) {
      energy.current = strength.current = speakingUntil.current = 0;
      lastLen.current = 0;
      return;
    }
    const el = fill.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.transform = "scaleX(0.6) scaleY(0.6)";
      return;
    }
    let raf = 0;
    const frame = (t: number) => {
      const target = t < speakingUntil.current ? strength.current : 0; // words that stop coming in let the line settle
      energy.current += (target - energy.current) * (target > energy.current ? 0.25 : 0.06);
      const idle = 0.06 * Math.sin(t / 420);
      const e = energy.current;
      const wobble = e * 0.08 * Math.sin(t / 90);
      el.style.transform = `scaleX(${(0.22 + idle + e * 0.78 + wobble).toFixed(3)}) scaleY(${(0.5 + e * 0.5).toFixed(3)})`;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [listening]);

  return (
    <span className={`voice-line${listening ? "" : " idle"}`} aria-hidden>
      <b ref={fill} />
    </span>
  );
}
