import React, { useMemo } from "react";
import { AbsoluteFill, Loop, OffthreadVideo, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { resolveLongFormAsset } from "./perfHelpers";
import { TOKENS } from "./tokens";

export interface VideoSceneProps {
  /** Filename under `public/<episodeFolder>/` or relative `public/` path */
  clip?: string;
  episodeFolder?: string;
  /** Optional known clip duration in frames; auto-adjusts slow playback (>=0.82x) or loops cleanly if beat is longer */
  clipDurationFrames?: number;
  zoomEnd?: number;
  vignetteOpacity?: number;
  children?: React.ReactNode;
}

const VIGNETTE_STYLE: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
};

/**
 * Fullscreen 16:9 VideoScene (`1920x1080`, GPU transform-only zoom + top/bottom vignette).
 */
export const VideoScene: React.FC<VideoSceneProps> = React.memo(
  ({ clip, episodeFolder, clipDurationFrames, zoomEnd = 1.04, vignetteOpacity = 0.62, children }) => {
    const frame = useCurrentFrame();
    const { durationInFrames } = useVideoConfig();

    const scale = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [1.0, zoomEnd], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    const { playbackRate, shouldLoop, loopDur } = useMemo(() => {
      if (!clipDurationFrames || clipDurationFrames >= durationInFrames) {
        return { playbackRate: 1.0, shouldLoop: false, loopDur: durationInFrames };
      }
      const neededRate = clipDurationFrames / Math.max(1, durationInFrames);
      if (neededRate >= 0.82) {
        return { playbackRate: Number(neededRate.toFixed(3)), shouldLoop: false, loopDur: durationInFrames };
      }
      return { playbackRate: 1.0, shouldLoop: true, loopDur: clipDurationFrames };
    }, [clipDurationFrames, durationInFrames]);

    const vignetteBg = useMemo(
      () =>
        `linear-gradient(180deg, rgba(10,18,28,${vignetteOpacity}) 0%, rgba(10,18,28,0.06) 28%, rgba(10,18,28,0.08) 72%, rgba(10,18,28,${Math.min(
          0.9,
          vignetteOpacity + 0.16
        )}) 100%)`,
      [vignetteOpacity]
    );

    const videoEl = clip ? (
      <OffthreadVideo
        src={resolveLongFormAsset(clip, episodeFolder)}
        playbackRate={playbackRate}
        muted
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    ) : (
      <div
        style={{
          width: "100%",
          height: "100%",
          background:
            "radial-gradient(circle at 46% 44%, #152538 0%, #0A121C 62%, #050910 100%)",
        }}
      />
    );

    return (
      <AbsoluteFill style={{ backgroundColor: TOKENS.bgDark, overflow: "hidden" }}>
        <AbsoluteFill
          style={{
            transform: `scale(${scale.toFixed(4)})`,
            transformOrigin: "center center",
          }}
        >
          {shouldLoop ? <Loop durationInFrames={loopDur}>{videoEl}</Loop> : videoEl}
        </AbsoluteFill>
        <div style={{ ...VIGNETTE_STYLE, background: vignetteBg }} />
        {children}
      </AbsoluteFill>
    );
  }
);
