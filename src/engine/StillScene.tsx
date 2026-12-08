import React, { useMemo } from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { resolveLongFormAsset } from "./perfHelpers";
import { TOKENS } from "./tokens";

export type StillMotionPreset = "zoom-in" | "zoom-out" | "pan-left" | "pan-right" | "slow-push";

export interface StillSceneProps {
  /** Filename under `public/<episodeFolder>/` or relative `public/` path */
  still?: string;
  episodeFolder?: string;
  motion?: StillMotionPreset;
  /** Optional darkened overlay (0 to 0.65) for contrast behind large math cards */
  dimOverlay?: number;
  children?: React.ReactNode;
}

/**
 * Fullscreen 2.5D Static Art / Nano Banana Still Scene (GPU `translate3d` + `scale` presets only).
 */
export const StillScene: React.FC<StillSceneProps> = React.memo(
  ({ still, episodeFolder, motion = "zoom-in", dimOverlay = 0.25, children }) => {
    const frame = useCurrentFrame();
    const { durationInFrames } = useVideoConfig();
    const lastF = Math.max(1, durationInFrames - 1);

    let sc = 1.0;
    let tx = 0;
    if (motion === "zoom-in") {
      sc = interpolate(frame, [0, lastF], [1.0, 1.08], { extrapolateRight: "clamp" });
    } else if (motion === "zoom-out") {
      sc = interpolate(frame, [0, lastF], [1.09, 1.01], { extrapolateRight: "clamp" });
    } else if (motion === "pan-left") {
      sc = 1.06;
      tx = interpolate(frame, [0, lastF], [24, -24], { extrapolateRight: "clamp" });
    } else if (motion === "pan-right") {
      sc = 1.06;
      tx = interpolate(frame, [0, lastF], [-24, 24], { extrapolateRight: "clamp" });
    } else {
      sc = interpolate(frame, [0, lastF], [1.0, 1.045], { extrapolateRight: "clamp" });
    }

    const clampedDim = Math.max(0, Math.min(0.65, dimOverlay));
    const overlayBg = useMemo(
      () =>
        `radial-gradient(circle at 50% 48%, rgba(10,18,28,${(clampedDim * 0.65).toFixed(
          2
        )}) 0%, rgba(10,18,28,${Math.min(0.88, clampedDim + 0.22).toFixed(2)}) 100%)`,
      [clampedDim]
    );

    return (
      <AbsoluteFill style={{ backgroundColor: TOKENS.bgDark, overflow: "hidden" }}>
        <AbsoluteFill
          style={{
            transform: `translate3d(${tx.toFixed(2)}px, 0, 0) scale(${sc.toFixed(4)})`,
            transformOrigin: "center center",
          }}
        >
          {still ? (
            <Img
              src={resolveLongFormAsset(still, episodeFolder)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                background:
                  "radial-gradient(circle at 38% 42%, #172B3F 0%, #0A121C 62%, #05090F 100%)",
              }}
            />
          )}
        </AbsoluteFill>
        <AbsoluteFill style={{ background: overlayBg, pointerEvents: "none" }} />
        {children}
      </AbsoluteFill>
    );
  }
);
