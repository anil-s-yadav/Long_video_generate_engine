import { staticFile } from "remotion";

export const secToFrames = (sec: number, fps = 60): number => Math.round(sec * fps);

export const framesToSec = (frames: number, fps = 60): number => Number((frames / fps).toFixed(3));

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export const staggerOffset = (index: number, stepFrames: number, startFrame = 0): number =>
  startFrame + Math.max(0, index) * stepFrames;

/**
 * Resolves a filename cleanly inside `public/assets/{audio|clips|stills}/`
 * or accepts full relative `public/` paths and HTTP URLs unchanged.
 */
export const resolveLongFormAsset = (
  category: "audio" | "clips" | "stills",
  fileOrPath: string
): string => {
  const trimmed = fileOrPath.trim();
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) return trimmed;
  if (trimmed.startsWith("assets/")) return staticFile(trimmed);
  return staticFile(`assets/${category}/${trimmed}`);
};

export interface EpisodeSceneWindow {
  id: number;
  name: string;
  start: number;
  end: number;
  duration: number;
  clip?: string;
  still?: string;
  playbackRate?: number;
}

export const sumSceneFrames = (scenes: Pick<EpisodeSceneWindow, "duration">[]): number =>
  scenes.reduce((acc, s) => acc + Math.max(1, s.duration), 0);
