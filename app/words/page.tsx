"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useProfile } from "../components/useProfile";
import { Picture } from "../components/Picture";
import { allCards, allWords } from "@/lib/db";
import { LEVELS } from "@/lib/levels";
import {langTag,pick,t} from "@/lib/i18n";
import type { Card, Word } from "@/lib/types";

function WordsInner() {
  const { profile } = useProfile();
  const welcome = useSearchParams().get("welcome");
  const [words, setWords] = useState<Word[]>([]);
  const [cards, setCards] = useState<Map<string, Card>>(new Map());

  useEffect(() => {
    allWords().then((w) => setWords(w.sort((a, b) => a.level - b.level || Number(b.personal) - Number(a.personal) || a.createdAt - b.createdAt)));
    allCards().then(setCards);
  }, []);

  if (!profile) return <main className="wrap" />;
  const lang = profile.lang;

  return (
    <main className="wrap stack">
      {welcome && (
        <p className="note">
          {pick(
            lang,
            "अब घर के लोगों और रोज़ की चीज़ों की फ़ोटो जोड़िए। अभ्यास उन्हीं शब्दों पर सबसे ज़्यादा मदद करता है जो मरीज़ के लिए मायने रखते हैं।",
            "आता घरच्या लोकांचे आणि रोजच्या वस्तूंचे फोटो जोडा. सराव त्याच शब्दांवर सर्वात जास्त मदत करतो जे रुग्णासाठी महत्त्वाचे आहेत.",
            "Now add photos of family members and everyday things. Practice helps most with the words that matter to the patient.",
          )}
        </p>
      )}
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>{t("words", lang)}</h1>
        <Link className="btn primary" href="/words/edit">
          + {t("addWord", lang)}
        </Link>
      </div>
      {LEVELS.map((lv) => {
        const list = words.filter((w) => w.level === lv.id);
        if (!list.length) return null;
        return (
          <section key={lv.id} className="stack">
            <h2>
              {t("level", lang)} {lv.id} · {lv.name[lang]}
              {lv.id > profile.level && <span className="chip" style={{ marginLeft: 8 }}>🔒</span>}
            </h2>
            <div className="word-list">
              {list.map((w) => (
                <Link key={w.id} href={`/words/edit?id=${encodeURIComponent(w.id)}`} className="word-tile">
                  <div className="thumb">
                    {w.photo ? <Picture src={w.photo} alt={w.text} /> : <span style={{ fontSize: "1.6rem" }}>{w.text}</span>}
                  </div>
                  <div className="meta">
                    <b>{w.text}</b>
                    <div className="row" style={{ gap: 6 }}>
                      {w.personal && <span className="chip">{pick(lang, "अपना", "आपला", "own")}</span>}
                      {cards.has(w.id) && <span className="chip">box {cards.get(w.id)!.box}</span>}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}

export default function WordsPage() {
  return (
    <Suspense>
      <WordsInner />
    </Suspense>
  );
}
