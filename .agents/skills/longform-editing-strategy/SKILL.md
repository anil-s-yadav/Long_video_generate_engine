---
name: longform-editing-strategy
description: Enforces widescreen, high-retention 16:9 YouTube long-form editing (1920x1080, 60fps, 2-5s dynamic visual shifts, widescreen 6% safe-zone HUD callouts, natural chapter transitions, clean broadcast audio). Read before authoring or editing any episode in src/scenes/<slug>/.
---

# High-Retention YouTube 16:9 Long-Form Strategy (`1920x1080`, `60fps`)

Apply these rules whenever authoring or editing any Remotion episode inside `src/scenes/<slug>/`:

1. **Widescreen Hierarchy & Anti-Clutter:**
   - Leverage `1920×1080` space with crisp single-focus hero shots, clean asymmetric layout (`60%` visual / `40%` metric or diagram), or left-vs-right comparisons instead of cramming paragraphs onto dark cards.
   - Keep `<WordPunch />`, `<HudBadge />`, `<CounterPunch />`, and chapter titles punchy (`1–5` words/numbers) with `>= 6%` horizontal (`x: 115px..1805px`) and `>= 7%` vertical (`y: 75px..1005px`) safe margins.
2. **Continuous Visual Momentum (`2–5s` Visual Changes):**
   - Never leave static visuals frozen beyond `4–5s`. Switch camera angle, scale (`PunchZoom`), diagram highlight, or landscape `clips/*.mp4` B-roll cleanly on chapter sub-beats.
   - Crop horizontal source footage smoothly (`1920×1080`, `-g 12 -bf 0 -an`) via `npm run slice:broll` so `<OffthreadVideo>` seeks rapidly without keyframe lag.
3. **Sample-Locked Audio & Natural Outro:**
   - Measure `silencedetect` timestamps before assigning scene frames so visuals stay 100% locked across multi-minute timelines (`0` cumulative drift).
   - Trim excess dead-air pauses down to `0.08–0.12s` crisp pacing, normalize VO to `-14 LUFS`, keep BGM in `public/bgm/` via `bgmKey` (`0.08–0.11`, dipped on reveals), SFX `<= 0.25`, and finish cleanly (`seamlessLoop={false}`).
