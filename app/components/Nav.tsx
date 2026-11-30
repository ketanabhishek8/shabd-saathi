"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useProfile } from "./useProfile";
import { Logo } from "./Logo";
import { pick, t } from "@/lib/i18n";

type IconName = "home" | "words" | "progress" | "report";

function Icon({ name }: { name: IconName }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
      {name === "home" && <path d="M3.5 10.5 12 4l8.5 6.5V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z" {...p} />}
      {name === "words" && (<><rect x="3.5" y="4" width="17" height="14" rx="2.5" {...p} /><circle cx="9" cy="9.5" r="1.8" {...p} /><path d="m20.5 15-4.5-4.5L7 18" {...p} /></>)}
      {name === "progress" && <path d="M4 19.5h16M7 16v-5M12 16V7M17 16v-8" {...p} />}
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
  if (path === "/setup" || (path.startsWith("/practice") && !path.startsWith("/practice/summary")) || path === "/check") return null;

  // Four places, each one tap away. On phones they sit at the bottom, where the thumb is.
  const tabs: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
    { href: "/", label: t("practice", lang), icon: "home", match: (p) => p === "/" },
    { href: "/words", label: t("words", lang), icon: "words", match: (p) => p.startsWith("/words") },
    { href: "/progress", label: t("progress", lang), icon: "progress", match: (p) => p.startsWith("/progress") || p.startsWith("/practice/summary") },
    { href: "/report", label: pick(lang, "रिपोर्ट", "अहवाल", "Report"), icon: "report", match: (p) => p.startsWith("/report") },
  ];

  const current = tabs.findIndex((tab) => tab.match(path));

  return (
    <header className="top">
      <Link href="/" className="brand" aria-label="Shabd Saathi home">
        <Logo size={38} />
        <span className="brand-name">{lang === "en" ? "Shabd Saathi" : "शब्द साथी"}</span>
      </Link>
      {!ready && (
        // Still loading the profile: the tab bar's shape with placeholder labels, so it doesn't pop in later.
        <nav className="tabs" aria-hidden>
          {(["home", "words", "progress", "report"] as const).map((icon) => (
            <span className="tab-sk" key={icon}>
              <span className="ic"><Icon name={icon} /></span>
              <span className="sk" style={{ width: 36, height: 9 }} />
            </span>
          ))}
        </nav>
      )}
      {profile && (
        <>
          <nav className="tabs" aria-label="Main" style={{ "--at": Math.max(0, current) } as React.CSSProperties}>
            {/* One terracotta tile that slides to the open tab. */}
            <span className="tab-glow" aria-hidden data-hidden={current < 0 || undefined} />
            {tabs.map((tab) => (
              <Link key={tab.href} href={tab.href} aria-current={tab.match(path) ? "page" : undefined}>
                <span className="ic"><Icon name={tab.icon} /></span>
                <span className="lbl">{tab.label}</span>
              </Link>
            ))}
          </nav>
          <Link href="/guide" className="help" aria-current={path === "/guide" ? "page" : undefined}>
            <span className="help-q" aria-hidden>?</span>
            <span>{pick(lang, "मदद", "मदत", "Help")}</span>
          </Link>
        </>
      )}
    </header>
  );
}
