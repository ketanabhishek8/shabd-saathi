"""
Pre-generates the app's fixed spoken lines with AI4Bharat Indic Parler-TTS
(https://huggingface.co/ai4bharat/indic-parler-tts, Apache-2.0).

This runs once, on a developer machine. The app never runs the model: it only
plays the audio files this script writes into public/voice/<lang>/, so Docker
and the browser need nothing extra.

Usage (from the project folder, with the environment in .voice/venv):
    HF_HOME=.voice/hf .voice/venv/bin/python scripts/make-voice.py --sample
"""

import argparse
import hashlib
import json
import subprocess
import pathlib
import time
import wave

import numpy as np
import torch
from parler_tts import ParlerTTSForConditionalGeneration
from transformers import AutoTokenizer

MODEL = "ai4bharat/indic-parler-tts"
ROOT = pathlib.Path(__file__).resolve().parent.parent

# One calm, clear voice per language, chosen by listening (29 Nov 2026). Named speakers are
# from the model card; Divya and Sunita came out quiet and mostly silent, so they were not used.
VOICES = {
    "hi": "Aman speaks slowly and clearly in a calm, warm and friendly tone. The recording is very clear, close-up, with no background noise.",
    "mr": "Varun speaks slowly and clearly in a calm, warm and friendly tone. The recording is very clear, close-up, with no background noise.",
    "en": "Mary speaks slowly and clearly in a calm, warm and friendly tone with an Indian English accent. The recording is very clear, close-up, with no background noise.",
}

# A small sample to judge quality before generating everything.
SAMPLE = [
    ("hi", "sample-what-is-this", "यह क्या है?"),
    ("hi", "sample-sentence-tea", "सुबह गरम... पीते हैं"),
    ("hi", "sample-first-sound-cha", "चा"),
    ("hi", "sample-word-tea", "चाय"),
    ("hi", "sample-well-done", "बहुत बढ़िया!"),
    ("mr", "sample-what-is-this", "हे काय आहे?"),
    ("mr", "sample-sentence-tea", "सकाळी गरम... घेतात"),
    ("mr", "sample-word-tea", "चहा"),
    ("en", "sample-what-is-this", "What is this?"),
    ("en", "sample-sentence-tea", "In the morning we drink hot..."),
]


def write_wav(path: pathlib.Path, audio: np.ndarray, rate: int) -> None:
    pcm = np.clip(audio, -1.0, 1.0)
    pcm = (pcm * 32767).astype(np.int16)
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm.tobytes())


def quality(audio: np.ndarray, rate: int) -> tuple[float, float]:
    """Seconds of voiced audio and peak level."""
    win = max(1, int(rate * 0.02))
    rms = np.sqrt(np.convolve(audio**2, np.ones(win) / win, "same"))
    voiced = rms > max(0.02, rms.max() * 0.08)
    return float(voiced.sum() / rate), float(np.abs(audio).max())


def trim(audio: np.ndarray, rate: int, pad: float = 0.12) -> np.ndarray:
    """Cuts silence at both ends, keeping a short pad."""
    win = max(1, int(rate * 0.02))
    rms = np.sqrt(np.convolve(audio**2, np.ones(win) / win, "same"))
    idx = np.where(rms > max(0.02, rms.max() * 0.08))[0]
    if not len(idx):
        return audio
    a, b = max(0, idx[0] - int(pad * rate)), min(len(audio), idx[-1] + int(pad * rate))
    return audio[a:b]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--sample", action="store_true", help="generate the 10-line sample only")
    parser.add_argument("--out", default=str(ROOT / ".voice" / "sample"))
    parser.add_argument("--all", action="store_true", help="generate every line in .voice/lines.json into public/voice/")
    args = parser.parse_args()

    device = "mps" if torch.backends.mps.is_available() else "cpu"
    print(f"loading {MODEL} on {device}…", flush=True)
    model = ParlerTTSForConditionalGeneration.from_pretrained(MODEL).to(device)
    # Slow tokenizers with legacy=True load the SentencePiece vocabulary directly instead of through protobuf,
    # which avoids a protobuf version clash and doesn't change how Indic text is split.
    tokenizer = AutoTokenizer.from_pretrained(MODEL, use_fast=False, legacy=True)
    desc_tokenizer = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path, use_fast=False, legacy=True)
    rate = model.config.sampling_rate

    if args.all:
        generate_all(model, tokenizer, desc_tokenizer, device, rate)
        return

    lines = SAMPLE
    out = pathlib.Path(args.out)
    report = []
    for lang, key, text in lines:
        torch.manual_seed(7)  # same voice texture every run
        start = time.time()
        desc = desc_tokenizer(VOICES[lang], return_tensors="pt").to(device)
        prompt = tokenizer(text, return_tensors="pt").to(device)
        with torch.no_grad():
            gen = model.generate(
                input_ids=desc.input_ids,
                attention_mask=desc.attention_mask,
                prompt_input_ids=prompt.input_ids,
                prompt_attention_mask=prompt.attention_mask,
            )
        audio = gen.to(torch.float32).cpu().numpy().squeeze()
        path = out / lang / f"{key}.wav"
        write_wav(path, audio, rate)
        secs = len(audio) / rate
        report.append({"lang": lang, "key": key, "text": text, "seconds": round(secs, 2), "took": round(time.time() - start, 1)})
        print(f"{lang} {key}: {secs:.1f}s of audio in {time.time() - start:.0f}s", flush=True)

    (out / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
    print("done", flush=True)



def generate_all(model, tokenizer, desc_tokenizer, device, rate) -> None:
    lines = json.loads((ROOT / ".voice" / "lines.json").read_text())
    wav_dir = ROOT / ".voice" / "out"
    pub = ROOT / "public" / "voice"
    manifest: dict[str, dict[str, str]] = {}
    failed = []
    for n, line in enumerate(lines, 1):
        lang, key, say = line["lang"], line["key"], line["say"]
        short = len(say) <= 3
        best = None
        for seed in (7, 11, 23):
            torch.manual_seed(seed)
            desc = desc_tokenizer(VOICES[lang], return_tensors="pt").to(device)
            prompt = tokenizer(say, return_tensors="pt").to(device)
            with torch.no_grad():
                gen = model.generate(
                    input_ids=desc.input_ids,
                    attention_mask=desc.attention_mask,
                    prompt_input_ids=prompt.input_ids,
                    prompt_attention_mask=prompt.attention_mask,
                )
            audio = gen.to(torch.float32).cpu().numpy().squeeze()
            voiced, peak = quality(audio, rate)
            ok = peak >= 0.3 and voiced >= (0.12 if short else 0.3) and len(audio) / rate <= 8
            if best is None or voiced > best[1]:
                best = (audio, voiced, peak, seed)
            if ok:
                break
        audio, voiced, peak, seed = best
        name = hashlib.sha1(f"{lang}:{key}".encode()).hexdigest()[:12]
        if peak < 0.3 or voiced < (0.12 if short else 0.3):
            failed.append({"lang": lang, "key": key, "voiced": round(voiced, 2), "peak": round(peak, 2)})
            print(f"[{n}/{len(lines)}] FAIL {lang} {key}", flush=True)
            continue
        audio = trim(audio, rate)
        peak_now = float(np.abs(audio).max()) or 1.0
        audio = audio * (0.9 / peak_now)  # even loudness across clips
        wav = wav_dir / lang / f"{name}.wav"
        write_wav(wav, audio, rate)
        m4a = pub / lang / f"{name}.m4a"
        m4a.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "48000", str(wav), str(m4a)], check=True)
        manifest.setdefault(lang, {})[key] = f"/voice/{lang}/{name}.m4a"
        print(f"[{n}/{len(lines)}] ok {lang} {key} ({voiced:.1f}s, seed {seed})", flush=True)

    (pub / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=0))
    (ROOT / ".voice" / "failed.json").write_text(json.dumps(failed, ensure_ascii=False, indent=1))
    print(f"done: {sum(len(v) for v in manifest.values())} clips, {len(failed)} failed", flush=True)


if __name__ == "__main__":
    main()
