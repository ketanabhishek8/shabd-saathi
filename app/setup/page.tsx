"use client";

import { t } from "@/lib/i18n";

import { useEffect, useState } from "react";
import { Logo } from "../components/Logo";
import { SetupForm, setupSteps } from "../components/SetupForm";
import type { Lang } from "@/lib/types";

export default function Setup() {
  const [lang, setLang] = useState<Lang>("hi");
  // The welcome screen passes the language the visitor already picked.
  useEffect(() => {
    const l = new URLSearchParams(location.search).get("lang");
    if (l === "hi" || l === "mr" || l === "en") setLang(l);
  }, []);
  // Read the page in the chosen language (screen readers pick their voice from this).
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const steps = setupSteps(lang);

  return (
    <main className="wrap setup">
      <header className="setup-hero">
        <Logo size={64} />
        <h1>{lang === "en" ? "Shabd Saathi" : "शब्द साथी"}</h1>
        <p>{t("tagline", lang)}</p>
      </header>

      <ol className="how">
        {steps.map((s, i) => (
          <li key={i}>
            <span className="num">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>

      <SetupForm lang={lang} setLang={setLang} />
    </main>
  );
}
