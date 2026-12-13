"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "../components/useProfile";
import { SetupForm, setupSteps } from "../components/SetupForm";
import { pick, t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

const TEXT: Record<Lang, { h1: [string, string]; start: string; free: string }> = {
  hi: { h1: ["फ़ोटो देखिए,", "शब्द बोलिए"], start: "शुरू करें", free: "मुफ़्त। कोई खाता नहीं, सब कुछ आपके फ़ोन पर रहता है।" },
  mr: { h1: ["फोटो पाहा,", "शब्द बोला"], start: "सुरू करा", free: "मोफत. खाते नाही, सर्व काही तुमच्या फोनवर राहते." },
  en: { h1: ["See the photo,", "say the word"], start: "Get started", free: "Free. No account; everything stays on your phone." },
};

const CHIPS: { w: string; x: number; y: number; d: number; hot?: boolean }[] = [
  { w: "चाय", x: -112, y: -92, d: 0.5 },
  { w: "पानी", x: 116, y: -70, d: 0.7, hot: true },
  { w: "milk", x: -122, y: 78, d: 0.9 },
  { w: "दूध", x: 104, y: 96, d: 1.1 },
  { w: "भाकरी", x: -8, y: -140, d: 1.3 },
  { w: "tea", x: -152, y: -6, d: 1.5 },
];

/** The first screen a new visitor sees: what the app is, then on to setup. No accounts, no log-in. */
export default function Welcome() {
  const router = useRouter();
  const { profile, ready } = useProfile();
  const [lang, setLang] = useState<Lang>("hi");
  // false: the welcome; true: the setup form has risen into the same sheet.
  const [form, setForm] = useState(false);
  const c = TEXT[lang];
  // The sheet is as tall as its content (plus a clear gap above the button), so no empty white space is left.
  const paneRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [sheetH, setSheetH] = useState<number | null>(null);
  useLayoutEffect(() => {
    const pane = paneRef.current;
    const inner = innerRef.current;
    if (!pane || !inner) return;
    const measure = () => {
      const cs = getComputedStyle(pane);
      setSheetH(Math.ceil(inner.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  // Someone who has already set up goes straight to Home.
  useEffect(() => {
    if (ready && profile) router.replace("/");
  }, [ready, profile, router]);

  return (
    <div className="wl-backdrop">
      <main className={form ? "wl-app form" : "wl-app"}>
        <section className="wl-top">
          <div className="wl-brand">
            <div className="wl-id">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icon-192.png" alt="" width={40} height={40} />
              <span>{lang === "en" ? "Shabd Saathi" : "शब्द साथी"}</span>
            </div>
            <div className="wl-lang" role="group" aria-label="Language">
              {([["hi", "हिं"], ["mr", "म"], ["en", "EN"]] as const).map(([l, label]) => (
                <button type="button" key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="wl-hero" aria-hidden>
            <span className="wl-ring" /><span className="wl-ring" /><span className="wl-ring" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="wl-mark" src="/icon-512.png" alt="" />
            {CHIPS.map((ch) => (
              <span key={ch.w} className={ch.hot ? "wl-chip hot" : "wl-chip"} style={{ "--x": `${ch.x}px`, "--y": `${ch.y}px`, "--d": `${ch.d}s` } as React.CSSProperties}>{ch.w}</span>
            ))}
          </div>
        </section>
        <section className="wl-sheet" style={sheetH ? ({ "--wl-h": `${sheetH}px` } as React.CSSProperties) : undefined}>
          <div className="wl-pane wl-welcome" ref={paneRef} aria-hidden={form} inert={form}>
            <div className="wl-inner" ref={innerRef}>
            <h1>{c.h1[0]}<br />{c.h1[1]}</h1>
            <p className="wl-tag">{t("tagline", lang)}</p>
            <ol className="how">
              {setupSteps(lang).map((st, i) => (
                <li key={i}><span className="num">{i + 1}</span><span>{st}</span></li>
              ))}
            </ol>
            <div className="wl-push">
              <button type="button" className="wl-cta" onClick={() => setForm(true)}>{c.start}</button>
              <p className="wl-note">{c.free}</p>
            </div>
            </div>
          </div>
          <div className="wl-pane wl-formpane" aria-hidden={!form} inert={!form}>
            <button type="button" className="wl-back" onClick={() => setForm(false)}>← {pick(lang, "वापस", "मागे", "Back")}</button>
            <h2>{pick(lang, "पहले थोड़ी जानकारी", "आधी थोडी माहिती", "A little about you")}</h2>
            <SetupForm lang={lang} setLang={setLang} flat />
          </div>
        </section>
      </main>
    </div>
  );
}
