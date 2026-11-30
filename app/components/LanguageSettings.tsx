"use client";

import { useState } from "react";
import { switchLanguage } from "@/lib/db";
import { pick } from "@/lib/i18n";
import type { Lang, Profile } from "@/lib/types";

const NAMES: Record<Lang, string> = { hi: "हिंदी", mr: "मराठी", en: "English" };
const GLYPH: Record<Lang, string> = { hi: "अ", mr: "ळ", en: "Aa" };

/**
 * Main language (app text, voice, the language the mic listens in, built-in words)
 * and other languages whose answers also count, for people who mix languages.
 */
export function LanguageSettings({ profile, onSaved }: { profile: Profile; onSaved: (p: Profile) => void }) {
  const [main, setMain] = useState<Lang>(profile.lang);
  const [also, setAlso] = useState<Lang[]>(profile.alsoAccept ?? []);
  const [saved, setSaved] = useState(false);
  const lang = profile.lang;
  const changed = main !== profile.lang || [...also].sort().join() !== [...(profile.alsoAccept ?? [])].sort().join();

  async function save() {
    const next = await switchLanguage(profile, main, also);
    onSaved(next);
    setSaved(true);
    // Menu, footer and page language all follow the profile: redraw everything in the new language.
    if (next.lang !== profile.lang) location.reload();
  }

  return (
    <div className="stack lang-settings">
      <fieldset className="field">
        <legend>{pick(lang, "मुख्य भाषा", "मुख्य भाषा", "Main language")}</legend>
        <div className="lang-options">
          {(["hi", "mr", "en"] as const).map((l) => (
            <button type="button" key={l} className="lang-option" aria-pressed={main === l} onClick={() => { setMain(l); setSaved(false); }}>
              <span className="glyph" aria-hidden>{GLYPH[l]}</span>
              <span>{NAMES[l]}</span>
            </button>
          ))}
        </div>
        <small>
          {pick(
            lang,
            "ऐप के शब्द, आवाज़, माइक किस भाषा में सुने, और शुरुआती शब्द इसी भाषा में होंगे। प्रगति वैसी ही रहेगी। आपके अपने शब्द नहीं बदलेंगे।",
            "ॲपचे शब्द, आवाज, माइक कोणत्या भाषेत ऐकेल, आणि सुरुवातीचे शब्द याच भाषेत असतील. प्रगती तशीच राहील. तुमचे स्वतःचे शब्द बदलणार नाहीत.",
            "App text, the voice, the language the mic listens in, and the starter words follow this. Progress stays. Your own words don't change.",
          )}
        </small>
      </fieldset>

      <fieldset className="field">
        <legend>{pick(lang, "इन भाषाओं में जवाब भी सही मानें", "या भाषांमधली उत्तरंही बरोबर माना", "Also accept answers in")}</legend>
        {(["hi", "mr", "en"] as const)
          .filter((l) => l !== main)
          .map((l) => (
            <label key={l} className="check-row">
              <input
                type="checkbox"
                checked={also.includes(l)}
                onChange={(e) => {
                  setAlso(e.target.checked ? [...also, l] : also.filter((x) => x !== l));
                  setSaved(false);
                }}
              />
              <span>
                <b>{NAMES[l]}</b>
                <small>
                  {pick(
                    lang,
                    "जो मरीज़ कई भाषाएँ बोलते हैं: जैसे चाय की जगह \"tea\" भी सही।",
                    "जे रुग्ण अनेक भाषा बोलतात: उदा. चहाऐवजी \"tea\" सुद्धा बरोबर.",
                    "For people who mix languages: e.g. \"चाय\" counts as well as \"tea\".",
                  )}
                </small>
              </span>
            </label>
          ))}
      </fieldset>

      <button className="primary" onClick={save} disabled={!changed}>
        {pick(lang, "भाषा सहेजें", "भाषा जतन करा", "Save language")}
      </button>
      {saved && !changed && <p className="voice-msg">✓ {pick(main, "सहेज लिया", "जतन केलं", "Saved")}</p>}
    </div>
  );
}
