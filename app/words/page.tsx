"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useProfile } from "../components/useProfile";
import { Picture } from "../components/Picture";
import { allCards, allWords } from "@/lib/db";
import { LEVELS } from "@/lib/levels";
import { pick, t } from "@/lib/i18n";
import type { Card, Word } from "@/lib/types";
import { Skeleton } from "../components/Skeleton";

function WordsInner() {
  const { profile } = useProfile();
  const [words, setWords] = useState<Word[]>([]);
  const [cards, setCards] = useState<Map<string, Card>>(new Map());

  useEffect(() => {
    allWords().then((w) => setWords(w.sort((a, b) => a.level - b.level || Number(b.personal) - Number(a.personal) || a.createdAt - b.createdAt)));
    allCards().then(setCards);
  }, []);

  if (!profile) return <Skeleton kind="list" />;
  const lang = profile.lang;

  const practising = words.filter((w) => cards.has(w.id)).length;

  return (
    <main className="wrap words-page">
      <div className="words-head">
        <div>
          <h1>{t("words", lang)}</h1>
          <p>{pick(lang, `${words.length} शब्द, ${practising} अभ्यास में`, `${words.length} शब्द, ${practising} सरावात`, `${words.length} words, ${practising} in practice`)}</p>
        </div>
        <Link className="btn primary" href="/words/edit">
          + {t("addWord", lang)}
        </Link>
      </div>
      {practising > 0 && (
        <p className="legend">
          <i aria-hidden />
          {pick(lang, "पीला बिंदु: अभी अभ्यास में", "पिवळा ठिपका: सध्या सरावात", "Yellow dot: in practice now")}
        </p>
      )}
      {LEVELS.map((lv) => {
        const list = words.filter((w) => w.level === lv.id);
        if (!list.length) return null;
        const locked = lv.id > profile.level;
        return (
          <section key={lv.id} className={locked ? "lv locked" : "lv"}>
            <div className="rekha lv-head">
              <span className="n">{lv.id}</span>
              <span>
                <h2>{lv.name[lang]}</h2>
                <small>
                  {lv.about[lang]}
                  {locked && pick(lang, `। स्तर ${lv.id - 1} के बाद खुलेगा`, `. पातळी ${lv.id - 1} नंतर उघडेल`, `. Opens after level ${lv.id - 1}`)}
                </small>
              </span>
            </div>
            <div className="tiles">
              {list.map((w) => (
                <Link key={w.id} href={`/words/edit?id=${encodeURIComponent(w.id)}`}>
                  <span className={w.photo ? "pic" : "pic own"}>
                    {w.photo ? <Picture src={w.photo} alt="" /> : w.kind === "category" ? "?" : [...w.text][0]}
                  </span>
                  {cards.has(w.id) && <span className="on" title={pick(lang, "अभ्यास में", "सरावात", "in practice")} />}
                  <b>{w.text}</b>
                  {w.personal && <small>{pick(lang, "अपना", "आपला", "own")}</small>}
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
