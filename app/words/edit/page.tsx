"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useProfile } from "../../components/useProfile";
import { Picture } from "../../components/Picture";
import { deleteWord, getMeta, getWord, mediaUrl, putMedia, saveWord, uid } from "@/lib/db";
import { playUrl, recordClip, shrinkPhoto, untilQuiet } from "@/lib/media";
import { blankWord, cleanDictation } from "@/lib/match";
import { hasWebSpeech, pickEngine, wisprAvailable, type Engine } from "@/lib/stt";
import { dictate } from "@/lib/turns";
import { LEVELS } from "@/lib/levels";
import { pick, t } from "@/lib/i18n";
import type { Word, WordKind } from "@/lib/types";
import { Skeleton } from "../../components/Skeleton";

// Groups are used to spot "related word" mistakes (saying milk for tea).
const CATEGORIES: Record<string, [string, string, string]> = {
  family: ["परिवार", "कुटुंब", "Family"],
  drink: ["पीने की चीज़", "पेय", "Drink"],
  food: ["खाना", "अन्न", "Food"],
  health: ["सेहत / दवा", "आरोग्य / औषध", "Health"],
  thing: ["घर की चीज़", "घरातली वस्तू", "Household thing"],
  furniture: ["फ़र्नीचर", "फर्निचर", "Furniture"],
  bath: ["नहाना / सफ़ाई", "आंघोळ / स्वच्छता", "Bath and cleaning"],
  fruit: ["फल", "फळ", "Fruit"],
  vegetable: ["सब्ज़ी", "भाजी", "Vegetable"],
  animal: ["जानवर", "प्राणी", "Animal"],
  action: ["काम", "क्रिया", "Action"],
  place: ["जगह", "ठिकाण", "Place"],
  other: ["अन्य", "इतर", "Other"],
};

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
  // Filling the form by voice: which field is listening, and what to tell the carer.
  const [voice, setVoice] = useState<"idle" | "text" | "sentence">("idle");
  const [voiceMsg, setVoiceMsg] = useState("");
  const [voiceOk, setVoiceOk] = useState(false);
  const engineRef = useRef<Engine | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    if (hasWebSpeech()) setVoiceOk(true);
    else wisprAvailable().then((ok) => mounted.current && setVoiceOk(ok));
    return () => {
      mounted.current = false;
      engineRef.current?.cancel();
    };
  }, []);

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

  if (!profile || !word) return <Skeleton kind="form" />;
  const lang = profile.lang;
  const set = (patch: Partial<Word>) => setWord({ ...word, ...patch });

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 25_000_000) {
      setError(pick(lang, "कृपया 25 MB से छोटी फ़ोटो चुनें।", "कृपया 25 MB पेक्षा लहान फोटो निवडा.", "Please choose a photo under 25 MB."));
      return;
    }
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

  const voiceText = {
    text: pick(lang, "अब शब्द बोलिए, जैसे: चाय", "आता शब्द बोला, उदा. चहा", "Say the word, e.g. tea"),
    sentence: pick(lang, "अब इस शब्द वाला एक छोटा वाक्य बोलिए", "आता हा शब्द असलेलं एक छोटं वाक्य बोला", "Now say a short sentence with the word in it"),
    done: pick(lang, "हो गया। देखकर सहेजें।", "झालं. पाहून जतन करा.", "Done. Check it and save."),
    silence: pick(lang, "कुछ सुनाई नहीं दिया। फिर से दबाकर बोलिए।", "काही ऐकू आलं नाही. पुन्हा दाबून बोला.", "Didn't hear anything. Tap and speak again."),
    denied: pick(
      lang,
      "माइक की अनुमति नहीं है। पता-पट्टी में ताले का निशान → अनुमतियाँ → माइक्रोफ़ोन। या टाइप करें।",
      "माइकची परवानगी नाही. पत्ता-पट्टीतील कुलपाचे चिन्ह → परवानग्या → मायक्रोफोन. किंवा टाइप करा.",
      "The microphone isn't allowed. Lock icon in the address bar → Permissions → Microphone. Or type instead.",
    ),
    error: pick(lang, "बोली पहचानने में दिक्कत आई। टाइप भी कर सकते हैं।", "बोलणं ओळखताना अडचण आली. टाइपही करू शकता.", "Speech recognition had a problem. You can type instead."),
  };

  /** Listens once and puts what was said into one field. Returns the cleaned text, or null. */
  async function listenInto(field: "text" | "sentence", wordText: string): Promise<string | null> {
    if (!engineRef.current) engineRef.current = await pickEngine(Boolean(await getMeta<boolean>("preferWispr")));
    setError("");
    setVoice(field);
    setVoiceMsg(voiceText[field]);
    const r = await dictate(engineRef.current, {
      lang,
      windowMs: field === "text" ? 7000 : 12000,
      quiet: untilQuiet,
      live: () => mounted.current,
      onInterim: (live) => setWord((w) => (w ? { ...w, [field]: live } : w)),
    });
    if (!mounted.current) return null;
    setVoice("idle");
    if ("error" in r) {
      if (r.error !== "cancelled") setVoiceMsg(voiceText[r.error]);
      return null;
    }
    let value = cleanDictation(r.text);
    if (field === "text") value = value.slice(0, 40);
    // Show the cue sentence with the blank right away, so the carer sees exactly what will be used.
    else {
      // English recognizers return sentences in lower case: start with a capital, as typed text would.
      if (lang === "en") value = value.charAt(0).toUpperCase() + value.slice(1);
      if (wordText.trim()) value = blankWord(value, wordText).slice(0, 160);
    }
    setWord((w) => (w ? { ...w, [field]: value } : w));
    return value;
  }

  /** The guided way: say the word, then a sentence with it. */
  async function fillByVoice() {
    if (voice !== "idle") {
      engineRef.current?.cancel(); // tapping again stops listening
      return;
    }
    const said = await listenInto("text", "");
    if (!said || !mounted.current) return;
    const sentence = await listenInto("sentence", said);
    if (sentence) setVoiceMsg(voiceText.done);
  }

  async function redo(field: "text" | "sentence") {
    if (voice !== "idle") {
      engineRef.current?.cancel();
      return;
    }
    const value = await listenInto(field, word?.text ?? "");
    if (value) setVoiceMsg(voiceText.done);
  }

  async function play() {
    const url = await mediaUrl(audioKey);
    if (url) await playUrl(url);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!word || !word.text.trim()) return;
    let sentence = word.sentence.trim();
    if (sentence) sentence = blankWord(sentence, word.text);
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
          <div className="print" style={{ width: "min(100%, 240px)", aspectRatio: "1" }}>
            {photoKey ? <Picture src={photoKey} alt={word.text} /> : <span className="muted">📷</span>}
          </div>
          <label className="btn" style={{ marginTop: 10, fontWeight: 400 }}>
            {pick(lang, "फ़ोटो लें / चुनें", "फोटो घ्या / निवडा", "Take / choose a photo")}
            <input type="file" accept="image/*" capture="environment" onChange={onPhoto} hidden />
          </label>
          {word.kind === "category" && <p className="muted">{pick(lang, "श्रेणी वाले सवाल में फ़ोटो की ज़रूरत नहीं।", "गट-प्रश्नाला फोटो लागत नाही.", "Category questions don't need a photo.")}</p>}
        </div>

        {voiceOk && (
          <section className="voice-card" aria-live="polite">
            <p>{pick(lang, "टाइप करने की ज़रूरत नहीं: शब्द और एक छोटा वाक्य बोलिए।", "टाइप करायची गरज नाही: शब्द आणि एक छोटं वाक्य बोला.", "No need to type: say the word and a short sentence.")}</p>
            <button type="button" className={`primary big voice-go ${voice !== "idle" ? "listening" : ""}`} onClick={fillByVoice} disabled={recording}>
              <MicIcon />
              {voice === "idle"
                ? pick(lang, "बोलकर भरें", "बोलून भरा", "Fill in by speaking")
                : pick(lang, "सुन रहे हैं… रोकने के लिए दबाएँ", "ऐकत आहे… थांबवण्यासाठी दाबा", "Listening… tap to stop")}
            </button>
            {voiceMsg && <p className="voice-msg">{voiceMsg}</p>}
          </section>
        )}

        <div>
          <label htmlFor="text">{t("word", lang)}</label>
          <div className="with-mic">
            <input id="text" maxLength={40} value={word.text} onChange={(e) => set({ text: e.target.value })} required lang={lang} placeholder={pick(lang, "जैसे: दादाजी, चाय", "उदा. आजोबा, चहा", "e.g. Grandpa, tea")} />
            {voiceOk && (
              <button type="button" className={`mic-btn ${voice === "text" ? "listening" : ""}`} onClick={() => redo("text")} disabled={recording || voice === "sentence"} aria-label={pick(lang, "शब्द बोलकर भरें", "शब्द बोलून भरा", "Say the word")}>
                <MicIcon />
              </button>
            )}
          </div>
        </div>
        <div>
          <label htmlFor="variants">{t("variants", lang)}</label>
          <input id="variants" maxLength={200} value={word.variants.join(", ")} onChange={(e) => set({ variants: e.target.value.split(/[,،]/).map((v) => v.trim()).filter(Boolean) })} placeholder={pick(lang, "जैसे: चहा, chai", "उदा. चाय, chai", "e.g. chai, cuppa")} />
        </div>
        <div>
          <label htmlFor="sentence">{t("sentence", lang)}</label>
          <div className="with-mic">
            <input id="sentence" maxLength={160} value={word.sentence} onChange={(e) => set({ sentence: e.target.value })} placeholder={pick(lang, "सुबह गरम ___ पीते हैं", "सकाळी गरम ___ घेतात", "In the morning we drink hot ___")} />
            {voiceOk && (
              <button type="button" className={`mic-btn ${voice === "sentence" ? "listening" : ""}`} onClick={() => redo("sentence")} disabled={recording || voice === "text"} aria-label={pick(lang, "वाक्य बोलकर भरें", "वाक्य बोलून भरा", "Say the sentence")}>
                <MicIcon />
              </button>
            )}
          </div>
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
              {Object.entries(CATEGORIES).map(([c, names]) => (
                <option key={c} value={c}>{pick(lang, ...names)}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <span style={{ fontWeight: 600, display: "block", marginBottom: 6 }}>{t("recordWord", lang)}</span>
          <div className="row">
            <button type="button" className={recording ? "miss" : ""} onClick={toggleRecord} disabled={voice !== "idle"}>
              {recording ? `■ ${t("recording", lang)}` : `● ${pick(lang, "रिकॉर्ड करें", "रेकॉर्ड करा", "Record")}`}
            </button>
            {audioKey && !recording && (
              <button type="button" onClick={play} aria-label={pick(lang, "रिकॉर्डिंग सुनें", "रेकॉर्डिंग ऐका", "Play the recording")}>▶</button>
            )}
          </div>
          <p className="muted">{pick(lang, "जानी-पहचानी आवाज़ मरीज़ की ज़्यादा मदद करती है। रिकॉर्डिंग 3 सेकंड में अपने-आप रुकती है।", "ओळखीचा आवाज रुग्णाला जास्त मदत करतो. 3 सेकंदात आपोआप थांबतं.", "A familiar voice helps the patient more. It stops by itself after 3 seconds.")}</p>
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

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </svg>
  );
}
