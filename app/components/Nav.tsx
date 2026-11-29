"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useProfile } from "./useProfile";
import { t } from "@/lib/i18n";

export function Nav() {
  const path = usePathname();
  const { profile } = useProfile(path);
  const lang = profile?.lang ?? "hi";
  // Keep the page language right for screen readers and fonts.
  // (All hooks must run before the early return below.)
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  if (path === "/setup" || (path.startsWith("/practice") && !path.startsWith("/practice/summary")) || path === "/check") return null;
  const links = [
    { href: "/", label: t("practice", lang) },
    { href: "/words", label: t("words", lang) },
    { href: "/progress", label: t("progress", lang) },
  ];
  return (
    <header className="top">
      <Link href="/" className="brand" aria-label="Shabd Saathi home">
        <span className="brand-mark" aria-hidden>
          <span><i /><i /><i /></span>
        </span>
        <span className="brand-name">{lang === "en" ? "Shabd Saathi" : "शब्द साथी"}</span>
      </Link>
      {profile && (
        <nav className="nav" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
