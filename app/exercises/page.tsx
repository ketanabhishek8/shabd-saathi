"use client";

import Link from "next/link";
import { useProfile } from "../components/useProfile";
import { ListenArt, NameArt } from "../components/ExerciseArt";
import { Skeleton } from "../components/Skeleton";
import { pick } from "@/lib/i18n";

/** All the ways to practise, as picture tiles. */
export default function Exercises() {
  const { profile } = useProfile();
  if (!profile) return <Skeleton kind="form" />;
  const lang = profile.lang;

  const items = [
    {
      href: "/practice",
      art: <NameArt />,
      title: pick(lang, "फ़ोटो देखकर बोलें", "फोटो पाहून बोला", "Name the picture"),
      tag: pick(lang, "बोलना", "बोलणं", "Speaking"),
      about: pick(lang, "फ़ोटो दिखती है, मरीज़ शब्द बोलता है। न आए तो मदद कदम-दर-कदम: वाक्य, पहली आवाज़, पूरा शब्द।", "फोटो दिसतो, रुग्ण शब्द बोलतो. न आला तर मदत टप्प्याटप्प्याने: वाक्य, पहिला आवाज, पूर्ण शब्द.", "A photo appears and the patient says the word. If it doesn't come, help arrives in steps: a sentence, the first sound, the whole word."),
      go: pick(lang, "शुरू करें", "सुरू करा", "Start"),
    },
    {
      href: "/listen",
      art: <ListenArt />,
      title: pick(lang, "सुनकर पहचानें", "ऐकून ओळखा", "Listen and point"),
      tag: pick(lang, "समझना", "समजणं", "Understanding"),
      about: pick(lang, "ऐप एक शब्द बोलता है; तीन फ़ोटो में से सही फ़ोटो छुएँ। यह समझ की जाँच है, बोलना नहीं पड़ता।", "अॅप एक शब्द बोलतो; तीन फोटोंपैकी योग्य फोटो स्पर्श करा. ही समजण्याची तपासणी आहे, बोलावं लागत नाही.", "The app says a word; touch the right picture out of three. It checks understanding and needs no speaking."),
      go: pick(lang, "शुरू करें", "सुरू करा", "Start"),
    },
  ];

  return (
    <main className="wrap stack">
      <h1>{pick(lang, "गतिविधियाँ", "कृती", "Exercises")}</h1>
      <div className="ex-grid">
        {items.map((it) => (
          <Link key={it.href} href={it.href} className="ex-tile">
            <div className="ex-pic">{it.art}</div>
            <div className="ex-body">
              <div className="ex-head">
                <b>{it.title}</b>
                <span className="chip">{it.tag}</span>
              </div>
              <p className="muted">{it.about}</p>
              <span className="ex-go">{it.go} <span aria-hidden>›</span></span>
            </div>
          </Link>
        ))}
      </div>
      <p className="muted">
        {pick(
          lang,
          "दोनों बारी-बारी से करना अच्छा है: बोलना और समझना अलग-अलग कौशल हैं।",
          "दोन्ही आलटून पालटून करणं चांगलं: बोलणं आणि समजणं हे वेगळे कौशल्य आहेत.",
          "It helps to do both: speaking and understanding are different skills.",
        )}
      </p>
    </main>
  );
}
