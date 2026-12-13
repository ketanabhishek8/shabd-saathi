"use client";

import { useProfile } from "../components/useProfile";
import { LanguageSettings } from "../components/LanguageSettings";
import { NameSettings } from "../components/NameSettings";
import { LevelSettings } from "../components/LevelSettings";
import { wipeAll } from "@/lib/db";
import { pick } from "@/lib/i18n";
import { Skeleton } from "../components/Skeleton";

/** The carer's settings: the patient's name, the language, and erasing everything. */
export default function Settings() {
  const { profile, setProfile } = useProfile();
  if (!profile) return <Skeleton kind="form" />;
  const lang = profile.lang;

  async function startOver() {
    if (!confirm(pick(lang, "इस फ़ोन का सारा डेटा हमेशा के लिए मिटाना है?", "या फोनवरचा सगळा डेटा कायमचा पुसायचा?", "Erase all data on this phone for good?"))) return;
    await wipeAll();
    location.href = "/welcome";
  }

  return (
    <main className="wrap stack">
      <h1>{pick(lang, "सेटिंग", "सेटिंग", "Settings")}</h1>
      <section className="card stack">
        <NameSettings profile={profile} onSaved={setProfile} />
      </section>
      <section className="card stack">
        <LanguageSettings profile={profile} onSaved={setProfile} />
        <p className="muted">
          {pick(
            lang,
            "आवाज़ पहचान ब्राउज़र की अपनी है (Chrome में जहाँ हो सके, फ़ोन पर ही)।",
            "आवाज ओळख ब्राउझरची स्वतःची आहे (Chrome मध्ये जमेल तिथे फोनवरच).",
            "Speech recognition is the browser's own (on the phone itself where Chrome supports it).",
          )}
        </p>
      </section>
      <section className="card stack">
        <LevelSettings profile={profile} onSaved={setProfile} />
      </section>
      <section className="card stack">
        <h2>{pick(lang, "सारा डेटा मिटाएँ", "सगळा डेटा पुसा", "Erase all data")}</h2>
        <p className="muted">
          {pick(
            lang,
            "शब्द, फ़ोटो और सारे अभ्यास इसी फ़ोन पर रखे हैं। मिटाने के बाद वापस नहीं आएँगे।",
            "शब्द, फोटो आणि सगळे सराव याच फोनवर आहेत. पुसल्यानंतर परत येणार नाहीत.",
            "Words, photos and all practice are kept on this phone only. Once erased they can't be brought back.",
          )}
        </p>
        <button className="ghost" onClick={startOver}>{pick(lang, "सब मिटाकर नए सिरे से शुरू करें", "सगळं पुसून नव्याने सुरू करा", "Erase everything and start over")}</button>
      </section>
    </main>
  );
}
