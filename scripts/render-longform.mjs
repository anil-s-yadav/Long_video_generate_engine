#!/usr/bin/env node
/**
 * Master 16:9 Long-Form Renderer (Memory-Safe Episode-Scoped Bundle)
 *   --draft -> out/draft_720p.mp4 (scale=0.6667, crf=26)
 *   --final -> out/final_1080p.mp4 (scale=1, crf=19)
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, selectComposition } from "@remotion/renderer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const isDraft = args.includes("--draft");
const compId = args.find((a) => !a.startsWith("--")) || "LongFormEpisode";

const TMP_SYS = path.join(ROOT, ".remotion-tmp", "sys-temp");
const STAGE_DIR = path.join(ROOT, ".remotion-tmp", "render-stage");
const OUT_DIR = path.join(ROOT, "out");
const outFile = path.join(OUT_DIR, isDraft ? "draft_720p.mp4" : "final_1080p.mp4");

fs.mkdirSync(TMP_SYS, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });
process.env.TEMP = TMP_SYS;
process.env.TMP = TMP_SYS;

fs.rmSync(STAGE_DIR, { recursive: true, force: true });
fs.mkdirSync(STAGE_DIR, { recursive: true });
for (const entry of fs.readdirSync(path.join(ROOT, "public"), { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const srcSub = path.join(ROOT, "public", entry.name);
  fs.symlinkSync(srcSub, path.join(STAGE_DIR, entry.name), process.platform === "win32" ? "junction" : "dir");
}

const serveUrl = await bundle({
  entryPoint: path.join(ROOT, "src", "index.ts"),
  publicDir: STAGE_DIR,
});
const browser = await openBrowser("chrome");
const halfCpuConcurrency = Math.max(1, Math.floor(os.cpus().length / 2));

try {
  const comp = await selectComposition({ serveUrl, id: compId, puppeteerInstance: browser });
  let lastPct = -10;
  await renderMedia({
    composition: comp,
    serveUrl,
    puppeteerInstance: browser,
    outputLocation: outFile,
    codec: "h264",
    imageFormat: "jpeg",
    jpegQuality: 92,
    pixelFormat: "yuv420p",
    crf: isDraft ? 26 : 19,
    scale: isDraft ? 0.6667 : 1,
    x264Preset: isDraft ? "ultrafast" : "veryfast",
    concurrency: halfCpuConcurrency,
    overwrite: true,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct >= lastPct + 10 || pct === 100) {
        lastPct = pct;
        console.log(`[render:${isDraft ? "draft" : "final"}] ${pct}%`);
      }
    },
  });
  console.log(`[DONE] Rendered ${path.relative(ROOT, outFile)}`);
} finally {
  await browser.close({ silent: true });
  fs.rmSync(path.join(ROOT, ".remotion-tmp"), { recursive: true, force: true });
}
