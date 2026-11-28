"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProfile } from "./useProfile";
import { t } from "@/lib/i18n";

export function Nav() {
  const path = usePathname();
  const { profile } = useProfile(path);
  if (path.startsWith("/practice") && !path.startsWith("/practice/summary")) return null;
  const lang = profile?.lang ?? "hi";
  const links = [
    { href: "/", label: t("practice", lang) },
    { href: "/words", label: t("words", lang) },
    { href: "/progress", label: t("progress", lang) },
  ];
  return (
    <header className="top">
      <Link href="/" className="brand">
        शब्द <span>साथी</span>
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
