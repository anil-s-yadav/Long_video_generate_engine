# Remotion YouTube 16:9 Long-Form Documentary Engine

A high-performance **16:9 Full HD (`1920×1080`, `30fps`)** YouTube long-form documentary video engine built with **Remotion, React, and TypeScript**, optimized to render multi-chapter 4–10 minute videos (`9,000–18,000+` frames) cleanly with Hindi Devanagari typography, procedural SFX, and two-laptop GitHub syncing.

---

## 1. Prerequisites

- **Node.js** (v18+ or v20+) and **npm**
- **Python 3** (used by `scripts/prepare_audio.py` for multi-part audio stitching and normalization)
- **FFmpeg / FFprobe** — automatically uses Remotion's bundled binary inside `node_modules/@remotion/compositor-win32-x64-msvc/` when available, or falls back to `ffmpeg` / `ffprobe` on your system `PATH`
- **Optional Hindi Word-Level Auto-Subtitles:** Install either [`faster-whisper`](https://github.com/SYSTRAN/faster-whisper) (recommended) or `openai-whisper` in Python so `npm run prep-audio` populates word-level Devanagari timestamps automatically (`model="small"`, `language="hi"`). Without Whisper installed, `prep-audio` still stitches audio and writes chapter timings cleanly with `words: []`.

---

## 2. Project Setup (First-Time & Second Laptop)

```bash
git clone https://github.com/anil-s-yadav/Long_video_generate_engine.git
cd Long_video_generate_engine
npm install
```

Optional: synthesize procedural WAV SFX files if any are missing in `public/sfx/`:

```bash
npm run gen-sfx
```

Verify the setup builds and samples 6 preview frames:

```bash
npm run typecheck
npm run qa:stills
```

---

## 3. Repository Structure

```text
Long_video_generate_engine/
├── public/
│   ├── petrol-pump/              # One kebab-case folder per episode (part*.wav, master_vo.mp3, clips, stills)
│   ├── bgm/                      # Shared background music tracks (tracked in Git)
│   └── sfx/                      # Shared sound effects library (tracked in Git)
├── raw-assets/                   # Optional heavy scratch/source media >90 MB (git-ignored)
├── scripts/
│   ├── prepare_audio.py          # Normalize (-14 LUFS), stitch part*.wav -> master_vo.mp3 + manifest
│   ├── generate_sfx.mjs          # Procedural SFX generator (whoosh, pop, thud, chime, tick)
│   ├── normalize-public.js       # Enforces clean kebab-case folder names under public/
│   ├── render-qa-stills.mjs      # Fast 6-frame 1920x1080 QA PNG sampler -> out/qa/
│   ├── render-longform.mjs       # Draft (720p) & Final (1080p) staged Remotion renderer -> out/
│   ├── git-sync-check.mjs        # Checks GitHub file size safety (<90 MB) and public/ naming
│   └── new-episode.js            # Episode scaffolding helper
├── src/
│   ├── Root.tsx                  # Registers LongFormEpisode (1920x1080, 30fps) & thumbnail Stills
│   ├── engine/
│   │   ├── LongFormEpisode.tsx   # Master episode runner with <Sequence premountFor={15}> unmounting
│   │   ├── VideoScene.tsx        # Fullscreen 16:9 <OffthreadVideo> + zoom/vignette/loop handling
│   │   ├── StillScene.tsx        # 2.5D Ken Burns / pan presets on static 16:9 PNG/JPG art
│   │   ├── MathBoardScene.tsx    # "ledger", "bar-compare", and "split-visual" data boards
│   │   ├── LongFormTemplates.tsx # HeroClipScene, StillKenBurnsScene, SplitDataScene templates
│   │   ├── perfHelpers.ts        # resolveLongFormAsset(), time/frame helpers
│   │   ├── tokens.ts             # Design tokens (#0A121C dark bg, #FACC15 gold, 64px safe margin, 110px bottom reserve)
│   │   └── audio/                # bgmMap.ts, sfxMap.ts (27 SFX keys), AudioEngine.tsx
│   ├── components/
│   │   ├── OverlayKit.tsx        # ChapterBanner, CalloutBadge, ChapterProgressBar
│   │   ├── SubtitleBar.tsx       # O(log N) binary-search Devanagari bottom subtitle bar
│   │   ├── LedgerTable.tsx       # Animated financial breakdown table
│   │   ├── BarChart.tsx          # Comparative percentage/value bar charts
│   │   └── fonts.ts              # Noto Sans Devanagari font loading & line-height guards
│   └── episodes/
│       └── ep01_petrol_pump/
│           ├── timeline.ts       # Episode scenes, overlays, math data, manual subtitles & totalFrames
│           ├── audio_manifest.json
│           ├── episode.config.json
│           └── Ep01PetrolPumpThumb.tsx
├── remotion.config.ts            # JPEG frame format (q=92), h264, yuv420p, crf=19, concurrency=50%
├── .gitignore                    # Ignores node_modules/, out/, .remotion-tmp/, raw-assets/, master_vo.wav
├── .gitattributes                # Cross-laptop LF text normalization & binary media tracking
└── package.json
```

---

## 4. How the Engine Works

### A. Asset Layout (`public/<episode-folder>/`)
Each episode keeps its completed assets inside **one `kebab-case` folder** directly under `public/` (for example, `public/petrol-pump/`):
- Voiceover parts (`part1.wav`, `part2.wav`, `part3.wav`, ...)
- Generated stitched voiceover (`master_vo.mp3` + local `master_vo.wav`)
- Hero 16:9 MP4 clips and static 16:9 PNG/JPG stills

Shared tracks stay outside episode folders in `public/bgm/` and `public/sfx/`.  
If a folder is created with spaces or underscores (e.g., `public/petrol pump`), normalize it first:

```bash
npm run clean:public -- --fix
```

### B. Multi-Part Audio Prep (`npm run prep-audio`)
1. `scripts/prepare_audio.py` locates your episode folder in `public/` (auto-matching `--episode`, or set explicitly with `--folder petrol-pump` / `--audio-dir ...`) and scans for `part*.wav` either directly inside `public/<episode-folder>/` or in `<folder>/audio/`.
2. Each part stays at its **natural `1.0x` voiceover pace** (no `atempo` speedup) and is loudness-normalized to **`-14.0 LUFS`** (`TP -1.5 dB`).
3. Parts are joined with **`0.45s` silence gaps** into:
   - `public/<episode-folder>/master_vo.wav` (48 kHz mono PCM, git-ignored for local speed/quality)
   - `public/<episode-folder>/master_vo.mp3` (192 kbps MP3, committed to Git for fast cross-laptop sync)
4. Optional Whisper runs on `master_vo.wav` for Devanagari word timestamps.
5. Outputs chapter boundaries, duration, total frames (`30fps`), audio paths, and words into `src/episodes/<episode>/audio_manifest.json`.

Useful options:

```bash
python scripts/prepare_audio.py --folder petrol-pump --episode ep01_petrol_pump --bgm bgm/noir-mystery.mp3
```

### C. Episode Timeline & Scene Rendering
- `src/episodes/ep01_petrol_pump/timeline.ts` exports `EP01_TIMELINE`, reading `audio_manifest.json` (`masterVoPath`, `bgmPath`, `totalFrames`, `words`) and declaring an ordered `scenes` array.
- `resolveLongFormAsset(fileOrPath, episodeFolder)` in `src/engine/perfHelpers.ts` automatically resolves bare filenames (e.g., `"clip1.mp4"` -> `petrol-pump/clip1.mp4`) or direct `public/` relative paths (`"bgm/noir-mystery.mp3"`).
- `LongFormEpisode.tsx` renders:
  1. Hero master voiceover (`Audio` at volume `1.0`) and optional BGM (`0.07` volume with fade-in/out).
  2. Each scene inside `<Sequence from={scene.startFrame} durationInFrames={scene.durationFrames} premountFor={15}>` so inactive `<OffthreadVideo muted />` decoders unmount immediately after each scene ends, keeping memory flat on 5–10 minute renders.
  3. Built-in scene renderers (`kind: "video" | "still" | "math"`):
     - **`video` (`VideoScene`):** Fullscreen `1920×1080` clip with GPU scale interpolation, vignette gradient, and automatic slow-playback (`>= 0.82x`) or seamless `<Loop>` when a beat exceeds clip length.
     - **`still` (`StillScene`):** GPU `translate3d` + `scale` presets (`zoom-in`, `zoom-out`, `pan-left`, `pan-right`, `slow-push`) over static artwork.
     - **`math` (`MathBoardScene`):** Supports `"ledger"` (animated ₹ calculations), `"bar-compare"` (animated comparisons), and `"split-visual"` (media + KPI bullet cards).
  4. Scene overlays (`ChapterBanner`, `CalloutBadge`, `WidgetSfx`), the bottom `SubtitleBar` (`O(log N)` binary search over active frame chunks), and a 4px gold `ChapterProgressBar`.

### D. Long-Form Performance Safeguards
- **`remotion.config.ts`:** Encodes intermediate frames as `jpeg` (quality `92`) with `h264`, `yuv420p`, `crf: 19`, and `50%` CPU concurrency to prevent headless Chromium OOM crashes.
- **Staging Isolation:** `scripts/render-qa-stills.mjs` and `scripts/render-longform.mjs` stage directory junctions inside `.remotion-tmp/` for directories in `public/` before bundling and clean up fast.
- **No Heavy CSS Blurs:** Avoids full-frame `backdropFilter: "blur(...)"` and non-GPU layout animations (`width`, `height`, `top`, `left`); uses semi-opaque panels (`rgba(10, 18, 28, 0.90)`) and GPU `transform`/`opacity`.

---

## 5. Typical Production Workflow

1. **Create / prepare episode assets folder:** Drop `part1.wav`, `part2.wav`, `part3.wav`, clips, and stills into `public/<episode-folder>/` (e.g., `public/petrol-pump/`). Run `npm run clean:public -- --fix` if needed.
2. **Stitch & normalize audio:** Run `npm run prep-audio` to generate `master_vo.mp3` and update `audio_manifest.json`.
3. **Edit timeline:** Define scenes, chapter banners, math boards, SFX cues, and subtitles in `src/episodes/ep01_petrol_pump/timeline.ts` matching `chapters` / timestamps from `audio_manifest.json`.
4. **Live preview & TypeScript check:**
   ```bash
   npm run typecheck
   npm run studio
   ```
5. **Fast 6-frame visual QA:** Renders `out/qa/qa_1_f*.png`..`qa_6_f*.png` (`1920×1080`) in seconds:
   ```bash
   npm run qa:stills
   ```
6. **Draft check render (`720p`, `crf=26`, `ultrafast`):** Outputs `out/draft_720p.mp4`:
   ```bash
   npm run render:draft
   ```
7. **Final release render (`1080p`, `crf=19`, `veryfast`):** Outputs `out/final_1080p.mp4`:
   ```bash
   npm run render:final
   ```

---

## 6. All NPM Scripts

| Command | Script | What It Does |
| --- | --- | --- |
| `npm run prep-audio` | `scripts/prepare_audio.py` | Normalizes & stitches `part*.wav` (`-14 LUFS`, `1.0x`), writes `master_vo.mp3` + `audio_manifest.json` |
| `npm run gen-sfx` | `scripts/generate_sfx.mjs` | Synthesizes `whoosh.wav`, `pop.wav`, `thud.wav`, `chime.wav`, `tick.wav` into `public/sfx/` |
| `npm run clean:public` | `scripts/normalize-public.js` | Audits/fixes `public/` episode folder names to `kebab-case` (pass `-- --fix` to rename) |
| `npm run sync:check` | `scripts/git-sync-check.mjs` | Checks tracked/unignored file sizes (`>=90 MB` fail) & `public/` folder names before Git push |
| `npm run typecheck` | `tsc --noEmit` | Runs TypeScript static verification |
| `npm run studio` | `remotion studio src/index.ts` | Opens interactive Remotion Studio preview (`start`, `dev`, `preview` aliases) |
| `npm run qa:stills` | `scripts/render-qa-stills.mjs` | Renders 6 sampled `1920×1080` PNG stills across the timeline to `out/qa/` |
| `npm run render:draft` | `scripts/render-longform.mjs --draft` | Renders 720p draft MP4 (`out/draft_720p.mp4`) |
| `npm run render:final` | `scripts/render-longform.mjs --final` | Renders Full HD 1080p H.264 MP4 (`out/final_1080p.mp4`) |
| `npm run new:episode` | `scripts/new-episode.js` | Scaffolds a new episode directory under `src/episodes/` + `public/<episode-folder>/` |
| `npm run slice:broll` | `scripts/slice-broll.js` | Helper script for slicing long B-roll footage |
| `npm run render` | `scripts/smart-render.js` | Staged episode-scoped renderer (`<slug>` + optional `--draft`) |

---

## 7. Two-Laptop GitHub Sync Workflow

- **Kept in Git:** `src/`, `scripts/`, `public/bgm/`, `public/sfx/`, `public/<episode-folder>/` (`part*.wav`, `master_vo.mp3`, clips, stills), `package.json`, `package-lock.json`, `.gitignore`, `.gitattributes`.
- **Ignored locally:** `node_modules/`, `out/`, `.render-cache/`, `.remotion-tmp/`, `.remotion/`, `raw-assets/`, uncompressed `public/**/master_vo.wav` (prevents hitting GitHub's 100 MB file limit), Python `.venv/` & `__pycache__/`, OS/editor metadata (`.DS_Store`, `Thumbs.db`, `.vscode/`).

**Push completed work from Laptop 1:**

```bash
npm run sync:check
git add -A
git commit -m "Update episode assets and timeline"
git push origin main
```

**Resume on Laptop 2:**

```bash
git pull origin main
npm install
npm run qa:stills
```
