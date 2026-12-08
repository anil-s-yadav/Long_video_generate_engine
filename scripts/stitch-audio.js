#!/usr/bin/env node
/**
 * Long-Form Multi-Part Audio Stitcher + Breath/Pause Trimmer + Loudness Normalizer
 *
 * Reads sequential voiceover parts (`part1.wav`, `part2.wav`, `part3.wav`, ...) from
 * `public/assets/audio/` (or `--dir=...`), trims dead-air pauses longer than `--max-pause` (0.12s)
 * down to `--target-pause` (0.09s), joins parts with clean 5ms PCM edge fades and
 * `--chapter-pause` (0.20s) breathing room, normalizes to broadcast EBU R128 (`loudnorm -14 LUFS`),
 * and emits:
 *   - `public/assets/audio/voiceover-master.wav`
 *   - `public/assets/audio/voiceover-master.mp3`
 *   - `public/assets/audio/stitched-segments.json`
 *
 * Usage:
 *   npm run stitch:audio
 *   npm run stitch:audio -- --dir=public/assets/audio --rate=1.05 --max-pause=0.12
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
const getArg = (prefix, fallback) => {
  const f = args.find((a) => a.startsWith(prefix));
  return f ? f.slice(prefix.length) : fallback;
};

const audioDir = path.resolve(ROOT, getArg("--dir=", "public/assets/audio"));
const maxPauseSec = Number(getArg("--max-pause=", "0.12"));
const targetPauseSec = Math.min(maxPauseSec, Number(getArg("--target-pause=", "0.09")));
const chapterPauseSec = Number(getArg("--chapter-pause=", "0.20"));
const rate = Math.min(1.3, Math.max(0.85, Number(getArg("--rate=", "1.0"))));
const noiseDb = Number(getArg("--noise=", "-38"));
const lufsTarget = Number(getArg("--lufs=", "-14"));
const fps = Number(getArg("--fps=", "60"));
const skipTrim = args.includes("--no-trim");

if (!fs.existsSync(audioDir)) {
  console.error(`Audio directory not found: ${audioDir}`);
  process.exit(1);
}

// Match part1.wav, part2.wav, part3.wav ... numerically (ignoring master outputs or bgm.mp3)
const partFiles = fs
  .readdirSync(audioDir)
  .filter((f) => /^part\d+\.(wav|mp3|m4a)$/i.test(f))
  .sort((a, b) => {
    const na = Number(a.match(/^part(\d+)/i)?.[1] || 0);
    const nb = Number(b.match(/^part(\d+)/i)?.[1] || 0);
    return na - nb;
  });

if (partFiles.length === 0) {
  console.log(`No part1.wav / part2.wav / part3.wav files found in ${audioDir}. Drop part files first.`);
  process.exit(0);
}

const tmpDir = path.join(ROOT, ".remotion-tmp", "stitch-audio");
fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(tmpDir, { recursive: true });

const applyPcmEdgeFade = (wavPath, fadeMs = 5) => {
  const buf = fs.readFileSync(wavPath);
  const dataIdx = buf.indexOf("data");
  if (dataIdx < 0) return;
  const pcmOffset = dataIdx + 8;
  const totalSamples = Math.floor((buf.length - pcmOffset) / 2);
  const fadeSamples = Math.min(Math.floor((44100 * fadeMs) / 1000), Math.floor(totalSamples / 3));
  for (let i = 0; i < fadeSamples; i++) {
    const g = i / Math.max(1, fadeSamples);
    buf.writeInt16LE(Math.round(buf.readInt16LE(pcmOffset + i * 2) * g), pcmOffset + i * 2);
    const endPos = pcmOffset + (totalSamples - 1 - i) * 2;
    buf.writeInt16LE(Math.round(buf.readInt16LE(endPos) * g), endPos);
  }
  fs.writeFileSync(wavPath, buf);
};

const getDuration = (filePath) =>
  parseFloat(
    execFileSync(
      ffprobeBin,
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
      { encoding: "utf8" }
    ).trim()
  );

const makeSilenceWav = (outPath, sec) => {
  execFileSync(ffmpegBin, [
    "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono",
    "-t", sec.toFixed(4), "-acodec", "pcm_s16le", outPath,
  ]);
};

const concatEntries = [];
const partTimeline = [];
let tCursor = 0;

for (let pIdx = 0; pIdx < partFiles.length; pIdx++) {
  const partName = partFiles[pIdx];
  const partPath = path.join(audioDir, partName);
  const rawDur = getDuration(partPath);
  const partStart = tCursor;

  if (pIdx > 0 && chapterPauseSec > 0) {
    const chapGap = path.join(tmpDir, `chap_gap_${pIdx}.wav`);
    makeSilenceWav(chapGap, chapterPauseSec);
    concatEntries.push(`file '${chapGap.replace(/\\/g, "/")}'`);
    tCursor += chapterPauseSec;
  }

  let windows = [{ start: 0, end: rawDur }];
  if (!skipTrim) {
    const silRes = spawnSync(
      ffmpegBin,
      ["-i", partPath, "-af", `silencedetect=noise=${noiseDb}dB:d=${(maxPauseSec + 0.005).toFixed(3)}`, "-f", "null", "-"],
      { encoding: "utf8" }
    );
    const log = `${silRes.stdout || ""}\n${silRes.stderr || ""}`;
    const starts = [...log.matchAll(/silence_start:\s*([0-9.]+)/g)].map((m) => parseFloat(m[1]));
    const ends = [...log.matchAll(/silence_end:\s*([0-9.]+)/g)].map((m) => parseFloat(m[1]));
    const detected = starts
      .map((s, i) => ({ s, e: ends[i] ?? rawDur }))
      .filter((w) => w.e - w.s > maxPauseSec);

    if (detected.length > 0) {
      windows = [];
      let cur = 0;
      for (const sil of detected) {
        const wEnd = Math.min(rawDur, sil.s + 0.015);
        if (wEnd - cur > 0.04) windows.push({ start: cur, end: wEnd });
        cur = Math.max(cur, sil.e - 0.015);
      }
      if (rawDur - cur > 0.04) windows.push({ start: cur, end: rawDur });
    }
  }

  for (let wIdx = 0; wIdx < windows.length; wIdx++) {
    if (wIdx > 0) {
      const gapPath = path.join(tmpDir, `gap_${pIdx}_${wIdx}.wav`);
      makeSilenceWav(gapPath, targetPauseSec);
      concatEntries.push(`file '${gapPath.replace(/\\/g, "/")}'`);
      tCursor += targetPauseSec;
    }

    const w = windows[wIdx];
    const segWav = path.join(tmpDir, `seg_${pIdx}_${wIdx}.wav`);
    const af =
      Math.abs(rate - 1.0) < 0.001
        ? `atrim=start=${w.start.toFixed(4)}:end=${w.end.toFixed(4)},asetpts=PTS-STARTPTS`
        : `atrim=start=${w.start.toFixed(4)}:end=${w.end.toFixed(4)},asetpts=PTS-STARTPTS,atempo=${rate}`;

    execFileSync(ffmpegBin, [
      "-y", "-loglevel", "error", "-i", partPath, "-af", af,
      "-ac", "1", "-ar", "44100", "-acodec", "pcm_s16le", segWav,
    ]);
    applyPcmEdgeFade(segWav, 5);
    concatEntries.push(`file '${segWav.replace(/\\/g, "/")}'`);
    tCursor += getDuration(segWav);
  }

  partTimeline.push({
    part: partName,
    timelineStartSec: Number(partStart.toFixed(4)),
    timelineEndSec: Number(tCursor.toFixed(4)),
    startFrame: Math.round(partStart * fps),
    endFrame: Math.round(tCursor * fps),
  });
}

const concatTxt = path.join(tmpDir, "concat.txt");
fs.writeFileSync(concatTxt, concatEntries.join("\n"), "utf8");

const joinedWav = path.join(tmpDir, "joined-raw.wav");
execFileSync(ffmpegBin, [
  "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", concatTxt,
  "-acodec", "pcm_s16le", joinedWav,
]);

const outWav = path.join(audioDir, "voiceover-master.wav");
const outMp3 = path.join(audioDir, "voiceover-master.mp3");

execFileSync(ffmpegBin, [
  "-y", "-loglevel", "error", "-i", joinedWav,
  "-af", `loudnorm=I=${lufsTarget}:TP=-1.0:LRA=6`,
  "-ar", "48000", "-ac", "1", "-acodec", "pcm_s16le", outWav,
]);

execFileSync(ffmpegBin, [
  "-y", "-loglevel", "error", "-i", outWav,
  "-c:a", "libmp3lame", "-b:a", "192k", outMp3,
]);

const totalDurationSec = getDuration(outMp3);
const segmentsJsonPath = path.join(audioDir, "stitched-segments.json");
fs.writeFileSync(
  segmentsJsonPath,
  JSON.stringify(
    {
      fps,
      totalDurationSec: Number(totalDurationSec.toFixed(4)),
      totalFrames: Math.ceil(totalDurationSec * fps),
      lufsTarget,
      parts: partTimeline,
    },
    null,
    2
  ),
  "utf8"
);

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log(`[STITCHED] ${partFiles.length} parts -> voiceover-master.wav / .mp3 (${totalDurationSec.toFixed(2)}s @ ${lufsTarget} LUFS)`);
