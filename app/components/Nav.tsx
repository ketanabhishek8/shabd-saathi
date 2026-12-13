"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useProfile } from "./useProfile";
import { Logo } from "./Logo";
import { pick, t } from "@/lib/i18n";

type IconName = "home" | "exercises" | "words" | "progress" | "report" | "settings";

function Icon({ name }: { name: IconName }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
      {name === "home" && <path d="M3.5 10.5 12 4l8.5 6.5V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z" {...p} />}
      {name === "exercises" && (<><path d="M3.5 9.5v5M6.5 7v10M17.5 7v10M20.5 9.5v5M6.5 12h11" {...p} /></>)}
      {name === "words" && (<><rect x="3.5" y="4" width="17" height="14" rx="2.5" {...p} /><circle cx="9" cy="9.5" r="1.8" {...p} /><path d="m20.5 15-4.5-4.5L7 18" {...p} /></>)}
      {name === "progress" && <path d="M4 19.5h16M7 16v-5M12 16V7M17 16v-8" {...p} />}
      {name === "settings" && (<><circle cx="12" cy="12" r="3" {...p} /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" {...p} /></>)}
      {name === "report" && (<><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5A.5.5 0 0 1 6.5 20V4a.5.5 0 0 1 .5-.5z" {...p} /><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5" {...p} /></>)}
    </svg>
  );
}

export function Nav() {
  const path = usePathname();
  const { profile, ready } = useProfile(path);
  const lang = profile?.lang ?? "hi";
  // Keep the page language right for screen readers and fonts.
  // (All hooks must run before the early return below.)
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  if (path === "/setup" || path === "/welcome" || (path.startsWith("/practice") && !path.startsWith("/practice/summary")) || path === "/check" || path === "/listen") return null;

  // Five places, each one tap away. On phones they sit at the bottom, where the thumb is.
  const tabs: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
    { href: "/", label: t("practice", lang), icon: "home", match: (p) => p === "/" },
    { href: "/exercises", label: pick(lang, "गतिविधियाँ", "कृती", "Exercises"), icon: "exercises", match: (p) => p.startsWith("/exercises") },
    { href: "/words", label: t("words", lang), icon: "words", match: (p) => p.startsWith("/words") },
    { href: "/progress", label: t("progress", lang), icon: "progress", match: (p) => p.startsWith("/progress") || p.startsWith("/practice/summary") },
    { href: "/report", label: pick(lang, "रिपोर्ट", "अहवाल", "Report"), icon: "report", match: (p) => p.startsWith("/report") },
  ];

  return (
    // On Home the header sits on the indigo band that carries the greeting and today's words.
    <div className={path === "/" ? "top-band on-home" : "top-band"}>
    <header className="top">
      <Link href="/" className="brand" aria-label="Shabd Saathi home">
        <Logo size={38} tile />
        <span className="brand-name">{lang === "en" ? "Shabd Saathi" : "शब्द साथी"}</span>
      </Link>
      {!ready && (
        // Still loading the profile: the tab bar's shape with placeholder labels, so it doesn't pop in later.
        <nav className="tabs" aria-hidden>
          {(["home", "exercises", "words", "progress", "report"] as const).map((icon) => (
            <span className="tab-sk" key={icon}>
              <span className="ic"><Icon name={icon} /></span>
              <span className="sk" style={{ width: 36, height: 9 }} />
            </span>
          ))}
        </nav>
      )}
      {profile && (
        <>
          <nav className="tabs" aria-label="Main">
            {tabs.map((tab) => (
              <Link key={tab.href} href={tab.href} aria-current={tab.match(path) ? "page" : undefined}>
                <span className="ic"><Icon name={tab.icon} /></span>
                <span className="lbl">{tab.label}</span>
              </Link>
            ))}
          </nav>
          <span className="top-actions">
            <Link href="/guide" className="help" aria-current={path === "/guide" ? "page" : undefined}>
              <span className="help-q" aria-hidden>?</span>
              <span>{pick(lang, "मदद", "मदत", "Help")}</span>
            </Link>
            <Link
              href="/settings"
              className="settings-btn"
              aria-label={pick(lang, "सेटिंग", "सेटिंग", "Settings")}
              aria-current={path === "/settings" ? "page" : undefined}
            >
              <Icon name="settings" />
            </Link>
          </span>
        </>
      )}
    </header>
    </div>
  );
}
