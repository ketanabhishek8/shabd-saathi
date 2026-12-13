"use client";

import Link from "next/link";
import { useProfile } from "../components/useProfile";
import { SpeakerIcon } from "../components/SpeakerIcon";
import { Skeleton } from "../components/Skeleton";
import { pick } from "@/lib/i18n";

/** All the ways to practise, in one place. */
export default function Exercises() {
  const { profile } = useProfile();
  if (!profile) return <Skeleton kind="form" />;
  const lang = profile.lang;
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  const items = [
    {
      href: "/practice",
      icon: (<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden><rect x="3.5" y="4" width="17" height="14" rx="2.5" {...p} /><circle cx="9" cy="9.5" r="1.8" {...p} /><path d="m20.5 15-4.5-4.5L7 18" {...p} /></svg>),
      title: pick(lang, "फ़ोटो देखकर बोलें", "फोटो पाहून बोला", "Name the picture"),
      about: pick(lang, "फ़ोटो दिखती है, मरीज़ शब्द बोलता है। न आए तो मदद कदम-दर-कदम: वाक्य, पहली आवाज़, पूरा शब्द।", "फोटो दिसतो, रुग्ण शब्द बोलतो. न आला तर मदत टप्प्याटप्प्याने: वाक्य, पहिला आवाज, पूर्ण शब्द.", "A photo appears and the patient says the word. If it doesn't come, help arrives in steps: a sentence, the first sound, the whole word."),
      tag: pick(lang, "बोलना", "बोलणं", "Speaking"),
    },
    {
      href: "/listen",
      icon: <SpeakerIcon size={26} />,
      title: pick(lang, "सुनकर पहचानें", "ऐकून ओळखा", "Listen and point"),
      about: pick(lang, "ऐप एक शब्द बोलता है; तीन फ़ोटो में से सही फ़ोटो छुएँ। यह समझ की जाँच है, बोलना नहीं पड़ता।", "अॅप एक शब्द बोलतो; तीन फोटोंपैकी योग्य फोटो स्पर्श करा. ही समजण्याची तपासणी आहे, बोलावं लागत नाही.", "The app says a word; touch the right picture out of three. It checks understanding and needs no speaking."),
      tag: pick(lang, "समझना", "समजणं", "Understanding"),
    },
  ];

  return (
    <main className="wrap stack">
      <h1>{pick(lang, "सभी अभ्यास", "सर्व सराव", "Exercises")}</h1>
      <nav className="more">
        {items.map((it) => (
          <Link key={it.href} href={it.href}>
            <span className="ic" aria-hidden>{it.icon}</span>
            <span>
              <b>{it.title}</b> <span className="chip">{it.tag}</span>
              <small style={{ display: "block", marginTop: 4 }}>{it.about}</small>
            </span>
            <span className="go" aria-hidden>›</span>
          </Link>
        ))}
      </nav>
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
