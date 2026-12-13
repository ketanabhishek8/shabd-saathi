"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "../components/useProfile";
import type { Lang } from "@/lib/types";

const TEXT: Record<Lang, { h1: [string, string]; lede: string; start: string; free: string }> = {
  hi: { h1: ["फ़ोटो देखिए,", "शब्द बोलिए"], lede: "हर दिन थोड़ा अभ्यास, घर पर। एक फ़ोन, मरीज़ और उनके साथ बैठे व्यक्ति के लिए।", start: "शुरू करें", free: "मुफ़्त। कोई खाता नहीं, सब कुछ आपके फ़ोन पर रहता है।" },
  mr: { h1: ["फोटो पाहा,", "शब्द बोला"], lede: "रोज थोडा सराव, घरी. एक फोन, रुग्णासाठी आणि त्यांच्या शेजारी बसलेल्या व्यक्तीसाठी.", start: "सुरू करा", free: "मोफत. खाते नाही, सर्व काही तुमच्या फोनवर राहते." },
  en: { h1: ["See the photo,", "say the word"], lede: "A little practice at home, every day. One phone, for the patient and the person beside them.", start: "Get started", free: "Free. No account; everything stays on your phone." },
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
  const c = TEXT[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  // Someone who has already set up goes straight to Home.
  useEffect(() => {
    if (ready && profile) router.replace("/");
  }, [ready, profile, router]);

  return (
    <div className="wl-backdrop">
      <main className="wl-app">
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
        <section className="wl-sheet">
          <h1>{c.h1[0]}<br />{c.h1[1]}</h1>
          <p className="wl-lede">{c.lede}</p>
          <div className="wl-push">
            <button type="button" className="wl-cta" onClick={() => router.push(`/setup?lang=${lang}`)}>{c.start}</button>
            <p className="wl-note">{c.free}</p>
          </div>
        </section>
      </main>
    </div>
  );
}
