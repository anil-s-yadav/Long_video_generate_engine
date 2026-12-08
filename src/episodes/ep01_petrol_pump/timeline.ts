import audioManifest from "./audio_manifest.json";
import type { MathBarItem, MathLedgerLine, MathSplitBullet } from "../../engine/MathBoardScene";
import type { StillMotionPreset } from "../../engine/StillScene";
import type { BadgeQuadrant } from "../../components/OverlayKit";
import type { SubtitleChunk, WordCue } from "../../components/SubtitleBar";
import type { SfxKey } from "../../engine/audio/sfxMap";

export interface SceneOverlayCue {
  chapterBanner?: {
    text: string;
    subtitle?: string;
    enterFrame?: number;
    exitFrame?: number;
  };
  calloutBadges?: {
    text: string;
    quadrant?: BadgeQuadrant;
    tone?: "gold" | "red" | "green" | "teal";
    enterFrame?: number;
    exitFrame?: number;
  }[];
  sfx?: {
    key: SfxKey;
    fromFrame: number;
    volume?: number;
  }[];
}

export type LongFormSceneSpec = SceneOverlayCue & {
  id: string;
  startFrame: number;
  durationFrames: number;
} & (
    | {
        kind: "video";
        clip?: string;
        clipDurationFrames?: number;
        zoomEnd?: number;
      }
    | {
        kind: "still";
        still?: string;
        motion?: StillMotionPreset;
        dimOverlay?: number;
      }
    | {
        kind: "math";
        layout: "ledger" | "bar-compare" | "split-visual";
        title: string;
        subtitle?: string;
        ledgerLines?: MathLedgerLine[];
        bars?: MathBarItem[];
        still?: string;
        clip?: string;
        bullets?: MathSplitBullet[];
      }
  );

export interface EpisodeTimelineConfig {
  episodeId: string;
  episodeFolder: string;
  title: string;
  fps: number;
  width: number;
  height: number;
  showSubtitles: boolean;
  hasMasterVo: boolean;
  masterVoPath: string;
  hasBgm: boolean;
  bgmPath: string;
  bgmVolume: number;
  chapterStartFrames: number[];
  scenes: LongFormSceneSpec[];
  subtitleChunks: SubtitleChunk[];
  words: WordCue[];
  totalFrames: number;
}

/**
 * EP01: Petrol Pump Documentary (`1920x1080`, `30fps`)
 * 15-second (450 frames @ 30fps) placeholder test timeline verifying Hindi typography,
 * strict <Sequence premountFor={15}> unmounting, and all 3 MathBoard layouts cleanly.
 * Replace / expand once `npm run prep-audio` generates full audio_manifest.json timings.
 */
export const EP01_TIMELINE: EpisodeTimelineConfig = {
  episodeId: "ep01_petrol_pump",
  episodeFolder: "petrol-pump",
  title: "पेट्रोल पंप का असली मुनाफा गणित",
  fps: 30,
  width: 1920,
  height: 1080,
  showSubtitles: true,
  hasMasterVo: Boolean(audioManifest.hasMasterVo),
  masterVoPath: audioManifest.masterVoPath || "petrol-pump/master_vo.mp3",
  hasBgm: Boolean(audioManifest.hasBgm),
  bgmPath: audioManifest.bgmPath || "petrol-pump/bgm.mp3",
  bgmVolume: typeof audioManifest.bgmVolume === "number" ? audioManifest.bgmVolume : 0.07,
  chapterStartFrames: [0, 150, 300],
  totalFrames:
    audioManifest.hasMasterVo && audioManifest.totalFrames > 0
      ? audioManifest.totalFrames
      : 450,
  words: (audioManifest.words || []) as WordCue[],
  scenes: [
    {
      id: "scene-1-hook",
      kind: "still",
      motion: "zoom-in",
      dimOverlay: 0.3,
      startFrame: 0,
      durationFrames: 150,
      chapterBanner: {
        text: "अध्याय 1 • वॉल्यूम का भ्रम",
        subtitle: "बाहर से दिखने वाली कमाई बनाम असली सच",
        enterFrame: 6,
        exitFrame: 138,
      },
      calloutBadges: [
        {
          text: "₹4 / लीटर",
          quadrant: "top-right",
          tone: "gold",
          enterFrame: 22,
          exitFrame: 140,
        },
      ],
      sfx: [
        { key: "whoosh", fromFrame: 0, volume: 0.15 },
        { key: "pop", fromFrame: 22, volume: 0.2 },
      ],
    },
    {
      id: "scene-2-ledger",
      kind: "math",
      layout: "ledger",
      title: "मासिक मुनाफा और खर्च खाता",
      subtitle: "पेट्रोल पंप का असली गणित (30fps डॉक्यूमेंट्री डेमो)",
      startFrame: 150,
      durationFrames: 150,
      ledgerLines: [
        { label: "मासिक कुल कमीशन कमाई", amount: 840000, type: "revenue", enterFrame: 12 },
        { label: "स्टाफ, बिजली और EMI खर्च", amount: -180000, type: "expense", enterFrame: 34 },
        { label: "शुद्ध मासिक मुनाफा", amount: 660000, type: "net", enterFrame: 58 },
      ],
      calloutBadges: [
        {
          text: "-₹1,80,000 EMI",
          quadrant: "top-right",
          tone: "red",
          enterFrame: 34,
          exitFrame: 142,
        },
      ],
      sfx: [
        { key: "tick", fromFrame: 12, volume: 0.12 },
        { key: "thud", fromFrame: 34, volume: 0.22 },
        { key: "chimeWav", fromFrame: 58, volume: 0.22 },
      ],
    },
    {
      id: "scene-3-bar-compare",
      kind: "math",
      layout: "bar-compare",
      title: "मार्जिन तुलना: ईंधन बनाम ऑयल",
      subtitle: "असली मुनाफा कहाँ छुपा है?",
      startFrame: 300,
      durationFrames: 150,
      bars: [
        { label: "पेट्रोल मार्जिन", percentage: 4, displayLabel: "4%", color: "#FF3B30" },
        { label: "इंजन ऑयल मार्जिन", percentage: 30, displayLabel: "30%", color: "#22C55E" },
      ],
      calloutBadges: [
        {
          text: "7.5x ज़्यादा मुनाफा",
          quadrant: "top-right",
          tone: "green",
          enterFrame: 36,
          exitFrame: 142,
        },
      ],
      sfx: [
        { key: "whoosh", fromFrame: 0, volume: 0.15 },
        { key: "chimeWav", fromFrame: 36, volume: 0.22 },
      ],
    },
  ],
  subtitleChunks: [
    {
      text: "बाहर से पेट्रोल पंप पर भारी भीड़ दिखती है",
      startFrame: 6,
      endFrame: 142,
    },
    {
      text: "लेकिन ₹1,80,000 के मासिक खर्च के बाद ₹6,60,000 बचते हैं",
      startFrame: 156,
      endFrame: 292,
    },
    {
      text: "असली खेल 4% पेट्रोल नहीं बल्कि 30% इंजन ऑयल में है",
      startFrame: 306,
      endFrame: 442,
    },
  ],
};

export const EP01_FPS = EP01_TIMELINE.fps;
export const EP01_WIDTH = EP01_TIMELINE.width;
export const EP01_HEIGHT = EP01_TIMELINE.height;
export const EP01_TOTAL_FRAMES = EP01_TIMELINE.totalFrames;
