import { staticFile } from "remotion";

export const secToFrames = (sec: number, fps = 30): number => Math.round(sec * fps);

export const framesToSec = (frames: number, fps = 30): number => Number((frames / fps).toFixed(3));

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export const staggerOffset = (index: number, stepFrames: number, startFrame = 0): number =>
  startFrame + Math.max(0, index) * stepFrames;

/**
 * Resolves an asset cleanly relative to `public/`:
 *  - Accepts direct `public/` relative paths (`"petrol-pump/clip1.mp4"`, `"bgm/noir-mystery.mp3"`)
 *  - Or prepends active `episodeFolder` (`resolveLongFormAsset("clip1.mp4", "petrol-pump") -> staticFile("petrol-pump/clip1.mp4")`)
 */
export const resolveLongFormAsset = (
  fileOrPath: string,
  episodeFolder?: string
): string => {
  const trimmed = fileOrPath.trim();
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) return trimmed;
  if (trimmed.includes("/") || !episodeFolder) return staticFile(trimmed);
  const cleanDir = episodeFolder.replace(/^\/+|\/+$/g, "");
  return staticFile(`${cleanDir}/${trimmed}`);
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
