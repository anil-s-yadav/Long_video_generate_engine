# YouTube 16:9 Long-Form Documentary Rules (`1920×1080`, `30fps`)

These rules govern every long-form horizontal documentary in `D:\Long_video_generate_engine` (**Full HD `1920×1080`**, **`30fps`** locked for fast 4–10 minute rendering).

## 1. Performance & Memory Architecture (CRITICAL)
- **`remotion.config.ts`:** `videoImageFormat: 'jpeg'`, `jpegQuality: 92`, `codec: 'h264'`, `pixelFormat: 'yuv420p'`, `crf: 19`, `concurrency: '50%'`.
- **Strict `<Sequence>` Unmounting:** Wrap every scene in `<Sequence from={scene.startFrame} durationInFrames={scene.durationFrames} premountFor={15}>` (`LongFormEpisode.tsx`) so `<OffthreadVideo muted />` decoders unmount cleanly after each scene ends.
- **Zero `backdropFilter` Blurs:** Never use CSS `backdropFilter: "blur(...)"` over 1080p video. Use high-contrast semi-opaque dark panels (`rgba(10, 18, 28, 0.90)`) with `1.5px solid rgba(255, 255, 255, 0.14)` borders and top highlight gradients.
- **GPU Transforms Only:** Animate exclusively with `transform` (`translate3d`, `scale`, `scaleX`) and `opacity`. Do not animate `width`, `height`, `top`, `left`, or frame-by-frame CSS `filter: blur()`.
- **Memoization & Binary Search:** Use `React.memo` / `useMemo` and `O(log N)` binary search (`SubtitleBar.tsx`) for active word/subtitle lookups.

## 2. Folder Layout & Two-Laptop GitHub Hygiene (`public/`)
- **Per-Episode Asset Folder:** Store each episode's completed audio (`part1.wav`, `part2.wav`, `part3.wav`, `master_vo.mp3`), hero MP4s, and 16:9 PNG/JPG stills directly inside **one `kebab-case` folder**: `public/<episode-folder>/` (e.g., `public/petrol-pump/`). Run `npm run clean:public -- --fix` if a dropped folder has spaces or underscores.
- **Shared Audio Libraries Outside Episode Folders:** Common music lives in `public/bgm/` and sound effects live in `public/sfx/`.
- **GitHub Keep vs Ignore:**
  - **Keep in Git (synced across both laptops):** `src/`, `scripts/`, `public/<episode-folder>/` (`part*.wav`, `master_vo.mp3`, final clips/stills), `public/bgm/`, `public/sfx/`, `package.json`, `package-lock.json`.
  - **Ignored by `.gitignore`:** `node_modules/`, `out/`, `.render-cache/`, `.remotion-tmp/`, `.remotion/`, `raw-assets/`, uncompressed `master_vo.wav` (keeps push sizes well below GitHub's 100 MB cap while `master_vo.mp3` stays synced), `.venv/`, logs, and OS/editor files.

## 3. 16:9 Design System & Typography
- **Font:** `@remotion/google-fonts/NotoSansDevanagari` (weights `600–900`, `lineHeight: 1.35`, vertical padding guards so Hindi matras never clip).
- **Safe Margins:** `>= 64px` outer padding on all sides; bottom `110px` reserved for `SubtitleBar` + `4px` `ChapterProgressBar`.
- **Colors:** `#0A121C` background, `rgba(10, 18, 28, 0.90)` panels, `#FACC15` gold, `#FF3B30` red, `#22C55E` green, `#38BDF8` teal, `#FFFFFF` text.

## 4. Audio & Procedural SFX Pipeline
- **Natural Voiceover Pace (`1.0x` As-Is):** Never speed up (`atempo > 1.0`) or alter the speaker's natural pitch/pace — use recorded voiceover timing at `1.0x` as-is (`DEFAULT_PLAYBACK_RATE = 1.0`).
- **Multi-Part Prep:** Drop `part1.wav`, `part2.wav`, `part3.wav` (+ optional `bgm.mp3`) inside `public/<episode-folder>/` and run `npm run prep-audio` (`scripts/prepare_audio.py`) to normalize (`-14 LUFS`, `TP -1.5 dB`), stitch with `0.45s` gaps into `master_vo.mp3` + local `master_vo.wav`, and emit `audio_manifest.json` (`30fps` timestamps).
- **Optional BGM:** `<episode-folder>/bgm.mp3` or `public/bgm/*.mp3` via `--bgm bgm/track.mp3` loops at `0.07` with gentle fade-in/out; omitted cleanly if absent.
- **Procedural SFX (`npm run gen-sfx`):** Synthesizes `whoosh.wav`, `pop.wav`, `thud.wav`, `chime.wav`, and `tick.wav` inside `public/sfx/`.
