# Remotion YouTube 16:9 Long-Form Video Production Engine

A structured long-form YouTube (`1920×1080`, `16:9`, `60fps`) engine built with **Remotion + React + TypeScript**.

## Folder Structure

```text
Long_video_generate_engine/
├── public/
│   ├── assets/
│   │   ├── audio/              <- drop part1.wav, part2.wav, part3.wav (+ optional bgm.mp3)
│   │   ├── clips/              <- 10–12 animated 16:9 hero MP4s
│   │   └── stills/             <- 14–18 static 16:9 PNG/JPG stills
│   ├── sfx/                    <- procedural WAVs (whoosh, chime, stamp, tick) + MP3 SFX
│   └── bgm/                    <- shared background music library
├── scripts/                    <- audio stitcher, loudness normalizer, Whisper sync, SFX gen, renderer
├── src/
│   ├── engine/                 <- reusable 16:9 templates (HeroClipScene, StillKenBurnsScene, SplitDataScene) & helpers
│   ├── components/             <- LedgerTable, BarChart, ChapterBanner, CalloutBadge (+ paper/UI)
│   ├── episodes/
│   │   └── ep01_petrol_pump/
│   │       └── timeline.ts     <- episode-specific script, scenes, and math data
│   └── Root.tsx
└── out/
```

## Quick Commands

```bash
npm run stitch:audio       # Join part1..N WAVs, trim >0.12s dead air & normalize to -14 LUFS
npm run normalize:audio    # EBU R128 loudness normalizer on any single audio track
npm run whisper:sync       # Extract timestamps -> src/episodes/<ep>/whisper-sync.json
npm run sfx:gen            # Generate missing procedural WAV/MP3 foley in public/sfx/
npm run new:episode ep02   # Scaffold a new 1920x1080 episode under src/episodes/
npm run render -- ep01_petrol_pump --draft
npm run render -- ep01_petrol_pump
```
