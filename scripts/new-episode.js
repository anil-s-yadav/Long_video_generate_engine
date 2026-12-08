#!/usr/bin/env node
/**
 * High-Retention YouTube 16:9 Long-Form Episode Generator (1920x1080, 60fps)
 *
 * Scaffolds a ready-to-render 16:9 YouTube Long-Form video (`1920x1080`, `60fps`) + Thumbnail Still
 * wired to:
 *   - Canonical `kebab-case` public/<slug>/ (auto-adopts Space / snake_case dropped folders)
 *   - Centralized BGM from public/bgm/ (`src/engine/audio/bgmMap.ts`)
 *   - `SceneStage` + `EditFX` primitives (`PunchZoom`, `WhipCut`, `ImpactFlash`, `HudBadge`, `WordPunch`, `CounterPunch`)
 *   - Landscape Safe Zone (`6%` border margins, lower-third & split layout clearance)
 *   - Natural broadcast outro (`seamlessLoop={false}`) + `episode.config.json` for `npm run render -- <slug>`
 *
 * Usage:
 *   npm run new:episode ai-agents-explained -- --title="WHY AI AGENTS WORK" --bgm=investigativePulse
 */

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const rawSlug = args.find((a) => !a.startsWith("--"));

if (!rawSlug) {
  console.error(
    'Usage: npm run new:episode <slug> [--title="HEADLINE"] [--fps=60] [--bgm=investigativePulse]'
  );
  process.exit(1);
}

const toKebabSlug = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");

const slug = rawSlug.toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^[-_]+|[-_]+$/g, "");
const pascal = slug
  .split(/[-_]/)
  .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
  .join("");
const prefixUpper = pascal.toUpperCase();

const getArg = (prefix, fallback) => {
  const f = args.find((a) => a.startsWith(prefix));
  return f ? f.slice(prefix.length) : fallback;
};

const VALID_BGMS = ["suspenseMystery", "investigativePulse", "noirMystery", "rainThriller"];
const bgmArg = getArg("--bgm=", "investigativePulse");
const bgmKey = VALID_BGMS.includes(bgmArg) ? bgmArg : "investigativePulse";
const title = getArg("--title=", slug.replace(/-/g, " ").toUpperCase());
const fps = Number(getArg("--fps=", "60"));

// Starter multi-chapter structure @ 60fps (adjust via timeline.ts after ffmpeg silencedetect)
const s1Frames = Math.round(15 * fps);
const s2Frames = Math.round(25 * fps);
const s3Frames = Math.round(20 * fps);
const totalFrames = s1Frames + s2Frames + s3Frames;

const publicRoot = path.join(ROOT, "public");
const publicDir = path.join(publicRoot, "assets");
const scenesDir = path.join(ROOT, "src", "episodes", slug);
const thumbFile = path.join(scenesDir, `${pascal}Thumb.tsx`);
const rootTsx = path.join(ROOT, "src", "Root.tsx");

if (fs.existsSync(scenesDir)) {
  console.error(`Episode already exists: ${scenesDir}`);
  process.exit(1);
}

fs.mkdirSync(path.join(publicDir, "audio"), { recursive: true });
fs.mkdirSync(path.join(publicDir, "clips"), { recursive: true });
fs.mkdirSync(path.join(publicDir, "stills"), { recursive: true });
fs.mkdirSync(scenesDir, { recursive: true });

fs.writeFileSync(
  path.join(scenesDir, "episode.config.json"),
  JSON.stringify(
    {
      slug,
      fps,
      compositionId: `${pascal}Video`,
      thumbId: `${pascal}Thumb`,
      outFile: `${slug}.mp4`,
      scenes: [
        { id: 1, name: "Scene1_Hook", start: 0, end: s1Frames - 1 },
        { id: 2, name: "Scene2_ChapterBreakdown", start: s1Frames, end: s1Frames + s2Frames - 1 },
        { id: 3, name: "Scene3_Conclusion", start: s1Frames + s2Frames, end: totalFrames - 1 },
      ],
    },
    null,
    2
  )
);

fs.writeFileSync(
  path.join(scenesDir, "timeline.ts"),
  `/**
 * Voiceover synchronization map for ${pascal}Video (1920x1080 @ ${fps}fps).
 * Update scene windows after measuring voiceover timestamps with ffmpeg silencedetect.
 */
export const ${prefixUpper}_FPS = ${fps};
export const ${prefixUpper}_PLAYBACK_RATE = 1.0;
export const ${prefixUpper}_TOTAL_FRAMES = ${totalFrames};

export const voSecToFrame = (sec: number): number => Math.round(sec * ${prefixUpper}_FPS);

export interface SceneWindow {
  id: number;
  name: string;
  start: number;
  end: number;
  duration: number;
}

export const ${prefixUpper}_SCENES: SceneWindow[] = [
  { id: 1, name: "Scene1_Hook", start: 0, end: ${s1Frames - 1}, duration: ${s1Frames} },
  { id: 2, name: "Scene2_ChapterBreakdown", start: ${s1Frames}, end: ${s1Frames + s2Frames - 1}, duration: ${s2Frames} },
  { id: 3, name: "Scene3_Conclusion", start: ${s1Frames + s2Frames}, end: ${totalFrames - 1}, duration: ${s3Frames} },
];

export const ${prefixUpper}_BGM_DROPOUTS = [
  {
    startSec: 14.2,
    endSec: 15.2,
    dipVolume: 0.015,
    rampSec: 0.2,
  },
];
`
);

// Scene 1: Widescreen Open Hook
fs.writeFileSync(
  path.join(scenesDir, "Scene1_Hook.tsx"),
  `import React from "react";
import {
  FocalSpotlight,
  HudBadge,
  ImpactFlash,
  PunchZoom,
  SceneStage,
  WidgetSfx,
  WordPunch,
} from "../../engine";

export const Scene1_Hook: React.FC = () => {
  return (
    <SceneStage
      mode="macro"
      macroGradient="radial-gradient(circle at 50% 48%, #162235 0%, #070D17 68%, #030509 100%)"
      macroGridColor="rgba(56, 189, 248, 0.08)"
      lightingPreset="night"
      lightingIntensity={0.35}
      shakeAtFrame={[{ frame: 10, intensity: 3, durationFrames: 4 }]}
      transitionIn={{ type: "none" }}
      transitionOut={{ type: "dissolve", frames: 10 }}
    >
      <WidgetSfx sfx="uiPop" from={10} durationInFrames={16} volume={0.18} />
      <ImpactFlash atFrame={10} durationFrames={8} color="#38BDF8" peakOpacity={0.28} />

      <FocalSpotlight innerRadiusPct={42} edgeOpacity={0.66} />

      <PunchZoom
        keyframes={[
          { frame: 0, scale: 1.06 },
          { frame: ${s1Frames - 1}, scale: 1.0 },
        ]}
      >
        <div style={{ width: "100%", height: "100%" }} />
      </PunchZoom>

      <HudBadge text="CHAPTER 01" top="12%" enterFrame={10} />
      <WordPunch text="${title}" color="#FFAE00" fontSize={88} enterFrame={32} top="50%" />
    </SceneStage>
  );
};
`
);

// Scene 2: Widescreen Breakdown Chapter
fs.writeFileSync(
  path.join(scenesDir, "Scene2_ChapterBreakdown.tsx"),
  `import React from "react";
import {
  CounterPunch,
  FocalSpotlight,
  SceneStage,
  WhipCut,
  WidgetSfx,
  WordPunch,
} from "../../engine";

export const Scene2_ChapterBreakdown: React.FC = () => {
  return (
    <SceneStage
      mode="macro"
      macroGradient="radial-gradient(circle at 50% 48%, #181E2E 0%, #070B13 68%, #030508 100%)"
      macroGridColor="rgba(255, 174, 0, 0.07)"
      lightingPreset="neutral"
      lightingIntensity={0.28}
      transitionIn={{ type: "dissolve", frames: 8 }}
      transitionOut={{ type: "dissolve", frames: 8 }}
    >
      <WidgetSfx sfx="softWhoosh" from={8} durationInFrames={16} volume={0.16} />
      <FocalSpotlight innerRadiusPct={44} edgeOpacity={0.64} />

      <WhipCut enterFrame={4} direction="left" durationFrames={10}>
        <CounterPunch to={100} suffix="%" enterFrame={24} rollFrames={36} color="#38BDF8" top="40%" fontSize={124} />
        <WordPunch text="KEY MECHANISM" color="#FACC15" fontSize={76} enterFrame={96} top="64%" />
      </WhipCut>
    </SceneStage>
  );
};
`
);

// Scene 3: Takeaway & Outro
fs.writeFileSync(
  path.join(scenesDir, "Scene3_Conclusion.tsx"),
  `import React from "react";
import {
  FocalSpotlight,
  ImpactFlash,
  SceneStage,
  WidgetSfx,
  WordPunch,
} from "../../engine";

export const Scene3_Conclusion: React.FC = () => {
  return (
    <SceneStage
      mode="macro"
      macroGradient="radial-gradient(circle at 50% 48%, #0D2922 0%, #061410 68%, #020806 100%)"
      macroGridColor="rgba(34, 197, 94, 0.08)"
      lightingPreset="morning-sunbeam"
      lightingIntensity={0.26}
      transitionIn={{ type: "dissolve", frames: 8 }}
      transitionOut={{ type: "dim", frames: 14 }}
    >
      <WidgetSfx sfx="successDing" from={20} durationInFrames={30} volume={0.18} />
      <ImpactFlash atFrame={20} durationFrames={8} color="#22C55E" peakOpacity={0.22} />
      <FocalSpotlight innerRadiusPct={44} edgeOpacity={0.66} />

      <WordPunch text="FINAL TAKEAWAY" color="#22C55E" fontSize={84} enterFrame={24} top="48%" />
    </SceneStage>
  );
};
`
);

// Master Composition
fs.writeFileSync(
  path.join(scenesDir, `${pascal}Video.tsx`),
  `import React from "react";
import { Series } from "remotion";
import { AudioEngine } from "../../engine";
import {
  ${prefixUpper}_BGM_DROPOUTS,
  ${prefixUpper}_PLAYBACK_RATE,
  ${prefixUpper}_SCENES,
} from "./timeline";
import { Scene1_Hook } from "./Scene1_Hook";
import { Scene2_ChapterBreakdown } from "./Scene2_ChapterBreakdown";
import { Scene3_Conclusion } from "./Scene3_Conclusion";

const SCENE_COMPONENTS: React.FC[] = [
  Scene1_Hook,
  Scene2_ChapterBreakdown,
  Scene3_Conclusion,
];

export const ${pascal}Video: React.FC = () => {
  return (
    <div
      style={{
        width: 1920,
        height: 1080,
        backgroundColor: "#04060B",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <AudioEngine
        voiceoverSrc="assets/audio/voiceover-master.mp3"
        voiceoverVolume={1.0}
        playbackRate={${prefixUpper}_PLAYBACK_RATE}
        bgmKey="${bgmKey}"
        bgmVolume={0.09}
        dropouts={${prefixUpper}_BGM_DROPOUTS}
        bgmLoop
        seamlessLoop={false}
      />

      <Series>
        {${prefixUpper}_SCENES.map((scene, idx) => {
          const Comp = SCENE_COMPONENTS[idx];
          return (
            <Series.Sequence key={scene.id} durationInFrames={scene.duration}>
              <Comp />
            </Series.Sequence>
          );
        })}
      </Series>
    </div>
  );
};
`
);

// Matching 16:9 Landscape Thumbnail Still (1920x1080)
fs.writeFileSync(
  thumbFile,
  `import React from "react";
import { AbsoluteFill } from "remotion";
import { montserratFont } from "../../components/paper/fonts";

export const ${pascal}Thumb: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 38% 50%, #1E293B 0%, #090D16 62%, #030508 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "0 120px",
      }}
    >
      <div
        style={{
          fontFamily: montserratFont,
          fontWeight: 900,
          fontSize: 112,
          color: "#FFFFFF",
          WebkitTextStroke: "14px #050608",
          paintOrder: "stroke fill",
          textAlign: "left",
          maxWidth: 1160,
          lineHeight: 1.06,
        }}
      >
        ${title}
      </div>
      <div
        style={{
          marginTop: 30,
          padding: "16px 42px",
          backgroundColor: "#EF4444",
          borderRadius: 18,
          border: "5px solid #FFFFFF",
          fontFamily: montserratFont,
          fontWeight: 900,
          fontSize: 56,
          color: "#FFFFFF",
        }}
      >
        FULL BREAKDOWN
      </div>
    </AbsoluteFill>
  );
};
`
);

// Auto-wire 1920x1080 composition + still into src/Root.tsx cleanly
let rootContent = fs.readFileSync(rootTsx, "utf8");
const importAnchor = "// __AUTO_EPISODE_IMPORTS__";
const compAnchor = "{/* __AUTO_EPISODES__ */}";

if (rootContent.includes(importAnchor) && rootContent.includes(compAnchor)) {
  const newImports =
    `import { ${pascal}Video } from "./episodes/${slug}/${pascal}Video";\n` +
    `import { ${pascal}Thumb } from "./episodes/${slug}/${pascal}Thumb";\n` +
    `import { ${prefixUpper}_FPS, ${prefixUpper}_TOTAL_FRAMES } from "./episodes/${slug}/timeline";\n` +
    importAnchor;

  const newComps =
    `{/* --- Long-Form 16:9: ${pascal} (${fps}fps) --- */}\n` +
    `      <Composition\n` +
    `        id="${pascal}Video"\n` +
    `        component={${pascal}Video}\n` +
    `        durationInFrames={${prefixUpper}_TOTAL_FRAMES}\n` +
    `        fps={${prefixUpper}_FPS}\n` +
    `        width={1920}\n` +
    `        height={1080}\n` +
    `      />\n` +
    `      <Still\n` +
    `        id="${pascal}Thumb"\n` +
    `        component={${pascal}Thumb}\n` +
    `        width={1920}\n` +
    `        height={1080}\n` +
    `      />\n\n      ` +
    compAnchor;

  rootContent = rootContent.replace(importAnchor, newImports).replace(compAnchor, newComps);
  fs.writeFileSync(rootTsx, rootContent);
  console.log(`Registered ${pascal}Video & ${pascal}Thumb (1920x1080) in src/Root.tsx`);
}

console.log(`\nScaffolded 16:9 Long-Form episode "${slug}" [bgmKey=${bgmKey}, ${totalFrames} frames]`);
console.log(`- Fast draft (960x540):   npm run render -- ${slug} --draft`);
console.log(`- Full 1920x1080 render: npm run render -- ${slug}`);
