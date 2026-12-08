# 🔄 Reusable On-Demand 16:9 Long-Form Production Workflow

Use this workflow whenever generating a new `1920×1080` (`16:9`, `60fps`) YouTube video in `D:\Long_video_generate_engine`.

---

## 📁 1. Folder Structure

```text
Long_video_generate_engine/
├── public/                 <-- Drop episode assets here
│   ├── bgm/                <-- Shared BGM library (src/engine/audio/bgmMap.ts)
│   ├── sfx/                <-- Shared physical foley SFX (src/engine/audio/sfxMap.ts)
│   └── <episode-slug>/     <-- Canonical kebab-case folder per video
│       ├── voiceover.mp3   (Hero VO at 1.0 volume)
│       ├── clips/          (1920x1080 fast-seek muted proxy B-roll)
│       └── cutouts/        (Optional transparent PNGs)
├── src/
│   ├── scenes/<slug>/      <-- Scene*.tsx, timeline.ts, episode.config.json, *Video.tsx, *Thumb.tsx
│   ├── engine/             <-- SceneStage, EditFX, AudioEngine, CameraRig, Widgets
│   └── Root.tsx            <-- Registered 1920x1080 compositions & thumbnails
└── out/                    <-- Rendered 1920x1080 .mp4 & .png outputs
```

---

## ⚡ 2. Quick Episode Commands

```bash
# 1. Scaffold a new 16:9 (1920x1080, 60fps) episode
npm run new:episode my-topic -- --title="MY TOPIC HOOK" --bgm=investigativePulse

# 2. Trim dead-air pauses and generate frame segments
npm run tighten:vo my-topic

# 3. Slice large B-roll footage into 1920px wide fast-seek proxies
npm run slice:broll public/my-topic/source.mp4 12.5 4.0 public/my-topic/clips/clip1.mp4

# 4. Preview in Remotion Studio
npm run dev

# 5. Fast draft preview (960x540) or Full HD production render (1920x1080)
npm run render -- my-topic --draft
npm run render -- my-topic
```
