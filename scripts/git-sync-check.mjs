#!/usr/bin/env node
/**
 * Two-Laptop GitHub Sync & Asset Hygiene Pre-Flight Check:
 *  - Validates no tracked/unignored file hits GitHub's 100 MB limit (warns >= 50 MB, fails >= 90 MB)
 *  - Audits `public/` directory names via normalize-public rules (no spaces / non-kebab episode dirs)
 *  - Prints kept asset inventory by folder (`bgm/`, `sfx/`, `<episode-folder>/`)
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const LARGE_WARN_MB = 50;
const GITHUB_LIMIT_FAIL_MB = 90;

const gitOut = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard"],
  { cwd: ROOT, encoding: "utf8" }
);

const files = gitOut
  .split(/\r?\n/)
  .map((f) => f.trim())
  .filter(Boolean);

const oversizedFail = [];
const oversizedWarn = [];
const publicStats = new Map();

for (const rel of files) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) continue;
  const bytes = fs.statSync(full).size;
  const mb = bytes / (1024 * 1024);

  if (mb >= GITHUB_LIMIT_FAIL_MB) {
    oversizedFail.push({ rel, mb });
  } else if (mb >= LARGE_WARN_MB) {
    oversizedWarn.push({ rel, mb });
  }

  if (rel.startsWith("public/")) {
    const topDir = rel.split("/")[1] || "root";
    const cur = publicStats.get(topDir) || { count: 0, bytes: 0 };
    cur.count += 1;
    cur.bytes += bytes;
    publicStats.set(topDir, cur);
  }
}

const publicRoot = path.join(ROOT, "public");
const badFolders = [];
if (fs.existsSync(publicRoot)) {
  for (const ent of fs.readdirSync(publicRoot, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    if (ent.name === "bgm" || ent.name === "sfx") continue;
    if (!/^[a-z0-9-]+$/.test(ent.name)) {
      badFolders.push(ent.name);
    }
  }
}

console.log("=== Two-Laptop GitHub Sync Check ===");
console.log(`Tracked + new unignored files: ${files.length}`);
for (const [folder, info] of [...publicStats.entries()].sort()) {
  console.log(`  public/${folder}/ -> ${info.count} files (${(info.bytes / (1024 * 1024)).toFixed(2)} MB)`);
}

if (badFolders.length > 0) {
  console.error(`\n[ERROR] Non-kebab folders in public/: ${badFolders.join(", ")}`);
  console.error("Run: npm run clean:public -- --fix");
  process.exit(1);
}

if (oversizedWarn.length > 0) {
  console.warn(`\n[WARN] Large files >= ${LARGE_WARN_MB} MB (monitor GitHub repo bloat):`);
  for (const w of oversizedWarn) console.warn(`  ${w.mb.toFixed(2)} MB  ${w.rel}`);
}

if (oversizedFail.length > 0) {
  console.error(`\n[FAIL] Files >= ${GITHUB_LIMIT_FAIL_MB} MB risk GitHub's 100 MB push limit:`);
  for (const f of oversizedFail) console.error(`  ${f.mb.toFixed(2)} MB  ${f.rel}`);
  process.exit(1);
}

console.log("\n[OK] Clean for GitHub commit/push across laptops.");
