#!/usr/bin/env node
/**
 * Long-Form Whisper / RMS Speech-Beat Synchronizer (`60fps`)
 *
 * Generates sample-accurate word/sentence timestamps & Remotion beat cues from
 * `public/assets/audio/voiceover-master.wav` (or `.mp3`):
 *   - Uses OpenAI Whisper CLI (`whisper`) when available locally, OR
 *   - Falls back cleanly to zero-dependency bundled FFmpeg RMS burst + `--script=` word mapper
 *
 * Usage:
 *   npm run whisper:sync
 *   npm run whisper:sync -- public/assets/audio/voiceover-master.wav --episode=ep01_petrol_pump --fps=60
 */
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync, spawnSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const FFMPEG = path.join(ROOT, "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe");
const FFPROBE = path.join(ROOT, "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffprobe.exe");
const ffmpegBin = fs.existsSync(FFMPEG) ? FFMPEG : "ffmpeg";
const ffprobeBin = fs.existsSync(FFPROBE) ? FFPROBE : "ffprobe";

const args = process.argv.slice(2);
const audioArg = args.find((a) => !a.startsWith("--")) || "public/assets/audio/voiceover-master.mp3";
const getArg = (prefix, fallback) => {
  const f = args.find((a) => a.startsWith(prefix));
  return f ? f.slice(prefix.length) : fallback;
};

const fps = Number(getArg("--fps=", "60"));
const epSlug = getArg("--episode=", "ep01_petrol_pump");
const scriptArg = getArg("--script=", "");
const absAudio = path.isAbsolute(audioArg) ? audioArg : path.join(ROOT, audioArg);

if (!fs.existsSync(absAudio)) {
  console.error(`Audio file not found: ${absAudio}`);
  console.error("Drop part1.wav / part2.wav in public/assets/audio/ and run `npm run stitch:audio` first.");
  process.exit(1);
}

const totalSec = parseFloat(
  execFileSync(
    ffprobeBin,
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", absAudio],
    { encoding: "utf8" }
  ).trim()
);

// Attempt optional local Whisper CLI for verbatim word timestamps if installed
const tmpDir = path.join(ROOT, ".remotion-tmp", "whisper-sync");
fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(tmpDir, { recursive: true });

let usedWhisper = false;
let segments = [];

const whisperCheck = spawnSync("whisper", ["--help"], { encoding: "utf8", shell: true });
if (whisperCheck.status === 0) {
  console.log("[WHISPER] Running local Whisper transcription...");
  const wRes = spawnSync(
    "whisper",
    [absAudio, "--output_format", "json", "--word_timestamps", "True", "--output_dir", tmpDir],
    { encoding: "utf8", shell: true }
  );
  if (wRes.status === 0) {
    const jsonFile = fs.readdirSync(tmpDir).find((f) => f.endsWith(".json"));
    if (jsonFile) {
      const parsed = JSON.parse(fs.readFileSync(path.join(tmpDir, jsonFile), "utf8"));
      segments = (parsed.segments || []).map((seg, i) => ({
        index: i,
        text: (seg.text || "").trim(),
        startSec: Number(seg.start.toFixed(3)),
        endSec: Number(seg.end.toFixed(3)),
        startFrame: Math.round(seg.start * fps),
        endFrame: Math.round(seg.end * fps),
        words: (seg.words || []).map((w) => ({
          word: (w.word || "").trim(),
          startSec: Number(w.start.toFixed(3)),
          endSec: Number(w.end.toFixed(3)),
          startFrame: Math.round(w.start * fps),
          endFrame: Math.round(w.end * fps),
        })),
      }));
      usedWhisper = true;
    }
  }
}

// Fallback: deterministic bundled FFmpeg RMS phrase burst detection (+ optional script alignment)
if (!usedWhisper) {
  console.log("[SYNC] Local Whisper CLI not detected; running 25ms FFmpeg RMS speech-burst detector...");
  const pcmWav = path.join(tmpDir, "rms_8k.wav");
  execFileSync(ffmpegBin, [
    "-y", "-loglevel", "error", "-i", absAudio, "-ac", "1", "-ar", "8000", "-acodec", "pcm_s16le", pcmWav,
  ]);
  const buf = fs.readFileSync(pcmWav);
  const dataOffset = buf.indexOf("data") + 8;
  const winSamples = 200; // 25ms @ 8kHz
  const winSec = 0.025;
  const totalSamples = Math.floor((buf.length - dataOffset) / 2);

  let start = null;
  let silentCount = 0;
  const minSilentWins = Math.round(0.18 / winSec);

  for (let s = 0, w = 0; s + winSamples <= totalSamples; s += winSamples, w++) {
    let sumSq = 0;
    for (let j = 0; j < winSamples; j++) {
      const sample = buf.readInt16LE(dataOffset + (s + j) * 2) / 32768;
      sumSq += sample * sample;
    }
    const rms = Math.sqrt(sumSq / winSamples);
    if (rms > 0.016) {
      if (start === null) start = w * winSec;
      silentCount = 0;
    } else if (start !== null) {
      silentCount++;
      if (silentCount >= minSilentWins) {
        const end = (w - silentCount + 1) * winSec;
        segments.push({
          index: segments.length,
          text: `Beat ${segments.length + 1}`,
          startSec: Number(start.toFixed(3)),
          endSec: Number(end.toFixed(3)),
          startFrame: Math.round(start * fps),
          endFrame: Math.round(end * fps),
        });
        start = null;
        silentCount = 0;
      }
    }
  }
  if (start !== null) {
    segments.push({
      index: segments.length,
      text: `Beat ${segments.length + 1}`,
      startSec: Number(start.toFixed(3)),
      endSec: Number(totalSec.toFixed(3)),
      startFrame: Math.round(start * fps),
      endFrame: Math.round(totalSec * fps),
    });
  }

  if (scriptArg) {
    const absScript = path.isAbsolute(scriptArg) ? scriptArg : path.join(ROOT, scriptArg);
    if (fs.existsSync(absScript)) {
      const lines = fs
        .readFileSync(absScript, "utf8")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      segments.forEach((seg, idx) => {
        if (lines[idx]) seg.text = lines[idx];
      });
    }
  }
}

const epDir = path.join(ROOT, "src", "episodes", epSlug);
fs.mkdirSync(epDir, { recursive: true });
const outJson = path.join(epDir, "whisper-sync.json");
fs.writeFileSync(
  outJson,
  JSON.stringify(
    {
      sourceAudio: path.relative(ROOT, absAudio).replace(/\\/g, "/"),
      fps,
      durationSec: Number(totalSec.toFixed(4)),
      totalFrames: Math.ceil(totalSec * fps),
      mode: usedWhisper ? "whisper" : "ffmpeg-rms",
      segments,
    },
    null,
    2
  ),
  "utf8"
);

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log(`[DONE] Synced ${segments.length} segments (${totalSec.toFixed(2)}s) -> ${path.relative(ROOT, outJson)}`);
