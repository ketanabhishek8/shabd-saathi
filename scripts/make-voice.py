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
    parser.add_argument("--redo-short", action="store_true", help="regenerate short clips that have extra talk after the word")
    parser.add_argument("--missing", action="store_true", help="make clips only for lines in .voice/lines.json that have none yet")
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
    if args.redo_short:
        redo_short(model, tokenizer, desc_tokenizer, device, rate)
        return
    if args.missing:
        make_missing(model, tokenizer, desc_tokenizer, device, rate)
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


def segments(audio: np.ndarray, rate: int, gap: float = 0.12) -> list[tuple[float, float]]:
    """Voiced stretches (start, end) in seconds; pauses shorter than `gap` stay inside a stretch."""
    win = max(1, int(rate * 0.02))
    frames = len(audio) // win
    if not frames:
        return []
    env = np.abs(audio[: frames * win]).reshape(frames, win).max(axis=1)
    on = env > env.max() * 0.12
    out: list[list[int]] = []
    for i, v in enumerate(on):
        if not v:
            continue
        if out and i - out[-1][1] <= gap / 0.02:
            out[-1][1] = i
        else:
            out.append([i, i])
    return [(a * 0.02, (b + 1) * 0.02) for a, b in out]


def read_clip(path: pathlib.Path, rate: int) -> np.ndarray:
    """Decodes a published .m4a back to float samples (for checking an existing clip)."""
    wav = ROOT / ".voice" / "check.wav"
    subprocess.run(["afconvert", "-f", "WAVE", "-d", f"LEI16@{rate}", str(path), str(wav)], check=True)
    with wave.open(str(wav)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def take(model, tokenizer, desc_tokenizer, device, rate, lang: str, text: str, seed: int) -> np.ndarray:
    torch.manual_seed(seed)
    desc = desc_tokenizer(VOICES[lang], return_tensors="pt").to(device)
    prompt = tokenizer(text, return_tensors="pt").to(device)
    with torch.no_grad():
        gen = model.generate(
            input_ids=desc.input_ids,
            attention_mask=desc.attention_mask,
            prompt_input_ids=prompt.input_ids,
            prompt_attention_mask=prompt.attention_mask,
        )
    return trim(gen.to(torch.float32).cpu().numpy().squeeze(), rate)


def redo_short(model, tokenizer, desc_tokenizer, device, rate) -> None:
    """
    Fixes two problems with very short lines:
    - first sounds ("चा", "फ़ो") come out garbled when said alone, so they are regenerated
      inside a short phrase ("यह शब्द चा से शुरू होता है।"), as listed in lines.json;
    - single words and short prompts sometimes have extra talk after the word, so those
      are regenerated until a take is one clean stretch.
    Each clip is written over the same file, so the manifest doesn't change.
    """
    lines = json.loads((ROOT / ".voice" / "lines.json").read_text())
    manifest = json.loads((ROOT / "public" / "voice" / "manifest.json").read_text())
    backup = ROOT / ".voice" / "before-redo"
    report_path = ROOT / ".voice" / "redo-short.json"
    earlier = json.loads(report_path.read_text()) if report_path.exists() else []
    done = {(r["lang"], r["key"]) for r in earlier if "seed" in r}
    report = [r for r in earlier if "seed" in r]
    todo = []
    for l in lines:
        url = manifest.get(l["lang"], {}).get(l["key"])
        if not url:
            # No clip yet (the first run failed on it): make one under the usual name.
            name = hashlib.sha1(f"{l['lang']}:{l['key']}".encode()).hexdigest()[:12]
            url = f"/voice/{l['lang']}/{name}.m4a"
            todo.append((l, url))
            continue
        if l["kind"] not in ("sound", "word", "prompt") or (l["lang"], l["key"]) in done:
            continue
        if l["kind"] != "sound":
            old = read_clip(ROOT / "public" / url.lstrip("/"), rate)
            if len(segments(old, rate, gap=0.25)) <= 1 and len(old) / rate <= 1.6:
                continue  # already one clean stretch
        todo.append((l, url))
    print(f"{len(todo)} clips to redo", flush=True)
    for n, (line, url) in enumerate(todo, 1):
        lang, key, kind = line["lang"], line["key"], line["kind"]
        if kind == "sound":
            text = line["say"]
        else:
            stop = "." if lang == "en" else "।"
            text = line["say"] if line["say"].endswith(("!", "?", ".", "।")) else line["say"] + stop
        best = None
        for seed in (7, 11, 23, 31, 47):
            audio = take(model, tokenizer, desc_tokenizer, device, rate, lang, text, seed)
            peak = float(np.abs(audio).max()) if len(audio) else 0.0
            secs = len(audio) / rate
            if peak < 0.3:
                continue
            if kind == "sound":
                voiced, _ = quality(audio, rate)
                ok = voiced >= 0.8 and secs <= 4.5
                score = (0 if ok else 1, abs(secs - 2.2))
            else:
                segs = segments(audio, rate)
                ok = len(segs) == 1 and secs <= 1.6
                score = (len(segs), secs)
            if best is None or score < best[0]:
                best = (score, audio, seed)
            if ok:
                break
        if best is None:
            report.append({"lang": lang, "key": key, "result": "kept old"})
            print(f"[{n}/{len(todo)}] keep {lang} {key}", flush=True)
            continue
        (_, audio, seed) = best
        cut = False
        if kind != "sound" and len(segments(audio, rate)) > 1:
            first = segments(audio, rate, gap=0.25)[0]  # pauses under 0.25 s count as part of the word
            audio = audio[: min(len(audio), int((first[1] + 0.12) * rate))]
            cut = True
        audio = audio * (0.9 / (float(np.abs(audio).max()) or 1.0))
        dest = ROOT / "public" / url.lstrip("/")
        (backup / lang).mkdir(parents=True, exist_ok=True)
        if dest.exists() and not (backup / lang / dest.name).exists():
            (backup / lang / dest.name).write_bytes(dest.read_bytes())
        wav = ROOT / ".voice" / "out" / lang / f"{dest.stem}.wav"
        write_wav(wav, audio, rate)
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "48000", str(wav), str(dest)], check=True)
        manifest.setdefault(lang, {})[key] = url
        report.append({"lang": lang, "key": key, "kind": kind, "seed": seed, "seconds": round(len(audio) / rate, 2), "cut": cut})
        print(f"[{n}/{len(todo)}] ok {lang} {kind} {key}: {len(audio) / rate:.2f}s, seed {seed}{' (cut)' if cut else ''}", flush=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=1))
    (ROOT / "public" / "voice" / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=0))
    print(f"done: {len(report)} clips", flush=True)


def make_missing(model, tokenizer, desc_tokenizer, device, rate) -> None:
    """
    Makes clips only for lines that have none (new words), with the same checks as redo_short:
    first sounds inside a phrase, single words and prompts as one clean stretch. Existing clips
    are not touched. The manifest is saved after every clip, so a stopped run can be resumed.
    New clips are listed in .voice/new-clips.json.
    """
    lines = json.loads((ROOT / ".voice" / "lines.json").read_text())
    man_path = ROOT / "public" / "voice" / "manifest.json"
    manifest = json.loads(man_path.read_text())
    log_path = ROOT / ".voice" / "new-clips.json"
    made = json.loads(log_path.read_text()) if log_path.exists() else []
    todo = [l for l in lines if l["key"] not in manifest.get(l["lang"], {})]
    print(f"{len(todo)} clips to make", flush=True)
    for n, line in enumerate(todo, 1):
        lang, key, kind = line["lang"], line["key"], line["kind"]
        name = hashlib.sha1(f"{lang}:{key}".encode()).hexdigest()[:12]
        url = f"/voice/{lang}/{name}.m4a"
        if kind in ("sound", "sentence"):
            text = line["say"]
        else:
            stop = "." if lang == "en" else "।"
            text = line["say"] if line["say"].endswith(("!", "?", ".", "।")) else line["say"] + stop
        limit = {"sound": 4.5, "sentence": 7.5}.get(kind, 1.6)
        best = None
        for seed in (7, 11, 23, 31, 47):
            audio = take(model, tokenizer, desc_tokenizer, device, rate, lang, text, seed)
            peak = float(np.abs(audio).max()) if len(audio) else 0.0
            secs = len(audio) / rate
            if peak < 0.3:
                continue
            voiced, _ = quality(audio, rate)
            if kind == "sound":
                ok = voiced >= 0.8 and secs <= limit
                score = (0 if ok else 1, abs(secs - 2.2))
            elif kind == "sentence":
                ok = voiced >= 0.6 and secs <= limit
                score = (0 if ok else 1, -voiced)
            else:
                segs = segments(audio, rate)
                ok = len(segs) == 1 and secs <= limit
                score = (len(segs), secs)
            if best is None or score < best[0]:
                best = (score, audio, seed)
            if ok:
                break
        if best is None:
            print(f"[{n}/{len(todo)}] FAIL {lang} {kind} {key}", flush=True)
            continue
        (_, audio, seed) = best
        cut = False
        if kind not in ("sound", "sentence") and len(segments(audio, rate)) > 1:
            first = segments(audio, rate, gap=0.25)[0]
            audio = audio[: min(len(audio), int((first[1] + 0.12) * rate))]
            cut = True
        audio = audio * (0.9 / (float(np.abs(audio).max()) or 1.0))
        wav = ROOT / ".voice" / "out" / lang / f"{name}.wav"
        write_wav(wav, audio, rate)
        dest = ROOT / "public" / url.lstrip("/")
        dest.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "48000", str(wav), str(dest)], check=True)
        manifest.setdefault(lang, {})[key] = url
        man_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=0))
        made.append({"lang": lang, "key": key, "kind": kind, "say": line["say"], "url": url, "seed": seed, "seconds": round(len(audio) / rate, 2), "cut": cut})
        log_path.write_text(json.dumps(made, ensure_ascii=False, indent=1))
        print(f"[{n}/{len(todo)}] ok {lang} {kind} {key}: {len(audio) / rate:.2f}s, seed {seed}{' (cut)' if cut else ''}", flush=True)
    print(f"done: {len(made)} new clips", flush=True)


if __name__ == "__main__":
    main()
