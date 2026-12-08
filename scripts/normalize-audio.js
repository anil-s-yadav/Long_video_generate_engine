#!/usr/bin/env node
/**
 * Standalone Broadcast Loudness Normalizer (EBU R128)
 *
 * Normalizes any WAV/MP3 track (voiceover or BGM) using Remotion's bundled FFmpeg.
 *
 * Usage:
 *   npm run normalize:audio public/assets/audio/voiceover-master.wav
 *   npm run normalize:audio public/assets/audio/bgm.mp3 -- --lufs=-22 --tp=-1.5
 */
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const FFMPEG = path.join(ROOT, "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe");
const ffmpegBin = fs.existsSync(FFMPEG) ? FFMPEG : "ffmpeg";

const args = process.argv.slice(2);
const targetArg = args.find((a) => !a.startsWith("--"));
if (!targetArg) {
  console.error("Usage: npm run normalize:audio <audio-path> [--lufs=-14] [--tp=-1.0] [--out=...]");
  process.exit(1);
}

const getArg = (prefix, fallback) => {
  const f = args.find((a) => a.startsWith(prefix));
  return f ? f.slice(prefix.length) : fallback;
};

const inPath = path.isAbsolute(targetArg) ? targetArg : path.join(ROOT, targetArg);
if (!fs.existsSync(inPath)) {
  console.error(`Input audio not found: ${inPath}`);
  process.exit(1);
}

const outArg = getArg("--out=", "");
const outPath = outArg ? (path.isAbsolute(outArg) ? outArg : path.join(ROOT, outArg)) : inPath;
const lufs = Number(getArg("--lufs=", "-14"));
const tp = Number(getArg("--tp=", "-1.0"));
const lra = Number(getArg("--lra=", "6"));

const ext = path.extname(outPath).toLowerCase();
const tmpOut = path.join(path.dirname(outPath), `.norm_${Date.now()}${ext}`);

const ffArgs = [
  "-y",
  "-loglevel",
  "error",
  "-i",
  inPath,
  "-af",
  `loudnorm=I=${lufs}:TP=${tp}:LRA=${lra}`,
];

if (ext === ".mp3") {
  ffArgs.push("-c:a", "libmp3lame", "-b:a", "192k", tmpOut);
} else {
  ffArgs.push("-ar", "48000", "-c:a", "pcm_s16le", tmpOut);
}

execFileSync(ffmpegBin, ffArgs, { stdio: "inherit" });
fs.renameSync(tmpOut, outPath);
console.log(`[NORMALIZED] ${path.relative(ROOT, outPath)} -> ${lufs} LUFS (TP ${tp} dB)`);
