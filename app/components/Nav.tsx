"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useProfile } from "./useProfile";
import { t } from "@/lib/i18n";

export function Nav() {
  const path = usePathname();
  const { profile } = useProfile(path);
  if (path.startsWith("/practice") && !path.startsWith("/practice/summary")) return null;
  const lang = profile?.lang ?? "hi";
  // Let CSS pick script-specific fonts (Marathi letterforms) for the chosen language.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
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
