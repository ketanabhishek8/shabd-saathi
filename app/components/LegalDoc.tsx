"use client";

import { useEffect, useState } from "react";
import { useProfile } from "./useProfile";
import { CONTACT_URL, POLICY_DATE, type Section } from "@/lib/legal";
import { langTag, pick } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

const LANGS: { id: Lang; label: string }[] = [
  { id: "hi", label: "हिंदी" },
  { id: "mr", label: "मराठी" },
  { id: "en", label: "English" },
];

/** A short policy page in the family's language, with a switch for the other two. */
export function LegalDoc({ title, sections }: { title: Record<Lang, string>; sections: Section[] }) {
  const { profile, ready } = useProfile();
  const [lang, setLang] = useState<Lang>("hi");
  useEffect(() => {
    if (ready && profile) setLang(profile.lang);
  }, [ready, profile]);

  return (
    <main className="wrap stack legal" lang={langTag(lang)}>
      <div className="lang-switch" role="group" aria-label="Language">
        {LANGS.map((l) => (
          <button key={l.id} type="button" aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>
            {l.label}
          </button>
        ))}
      </div>
      <h1>{title[lang]}</h1>
      <p className="muted">{pick(lang, "अद्यतन:", "अद्ययावत:", "Updated:")} {POLICY_DATE[lang]}</p>
      {sections.map((s) => (
        <section key={s.id} id={s.id} className="stack">
          <h2>{s.title[lang]}</h2>
          <p>{s.body[lang]}</p>
        </section>
      ))}
      <p>
        {pick(lang, "सवाल हों तो: ", "प्रश्न असल्यास: ", "Questions: ")}
        <a href={CONTACT_URL} rel="noopener noreferrer" target="_blank">
          {pick(lang, "GitHub पर लिखें", "GitHub वर लिहा", "write to us on GitHub")}
        </a>
      </p>
    </main>
  );
}
