// Photos and recordings are shrunk on the phone before they're stored, so a
// 50-word setup stays a few MB and loads instantly during practice.

const MAX_SIDE = 800;

/** Resizes a camera photo to at most 800 px and re-encodes it as WebP (JPEG if unsupported). */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  const webp = await encode("image/webp", 0.8);
  if (webp && webp.type === "image/webp") return webp;
  return (await encode("image/jpeg", 0.82)) ?? file;
}

const RECORD_MAX_MS = 3000;

function pickAudioType(): string | undefined {
  const types = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"];
  return types.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t));
}

/**
 * Records the carer saying the word. Stops by itself after 3 seconds, or when
 * stop() is called. Opus at a low bitrate keeps each clip around 10–20 KB.
 */
export async function recordClip(): Promise<{ stop: () => void; result: Promise<Blob> }> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true },
  });
  const mimeType = pickAudioType();
  const rec = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const result = new Promise<Blob>((resolve) => {
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      resolve(new Blob(chunks, { type: rec.mimeType || mimeType || "audio/webm" }));
    };
  });
  rec.start();
  const timer = setTimeout(() => rec.state === "recording" && rec.stop(), RECORD_MAX_MS);
  return {
    stop: () => {
      clearTimeout(timer);
      if (rec.state === "recording") rec.stop();
    },
    result,
  };
}

// One sound at a time: a new clip stops the one before, so prompts never overlap,
// and listening can wait until the app has finished talking (see untilQuiet).
let playing: { audio: HTMLAudioElement; finish: () => void } | null = null;
let quiet: Promise<void> = Promise.resolve();

/** Resolves once the app has stopped talking, so the mic doesn't hear the app's own voice. */
export function untilQuiet(): Promise<void> {
  return quiet;
}

/** Plays a clip and resolves when it ends (or fails), so the next step can wait for it. */
export function playUrl(url: string): Promise<void> {
  playing?.audio.pause();
  playing?.finish();
  // The browser's own voice (used for sentences the family typed) is a separate channel: stop it too.
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  const done = new Promise<void>((resolve) => {
    const a = new Audio(url);
    let timer = setTimeout(finish, 8000); // never let a stuck clip freeze the session
    function finish() {
      clearTimeout(timer);
      if (playing?.audio === a) playing = null;
      resolve();
    }
    playing = { audio: a, finish };
    // Once the length is known, wait for the clip itself plus a little margin.
    a.onloadedmetadata = () => {
      if (!Number.isFinite(a.duration)) return;
      clearTimeout(timer);
      timer = setTimeout(finish, a.duration * 1000 + 1500);
    };
    a.onended = finish;
    a.onerror = finish;
    a.play().catch(finish);
  });
  quiet = done;
  return done;
}

// Pre-generated voice clips (AI4Bharat Indic Parler-TTS, made once by scripts/make-voice.py).
// The manifest maps the exact text the app speaks to a small audio file in /voice/.
type VoiceManifest = Partial<Record<"hi" | "mr" | "en", Record<string, string>>>;
let manifest: Promise<VoiceManifest> | null = null;

function voiceManifest(): Promise<VoiceManifest> {
  if (!manifest) {
    manifest = fetch("/voice/manifest.json")
      .then((r) => (r.ok ? (r.json() as Promise<VoiceManifest>) : {}))
      .catch(() => ({}));
  }
  return manifest;
}

/** The pre-made clip for this exact line, if there is one. */
export async function voiceClip(text: string, lang: "hi" | "mr" | "en"): Promise<string | undefined> {
  return (await voiceManifest())[lang]?.[text.trim()];
}

/**
 * Speaks a line: the natural pre-made clip when there is one, otherwise the
 * browser's own voice (used for text the family typed themselves).
 */
export function speak(text: string, lang: "hi" | "mr" | "en"): Promise<void> {
  // Mark the app as talking right away, before the manifest lookup finishes.
  const done = voiceClip(text, lang).then((clip) => (clip ? playUrl(clip) : speakWithBrowser(text, lang)));
  quiet = done;
  return done;
}

/** Loads the clip list early, so the first prompt plays without a wait. */
export function warmVoice(): void {
  void voiceManifest();
}

function speakWithBrowser(text: string, lang: "hi" | "mr" | "en"): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === "undefined") return resolve();
    const tag = lang === "mr" ? "mr-IN" : lang === "en" ? "en-IN" : "hi-IN";
    const voices = speechSynthesis.getVoices().map((v) => ({ v, lang: v.lang.replace("_", "-") }));
    const voice = (
      voices.find((x) => x.lang === tag) ??
      (lang === "mr" ? voices.find((x) => x.lang === "hi-IN") : undefined) ??
      (lang === "en" ? voices.find((x) => x.lang.startsWith("en-")) : undefined)
    )?.v;
    if (!voice) return resolve(); // no voice: the prompt is shown as text instead
    playing?.audio.pause(); // one sound at a time
    playing?.finish();
    // Some browsers never fire "end"; don't let that freeze the session.
    setTimeout(resolve, 1500 + text.length * 180);
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.85; // a little slower for people recovering language
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
}

/** Encodes recorded audio as 16 kHz mono WAV (for the optional Wispr API). */
export async function toWav16k(blob: Blob): Promise<Blob> {
  const ctx = new OfflineAudioContext(1, 1, 16_000);
  const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
  const frames = Math.ceil(decoded.duration * 16_000);
  const off = new OfflineAudioContext(1, frames, 16_000);
  const src = off.createBufferSource();
  src.buffer = decoded;
  src.connect(off.destination);
  src.start();
  const pcm = (await off.startRendering()).getChannelData(0);
  const buf = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + pcm.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 16_000, true);
  v.setUint32(28, 32_000, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) {
    const s = Math.max(-1, Math.min(1, pcm[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}
