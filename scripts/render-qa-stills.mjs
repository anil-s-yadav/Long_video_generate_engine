#!/usr/bin/env node
/**
 * Fast 6-Frame Long-Form QA Still Renderer (`1920x1080` PNGs -> `out/qa/`)
 * Verifies Hindi Devanagari matras, 16:9 margins, and layouts in seconds.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const TMP_SYS = path.join(ROOT, ".remotion-tmp", "sys-temp");
const STAGE_DIR = path.join(ROOT, ".remotion-tmp", "qa-stage");
const QA_OUT = path.join(ROOT, "out", "qa");

fs.mkdirSync(TMP_SYS, { recursive: true });
fs.mkdirSync(QA_OUT, { recursive: true });
process.env.TEMP = TMP_SYS;
process.env.TMP = TMP_SYS;

fs.rmSync(STAGE_DIR, { recursive: true, force: true });
fs.mkdirSync(STAGE_DIR, { recursive: true });
for (const entry of fs.readdirSync(path.join(ROOT, "public"), { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const srcSub = path.join(ROOT, "public", entry.name);
  fs.symlinkSync(srcSub, path.join(STAGE_DIR, entry.name), process.platform === "win32" ? "junction" : "dir");
}

const compId = process.argv[2] || "LongFormEpisode";
const serveUrl = await bundle({
  entryPoint: path.join(ROOT, "src", "index.ts"),
  publicDir: STAGE_DIR,
});
const browser = await openBrowser("chrome");

try {
  const comp = await selectComposition({ serveUrl, id: compId, puppeteerInstance: browser });
  const last = Math.max(1, comp.durationInFrames - 1);
  const sampleFrames = [
    10,
    Math.round(last * 0.18),
    Math.round(last * 0.38),
    Math.round(last * 0.56),
    Math.round(last * 0.78),
    Math.max(1, last - 8),
  ];

  for (let i = 0; i < sampleFrames.length; i++) {
    const f = Math.min(last, sampleFrames[i]);
    const outFile = path.join(QA_OUT, `qa_${i + 1}_f${String(f).padStart(4, "0")}.png`);
    await renderStill({
      composition: comp,
      serveUrl,
      output: outFile,
      frame: f,
      scale: 1,
      puppeteerInstance: browser,
    });
    console.log(`[qa:stills] Rendered ${path.relative(ROOT, outFile)}`);
  }
} finally {
  await browser.close({ silent: true });
  fs.rmSync(path.join(ROOT, ".remotion-tmp"), { recursive: true, force: true });
}
