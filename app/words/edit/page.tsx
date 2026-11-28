"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useProfile } from "../../components/useProfile";
import { Picture } from "../../components/Picture";
import { deleteWord, getWord, mediaUrl, putMedia, saveWord, uid } from "@/lib/db";
import { playUrl, recordClip, shrinkPhoto } from "@/lib/media";
import { LEVELS } from "@/lib/levels";
import {langTag,pick,t} from "@/lib/i18n";
import type { Word, WordKind } from "@/lib/types";

const CATEGORIES = ["family", "drink", "food", "health", "thing", "furniture", "bath", "fruit", "vegetable", "animal", "action", "place", "other"];

function EditInner() {
  const router = useRouter();
  const id = useSearchParams().get("id");
  const { profile } = useProfile();
  const [word, setWord] = useState<Word | null>(null);
  const [photoKey, setPhotoKey] = useState<string | undefined>();
  const [audioKey, setAudioKey] = useState<string | undefined>();
  const [recording, setRecording] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (id) {
      getWord(id).then((w) => {
        if (!w) return;
        setWord(w);
        setPhotoKey(w.photo);
        setAudioKey(w.audio);
      });
    } else {
      setWord({
        id: uid(), text: "", variants: [], sentence: "", level: 1, kind: "noun",
        category: "family", personal: true, createdAt: Date.now(),
      });
    }
  }, [id]);

  if (!profile || !word) return <main className="wrap" />;
  const lang = profile.lang;
  const set = (patch: Partial<Word>) => setWord({ ...word, ...patch });

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      setPhotoKey(await putMedia(await shrinkPhoto(file)));
    } catch {
      setError(pick(lang, "फ़ोटो नहीं पढ़ पाए।", "फोटो वाचता आला नाही.", "Couldn't read the photo."));
    }
    setBusy(false);
  }

  async function toggleRecord() {
    if (recording) {
      stopRef.current?.();
      return;
    }
    try {
      const { stop, result } = await recordClip();
      stopRef.current = stop;
      setRecording(true);
      const blob = await result;
      setRecording(false);
      setAudioKey(await putMedia(blob));
    } catch {
      setRecording(false);
      setError(pick(lang, "माइक इस्तेमाल नहीं हो पाया।", "माईक वापरता आला नाही.", "Couldn't use the microphone."));
    }
  }

  async function play() {
    const url = await mediaUrl(audioKey);
    if (url) await playUrl(url);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!word || !word.text.trim()) return;
    let sentence = word.sentence.trim();
    if (sentence && !sentence.includes("___")) sentence = sentence.includes(word.text) ? sentence.replace(word.text, "___") : `${sentence} ___`;
    await saveWord({ ...word, text: word.text.trim(), sentence, photo: photoKey, audio: audioKey });
    router.push("/words");
  }

  async function remove() {
    if (!word || !confirm(pick(lang, "यह शब्द हटाना है?", "हा शब्द काढायचा?", "Delete this word?"))) return;
    await deleteWord(word.id);
    router.push("/words");
  }

  return (
    <main className="wrap">
      <form className="card stack" onSubmit={save}>
        <h1>{id ? word.text : t("addWord", lang)}</h1>

        <div>
          <span className="label" style={{ fontWeight: 600, display: "block", marginBottom: 6 }}>{t("photo", lang)}</span>
          <div className="picture starter" style={{ maxHeight: 260 }}>
            {photoKey ? <Picture src={photoKey} alt={word.text} /> : <span className="muted">📷</span>}
          </div>
          <label className="btn" style={{ marginTop: 10, fontWeight: 400 }}>
            {pick(lang, "फ़ोटो लें / चुनें", "फोटो घ्या / निवडा", "Take / choose a photo")}
            <input type="file" accept="image/*" capture="environment" onChange={onPhoto} hidden />
          </label>
          {word.kind === "category" && <p className="muted">{pick(lang, "श्रेणी वाले सवाल में फ़ोटो की ज़रूरत नहीं।", "गट-प्रश्नाला फोटो लागत नाही.", "Category questions don't need a photo.")}</p>}
        </div>

        <div>
          <label htmlFor="text">{t("word", lang)}</label>
          <input id="text" value={word.text} onChange={(e) => set({ text: e.target.value })} required lang={lang} placeholder={pick(lang, "जैसे: दादाजी, चाय", "उदा. आजोबा, चहा", "e.g. Grandpa, tea")} />
        </div>
        <div>
          <label htmlFor="variants">{t("variants", lang)}</label>
          <input id="variants" value={word.variants.join(", ")} onChange={(e) => set({ variants: e.target.value.split(/[,،]/).map((v) => v.trim()).filter(Boolean) })} placeholder={pick(lang, "जैसे: चहा, chai", "उदा. चाय, chai", "e.g. chai, cuppa")} />
        </div>
        <div>
          <label htmlFor="sentence">{t("sentence", lang)}</label>
          <input id="sentence" value={word.sentence} onChange={(e) => set({ sentence: e.target.value })} placeholder={pick(lang, "सुबह गरम ___ पीते हैं", "सकाळी गरम ___ घेतात", "In the morning we drink hot ___")} />
        </div>

        <div className="row">
          <div style={{ flex: 1, minWidth: 140 }}>
            <label htmlFor="level">{t("level", lang)}</label>
            <select id="level" value={word.level} onChange={(e) => set({ level: Number(e.target.value) })}>
              {LEVELS.map((l) => (
                <option key={l.id} value={l.id}>{l.id} · {l.name[lang]}</option>
              ))}
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 140 }}>
            <label htmlFor="kind">{pick(lang, "प्रकार", "प्रकार", "Type")}</label>
            <select id="kind" value={word.kind} onChange={(e) => set({ kind: e.target.value as WordKind })}>
              <option value="noun">{pick(lang, "चीज़ / व्यक्ति", "वस्तू / व्यक्ती", "Thing / person")}</option>
              <option value="verb">{pick(lang, "काम (क्रिया)", "क्रिया", "Action (verb)")}</option>
              <option value="category">{pick(lang, "श्रेणी", "गट", "Category")}</option>
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 140 }}>
            <label htmlFor="cat">{pick(lang, "समूह", "गट", "Group")}</label>
            <select id="cat" value={word.category} onChange={(e) => set({ category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <span style={{ fontWeight: 600, display: "block", marginBottom: 6 }}>{t("recordWord", lang)}</span>
          <div className="row">
            <button type="button" className={recording ? "miss" : ""} onClick={toggleRecord}>
              {recording ? `■ ${t("recording", lang)}` : "● REC"}
            </button>
            {audioKey && !recording && <button type="button" onClick={play}>▶</button>}
          </div>
          <p className="muted">{pick(lang, "जाना-पहचाना आवाज़ मरीज़ की ज़्यादा मदद करता है। 3 सेकंड में अपने-आप रुकता है।", "ओळखीचा आवाज रुग्णाला जास्त मदत करतो. 3 सेकंदात आपोआप थांबतं.", "A familiar voice helps the patient more. It stops by itself after 3 seconds.")}</p>
        </div>

        {error && <p className="alert">{error}</p>}
        <div className="row">
          <button className="primary" disabled={busy || recording || !word.text.trim()}>{t("save", lang)}</button>
          {id && <button type="button" className="ghost" onClick={remove}>{t("delete", lang)}</button>}
        </div>
      </form>
    </main>
  );
}

export default function EditWord() {
  return (
    <Suspense>
      <EditInner />
    </Suspense>
  );
}
