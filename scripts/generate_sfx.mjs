#!/usr/bin/env node
/**
 * Zero-Dependency Procedural Documentary SFX Synthesizer (ESM)
 * Generates clean 44.1kHz mono 16-bit PCM WAV files into `public/sfx/`:
 *   - whoosh.wav (0.15 vol recommended)
 *   - pop.wav    (0.20 vol recommended)
 *   - thud.wav   (0.22 vol recommended)
 *   - chime.wav  (0.22 vol recommended)
 *   - tick.wav   (0.12 vol recommended)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const SFX_DIR = path.join(ROOT, "public", "sfx");
const SAMPLE_RATE = 44100;

function writeMonoWav(filePath, samples) {
  const numSamples = samples.length;
  const buf = Buffer.alloc(44 + numSamples * 2);

  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + numSamples * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
}

function synthBuffer(durationSec, fn, seed) {
  const len = Math.floor(durationSec * SAMPLE_RATE);
  const samples = new Float32Array(len);
  const rng = createRng(seed);
  for (let i = 0; i < len; i++) {
    samples[i] = fn(i / SAMPLE_RATE, durationSec, rng);
  }
  const fade = Math.min(Math.floor(0.005 * SAMPLE_RATE), Math.floor(len / 4));
  for (let i = 0; i < fade; i++) {
    const g = i / Math.max(1, fade);
    samples[i] *= g;
    samples[len - 1 - i] *= g;
  }
  return samples;
}

const PROCEDURAL_SFX = {
  // Soft filtered air transition (vol ~0.15)
  "whoosh.wav": () => {
    let lp1 = 0;
    let lp2 = 0;
    return synthBuffer(
      0.34,
      (t, d, rng) => {
        const arc = Math.sin((Math.PI * t) / d);
        const raw = rng();
        lp1 = lp1 * 0.86 + raw * 0.14;
        lp2 = lp2 * 0.72 + lp1 * 0.28;
        const body = Math.sin(2 * Math.PI * (240 + 180 * arc) * t) * 0.12;
        return (lp2 * 1.15 + body) * Math.pow(arc, 1.35) * 0.65;
      },
      101
    );
  },

  // Crisp callout / bullet entrance pop (vol ~0.20)
  "pop.wav": () =>
    synthBuffer(
      0.085,
      (t) => {
        const freq = 340 + 480 * Math.exp(-t * 58);
        const env = Math.exp(-t * 52) * Math.min(1, t / 0.003);
        return Math.sin(2 * Math.PI * freq * t) * env * 0.72;
      },
      202
    ),

  // Documentary shock / expense punch thud (vol ~0.22)
  "thud.wav": () =>
    synthBuffer(
      0.24,
      (t, _d, rng) => {
        const subFreq = 46 + 98 * Math.exp(-t * 28);
        const body = Math.sin(2 * Math.PI * subFreq * t) * Math.exp(-t * 16);
        const click = rng() * Math.exp(-t * 110) * 0.24;
        return (body * 0.82 + click) * 0.78;
      },
      303
    ),

  // Positive math / profit reveal chime (vol ~0.22)
  "chime.wav": () =>
    synthBuffer(
      0.52,
      (t) => {
        const env1 = Math.exp(-t * 6.8);
        const env2 = Math.exp(-Math.max(0, t - 0.055) * 6.2);
        const n1 = Math.sin(2 * Math.PI * 880 * t) * 0.45 * env1;
        const n2 = (t >= 0.055 ? Math.sin(2 * Math.PI * 1318.5 * (t - 0.055)) * 0.48 * env2 : 0);
        const shimmer = Math.sin(2 * Math.PI * 2637 * t) * 0.12 * env2;
        return (n1 + n2 + shimmer) * 0.65;
      },
      404
    ),

  // Subtle counter / calculator tick (vol ~0.12)
  "tick.wav": () =>
    synthBuffer(
      0.045,
      (t, _d, rng) => {
        const freq = 1800 * Math.exp(-t * 90) + 750;
        const osc = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 140);
        const snap = rng() * Math.exp(-t * 220) * 0.28;
        return (osc * 0.7 + snap) * 0.62;
      },
      505
    ),
};

fs.mkdirSync(SFX_DIR, { recursive: true });
for (const [filename, build] of Object.entries(PROCEDURAL_SFX)) {
  const outPath = path.join(SFX_DIR, filename);
  writeMonoWav(outPath, build());
  console.log(`[gen-sfx] Wrote public/sfx/${filename}`);
}
console.log("[gen-sfx] Done: all 5 procedural documentary WAV files ready.");
