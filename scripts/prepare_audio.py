#!/usr/bin/env python3
"""
Multi-Part Long-Form Audio Normalizer, Stitcher & Devanagari Whisper Sync (`30fps`)

Usage:
  npm run prep-audio
  python scripts/prepare_audio.py --audio-dir public/assets/audio --episode ep01_petrol_pump --fps 30
"""
import argparse
import json
import math
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_REMOTION_DIR = ROOT / "node_modules" / "@remotion" / "compositor-win32-x64-msvc"


def find_bin(name: str) -> str:
    exe = f"{name}.exe" if os.name == "nt" else name
    bundled = DEFAULT_REMOTION_DIR / exe
    if bundled.exists():
        return str(bundled)
    found = shutil.which(name)
    if found:
        return found
    raise FileNotFoundError(f"Could not locate {name} binary in Remotion or PATH.")


def natural_part_key(p: Path) -> tuple[int, str]:
    m = re.search(r"(\d+)", p.stem)
    return (int(m.group(1)) if m else 999999, p.name.lower())


def get_duration(ffprobe_bin: str, audio_path: Path) -> float:
    out = subprocess.check_output(
        [
            ffprobe_bin,
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        text=True,
    ).strip()
    return float(out)


def transcribe_words(master_wav: Path, fps: int) -> tuple[str, list[dict]]:
    # 1. Try faster-whisper (preferred for speed + Devanagari accuracy)
    try:
        from faster_whisper import WhisperModel  # type: ignore

        model = WhisperModel("small", device="auto", compute_type="int8")
        segs, _ = model.transcribe(
            str(master_wav),
            language="hi",
            word_timestamps=True,
            initial_prompt="नमस्ते दोस्तों, आज हम पूरे आंकड़ों और गणित के साथ समझते हैं।",
        )
        words = []
        for seg in segs:
            for w in getattr(seg, "words", None) or []:
                words.append(
                    {
                        "word": w.word.strip(),
                        "startSec": round(float(w.start), 3),
                        "endSec": round(float(w.end), 3),
                        "startFrame": int(round(float(w.start) * fps)),
                        "endFrame": int(round(float(w.end) * fps)),
                    }
                )
        return ("faster-whisper", words)
    except Exception:
        pass

    # 2. Try openai-whisper python module
    try:
        import whisper  # type: ignore

        model = whisper.load_model("small")
        res = model.transcribe(str(master_wav), language="hi", word_timestamps=True)
        words = []
        for seg in res.get("segments", []):
            for w in seg.get("words", []):
                words.append(
                    {
                        "word": str(w.get("word", "")).strip(),
                        "startSec": round(float(w["start"]), 3),
                        "endSec": round(float(w["end"]), 3),
                        "startFrame": int(round(float(w["start"]) * fps)),
                        "endFrame": int(round(float(w["end"]) * fps)),
                    }
                )
        return ("whisper", words)
    except Exception:
        pass

    return ("none", [])


def main() -> None:
    parser = argparse.ArgumentParser(description="Normalize & stitch multi-part voiceovers + Whisper word sync.")
    parser.add_argument("--audio-dir", default="public/assets/audio")
    parser.add_argument("--episode", default="ep01_petrol_pump")
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--gap", type=float, default=0.45)
    parser.add_argument("--lufs", type=float, default=-14.0)
    parser.add_argument("--tp", type=float, default=-1.5)
    args = parser.parse_args()

    ffmpeg_bin = find_bin("ffmpeg")
    ffprobe_bin = find_bin("ffprobe")

    audio_dir = (ROOT / args.audio_dir).resolve()
    ep_dir = (ROOT / "src" / "episodes" / args.episode).resolve()
    ep_dir.mkdir(parents=True, exist_ok=True)
    audio_dir.mkdir(parents=True, exist_ok=True)

    part_files = sorted(
        [p for p in audio_dir.iterdir() if p.is_file() and re.match(r"^part\d+.*\.wav$", p.name, re.I)],
        key=natural_part_key,
    )

    has_bgm = (audio_dir / "bgm.mp3").exists()
    manifest_path = ep_dir / "audio_manifest.json"
    master_wav = audio_dir / "master_vo.wav"

    if not part_files:
        print(f"[prep-audio] No part*.wav files found in {audio_dir}; writing clean empty manifest.")
        manifest = {
            "fps": args.fps,
            "masterVoPath": "assets/audio/master_vo.wav",
            "hasMasterVo": master_wav.exists(),
            "bgmPath": "assets/audio/bgm.mp3",
            "hasBgm": has_bgm,
            "bgmVolume": 0.07,
            "totalDurationSec": 0.0,
            "totalFrames": 0,
            "whisperEngine": "none",
            "chapters": [],
            "words": [],
        }
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        return

    with tempfile.TemporaryDirectory(prefix="prep_audio_") as tmp:
        tmp_dir = Path(tmp)
        gap_wav = tmp_dir / "silence_gap.wav"
        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-loglevel",
                "error",
                "-f",
                "lavfi",
                "-i",
                "anullsrc=r=48000:cl=mono",
                "-t",
                f"{args.gap:.4f}",
                "-acodec",
                "pcm_s16le",
                str(gap_wav),
            ],
            check=True,
        )

        concat_lines: list[str] = []
        chapters: list[dict] = []
        cursor_sec = 0.0

        for idx, part in enumerate(part_files):
            if idx > 0 and args.gap > 0:
                concat_lines.append(f"file '{gap_wav.as_posix()}'")
                cursor_sec += args.gap

            norm_wav = tmp_dir / f"norm_{idx}.wav"
            subprocess.run(
                [
                    ffmpeg_bin,
                    "-y",
                    "-loglevel",
                    "error",
                    "-i",
                    str(part),
                    "-af",
                    f"loudnorm=I={args.lufs}:TP={args.tp}:LRA=6",
                    "-ar",
                    "48000",
                    "-ac",
                    "1",
                    "-acodec",
                    "pcm_s16le",
                    str(norm_wav),
                ],
                check=True,
            )

            dur = get_duration(ffprobe_bin, norm_wav)
            chapters.append(
                {
                    "index": idx + 1,
                    "part": part.name,
                    "startSec": round(cursor_sec, 4),
                    "endSec": round(cursor_sec + dur, 4),
                    "startFrame": int(round(cursor_sec * args.fps)),
                    "endFrame": int(round((cursor_sec + dur) * args.fps)),
                }
            )
            cursor_sec += dur
            concat_lines.append(f"file '{norm_wav.as_posix()}'")

        concat_txt = tmp_dir / "concat.txt"
        concat_txt.write_text("\n".join(concat_lines), encoding="utf-8")

        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-loglevel",
                "error",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_txt),
                "-ar",
                "48000",
                "-ac",
                "1",
                "-acodec",
                "pcm_s16le",
                str(master_wav),
            ],
            check=True,
        )

    total_sec = get_duration(ffprobe_bin, master_wav)
    total_frames = int(math.ceil(total_sec * args.fps))
    whisper_engine, words = transcribe_words(master_wav, args.fps)

    manifest = {
        "fps": args.fps,
        "masterVoPath": "assets/audio/master_vo.wav",
        "hasMasterVo": True,
        "bgmPath": "assets/audio/bgm.mp3",
        "hasBgm": has_bgm,
        "bgmVolume": 0.07,
        "totalDurationSec": round(total_sec, 4),
        "totalFrames": total_frames,
        "whisperEngine": whisper_engine,
        "chapters": chapters,
        "words": words,
    }
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"[prep-audio] Stitched {len(part_files)} parts -> {master_wav.relative_to(ROOT)} "
        f"({total_sec:.2f}s / {total_frames}f @ {args.fps}fps, engine={whisper_engine}, words={len(words)})"
    )


if __name__ == "__main__":
    main()
