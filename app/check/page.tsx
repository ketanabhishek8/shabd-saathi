"use client";

// Naming check: the same words every time, one try each, no cues and no
// right/wrong feedback. This is how naming therapy measures change, so the
// results can be compared fairly over weeks (see lib/probes.ts).

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "../components/useProfile";
import { Picture } from "../components/Picture";
import { allCards, allProbes, allSessions, allWords, getMeta, saveProbes, setMeta, uid } from "@/lib/db";
import { chooseProbeSet, type ProbeSet } from "@/lib/probes";
import { matchUtterance } from "@/lib/match";
import { withOtherLanguages } from "@/lib/starter";
import { pickEngine, type Engine } from "@/lib/stt";
import { speak, untilQuiet, warmVoice } from "@/lib/media";
import { askThenListen } from "@/lib/turns";
import { DEFAULT_WAIT } from "@/lib/guide";
import { pick, t } from "@/lib/i18n";
import type { ProbeResult, Word } from "@/lib/types";
import { HeardLine } from "../components/HeardLine";
import { Skeleton } from "../components/Skeleton";

interface Item {
  word: Word;
  control: boolean;
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function Check() {
  const router = useRouter();
  const { profile, ready } = useProfile();
  const [items, setItems] = useState<Item[] | null>(null);
  const [round, setRound] = useState(0);
  const [baseline, setBaseline] = useState(true);
  const [index, setIndex] = useState(-1); // -1 = intro, items.length = done
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [heardSettled, setHeardSettled] = useState(false);
  const [notice, setNotice] = useState(false);
  const engine = useRef<Engine | null>(null);
  const results = useRef<ProbeResult[]>([]);
  const decided = useRef(-1);
  const waitMs = useRef(DEFAULT_WAIT * 1000);

  useEffect(() => {
    if (ready && !profile) router.replace("/welcome");
    if (!profile) return;
    warmVoice();
    (async () => {
      const [words, cards, probes, sessions, saved, used, wait] = await Promise.all([
        allWords(),
        allCards(),
        allProbes(),
        allSessions(),
        getMeta<ProbeSet>("probeSet"),
        getMeta<string[]>("usedProbes"),
        getMeta<number>("waitSeconds"),
      ]);
      if (wait) waitMs.current = wait * 1000;
      let set = saved;
      if (!set) {
        set = chooseProbeSet(words, cards, profile.level, new Set(used ?? []));
        await setMeta("probeSet", set);
        // Control words must never be practised.
        await setMeta("usedProbes", [...new Set([...(used ?? []), ...set.control])]);
      }
      const byId = new Map(words.map((w) => [w.id, w]));
      const list: Item[] = [
        ...set.trained.map((id) => ({ id, control: false })),
        ...set.control.map((id) => ({ id, control: true })),
      ]
        .filter((x) => byId.has(x.id))
        .map((x) => ({ word: byId.get(x.id)!, control: x.control }));
      setItems(shuffle(list));
      setRound(probes.length ? Math.max(...probes.map((p) => p.round)) + 1 : 0);
      setBaseline(sessions.length === 0);
    })();
  }, [ready, profile, router]);

  const lang = profile?.lang ?? "hi";
  const item = items && index >= 0 ? items[index] : undefined;

  function record(correct: boolean, source: "speech" | "carer", heard?: string) {
    if (!item || decided.current === index) return;
    decided.current = index;
    engine.current?.cancel();
    results.current.push({ id: uid(), round, wordId: item.word.id, control: item.control, correct, heard, source, at: Date.now() });
    // No feedback: move on quietly.
    setTimeout(() => setIndex((i) => i + 1), 400);
  }

  // Listen once per word.
  useEffect(() => {
    if (!item || !engine.current) return;
    let live = true;
    let heardText = "";
    setHeard("");
    setHeardSettled(false);
    const eng = engine.current;
    // Ask, then open the mic only after the app stops talking, so it can't hear its own voice.
    askThenListen(
      eng,
      {
        quiet: untilQuiet,
        ask: () => speak(item.word.kind === "verb" ? t("whatAction", lang) : t("whatIsThis", lang), lang),
        live: () => live,
        onReady: () => eng.kind !== "none" && setListening(true),
      },
      {
        lang,
        windowMs: waitMs.current,
        onHeard: (alts, final) => {
          heardText = alts[0] ?? heardText;
          if (live) {
            setHeard(heardText);
            setHeardSettled(final);
          }
          const r = matchUtterance(alts, withOtherLanguages(item.word, profile?.alsoAccept));
          if (r.verdict === "match") {
            if (live) {
              setHeard(r.heard);
              setHeardSettled(true);
            }
            record(true, "speech", r.heard);
            return true;
          }
          if (final) {
            record(false, "speech", heardText);
            return true;
          }
          return false;
        },
      },
    ).then((end) => {
      if (!live || eng.kind === "none" || end === "cancelled") return;
      setListening(false);
      if (end === "silence") record(false, "speech", heardText || undefined);
      if (end === "denied" || end === "error") {
        setNotice(true);
        engine.current = { kind: "none", listen: async () => "denied", cancel() {} };
      }
    });
    return () => {
      live = false;
      engine.current?.cancel();
      setListening(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Save when finished.
  useEffect(() => {
    if (items && index === items.length && results.current.length) saveProbes(results.current);
  }, [index, items]);

  async function begin() {
    engine.current = await pickEngine();
    if (engine.current.kind === "none") setNotice(true);
    setIndex(0);
  }

  if (!profile || !items) return <Skeleton kind="practice" />;

  if (!items.length) {
    return (
      <main className="wrap stack" style={{ paddingTop: 20 }}>
        <p className="note">{pick(lang, "जाँच के लिए पहले कुछ शब्द जोड़िए।", "तपासणीसाठी आधी काही शब्द जोडा.", "Add some words first.")}</p>
        <Link className="btn" href="/words">{t("words", lang)}</Link>
      </main>
    );
  }

  if (index === -1) {
    return (
      <main className="practice">
        <div className="start-screen">
          <h1>{pick(lang, "शब्द-जाँच", "शब्द-तपासणी", "Naming check")}</h1>
          <p>
            {baseline
              ? pick(
                  lang,
                  `अभ्यास शुरू करने से पहले, ${items.length} शब्द एक-एक बार बिना मदद के। इससे बाद में साफ़ पता चलेगा कि अभ्यास से कितना फ़र्क पड़ा।`,
                  `सराव सुरू करण्यापूर्वी, ${items.length} शब्द एकेकदा मदतीशिवाय. यामुळे नंतर स्पष्ट कळेल की सरावाने किती फरक पडला.`,
                  `Before practice starts: ${items.length} words, one try each, no help. Later checks use the same words, so you can see what practice changed.`,
                )
              : pick(
                  lang,
                  `हफ़्ते की जाँच: वही ${items.length} शब्द, एक-एक बार बिना मदद के।`,
                  `आठवड्याची तपासणी: तेच ${items.length} शब्द, एकेकदा मदतीशिवाय.`,
                  `Weekly check: the same ${items.length} words, one try each, no help.`,
                )}
          </p>
          <p className="muted">
            {pick(
              lang,
              "इस बार ऐप मदद नहीं देगा और सही/गलत नहीं बताएगा। यह सामान्य है। आप भी शब्द मत बताइए।",
              "या वेळी ॲप मदत देणार नाही आणि बरोबर/चूक सांगणार नाही. हे सामान्य आहे. तुम्हीही शब्द सांगू नका.",
              "This time the app gives no hints and doesn't say right or wrong. That's normal. Please don't say the word for them either.",
            )}
          </p>
          <button className="primary big" onClick={begin}>{pick(lang, "जाँच शुरू करें", "तपासणी सुरू करा", "Start the check")}</button>
          <button className="ghost" onClick={() => router.push("/")}>{pick(lang, "बाद में", "नंतर", "Later")}</button>
        </div>
      </main>
    );
  }

  if (index >= items.length) {
    return (
      <main className="wrap stack" style={{ paddingTop: 30 }}>
        <h1>{pick(lang, "जाँच सहेज ली गई", "तपासणी जतन केली", "Check saved")}</h1>
        <p>
          {pick(
            lang,
            "धन्यवाद। नतीजे प्रगति पेज और थेरेपिस्ट रिपोर्ट में हैं। एक हफ़्ते बाद यही जाँच फिर होगी।",
            "धन्यवाद. निकाल प्रगती पान आणि थेरपिस्ट अहवालात आहेत. एका आठवड्यानंतर हीच तपासणी परत होईल.",
            "Thank you. The results are on the Progress page and in the therapist report. The same check comes back in a week.",
          )}
        </p>
        <Link className="btn primary big" href={baseline ? "/practice" : "/progress"}>
          {baseline ? t("start", lang) : t("progress", lang)}
        </Link>
      </main>
    );
  }

  return (
    <main className="practice">
      <div className="practice-top">
        <div className="segs" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={index}>
          {items.map((_, i) => <i key={i} className={i < index ? "d" : i === index ? "c" : ""} />)}
        </div>
        <small>{index + 1} / {items.length}</small>
      </div>
      <div className="stage" aria-live="polite">
        <div className={`deck${index === items.length - 1 ? " last one" : index === items.length - 2 ? " last" : ""}`}>
          <div className="deck-card">
            <div className="photo">{item!.word.photo ? <Picture src={item!.word.photo} alt="" /> : <span className="ph">?</span>}</div>
            <p className="prompt">{item!.word.kind === "verb" ? t("whatAction", lang) : t("whatIsThis", lang)}</p>
          </div>
        </div>
        <div className="voice">
          <span className={`voice-line${listening ? "" : " idle"}`} aria-hidden />
          <span>{listening ? t("listening", lang) : ""}</span>
        </div>
        {notice && <p className="note">{t("carerOnly", lang)}</p>}
      </div>
      <footer className="carer-zone no-print">
        <div className="who">
          <span>{pick(lang, "देखभाल करने वाले के लिए: बिना मदद, सिर्फ़ दर्ज कीजिए", "काळजी घेणाऱ्यांसाठी: मदत न करता फक्त नोंदवा", "For the carer: no help, just record it")}</span>
          <button
            onClick={() => {
              if (confirm(pick(lang, "जाँच बीच में रोकें? अभी तक के जवाब सहेजे नहीं जाएँगे।", "तपासणी मध्येच थांबवायची? आतापर्यंतची उत्तरे जतन होणार नाहीत.", "Stop the check? Answers so far won't be saved."))) router.push("/");
            }}
          >
            {pick(lang, "रोकें", "थांबवा", "Stop")}
          </button>
        </div>
        <HeardLine text={heard} settled={heardSettled} lang={lang} />
        <div className="carer-buttons" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <button className="ok" onClick={() => record(true, "carer")}>✓ {t("correct", lang)}</button>
          <button className="miss" onClick={() => record(false, "carer")}>✗ {pick(lang, "नहीं बोल पाए", "बोलता आलं नाही", "Not said")}</button>
        </div>
      </footer>
    </main>
  );
}
