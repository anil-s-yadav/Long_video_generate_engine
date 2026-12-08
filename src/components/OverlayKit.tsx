import React, { useMemo } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { HINDI_TEXT_GUARD } from "./fonts";
import { TOKENS } from "../engine/tokens";

export interface OverlayChapterBannerProps {
  text: string;
  subtitle?: string;
  enterFrame?: number;
  exitFrame?: number;
  accentColor?: string;
}

/**
 * Sleek 16:9 Documentary Chapter Banner (`अध्याय 1 • वॉल्यूम का भ्रम`), GPU transform + opacity only.
 */
export const ChapterBanner: React.FC<OverlayChapterBannerProps> = React.memo(
  ({ text, subtitle, enterFrame = 0, exitFrame, accentColor = TOKENS.accentGold }) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    if (frame < enterFrame) return null;
    if (exitFrame !== undefined && frame >= exitFrame + 10) return null;

    const rel = frame - enterFrame;
    const pop = spring({ frame: rel, fps, config: { damping: 15, stiffness: 240, mass: 0.72 } });
    const inOp = interpolate(rel, [0, 6], [0, 1], { extrapolateRight: "clamp" });
    const outOp =
      exitFrame !== undefined
        ? interpolate(frame, [exitFrame, exitFrame + 9], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
        : 1;

    return (
      <div
        style={{
          position: "absolute",
          top: TOKENS.safeMargin,
          left: TOKENS.safeMargin,
          display: "inline-flex",
          alignItems: "stretch",
          backgroundColor: TOKENS.panelBg,
          backgroundImage: TOKENS.panelTopHighlight,
          border: TOKENS.panelBorder,
          borderRadius: 16,
          overflow: "hidden",
          boxShadow: TOKENS.panelShadow,
          zIndex: 65,
          pointerEvents: "none",
          opacity: inOp * outOp,
          transform: `translate3d(${interpolate(pop, [0, 1], [-28, 0]).toFixed(2)}px, 0, 0)`,
        }}
      >
        <div style={{ width: 8, backgroundColor: accentColor, flexShrink: 0 }} />
        <div style={{ padding: "12px 28px 12px 22px" }}>
          <div style={{ ...HINDI_TEXT_GUARD, fontSize: 34, fontWeight: 900, color: TOKENS.textPrimary }}>
            {text}
          </div>
          {subtitle && (
            <div style={{ ...HINDI_TEXT_GUARD, fontSize: 22, fontWeight: 700, color: accentColor }}>
              {subtitle}
            </div>
          )}
        </div>
      </div>
    );
  }
);

export type BadgeQuadrant = "top-left" | "top-right" | "bottom-left" | "center-top";

export interface OverlayCalloutBadgeProps {
  text: string;
  quadrant?: BadgeQuadrant;
  tone?: "gold" | "red" | "green" | "teal";
  enterFrame?: number;
  exitFrame?: number;
  fontSize?: number;
}

const QUADRANT_POS: Record<BadgeQuadrant, React.CSSProperties> = {
  "top-left": { top: TOKENS.safeMargin, left: TOKENS.safeMargin },
  "top-right": { top: TOKENS.safeMargin, right: TOKENS.safeMargin },
  "bottom-left": { bottom: TOKENS.bottomReserve + 16, left: TOKENS.safeMargin },
  "center-top": { top: TOKENS.safeMargin, left: "50%" },
};

const TONE_MAP = {
  gold: { bg: "rgba(180, 83, 9, 0.94)", border: TOKENS.accentGold, color: "#FFFFFF" },
  red: { bg: "rgba(185, 28, 28, 0.94)", border: "#FECACA", color: "#FFFFFF" },
  green: { bg: "rgba(21, 128, 61, 0.94)", border: "#BBF7D0", color: "#FFFFFF" },
  teal: { bg: "rgba(14, 116, 144, 0.94)", border: "#A5F3FC", color: "#FFFFFF" },
} as const;

/**
 * Snappy spring-animated pill (`₹4 / लीटर`, `-₹1,80,000 EMI`) in configurable 16:9 safe quadrant.
 */
export const CalloutBadge: React.FC<OverlayCalloutBadgeProps> = React.memo(
  ({ text, quadrant = "top-right", tone = "gold", enterFrame = 0, exitFrame, fontSize = 38 }) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    if (frame < enterFrame) return null;
    if (exitFrame !== undefined && frame >= exitFrame + 8) return null;

    const rel = frame - enterFrame;
    const pop = spring({ frame: rel, fps, config: { damping: 13, stiffness: 270, mass: 0.62 } });
    const inOp = interpolate(rel, [0, 5], [0, 1], { extrapolateRight: "clamp" });
    const outOp =
      exitFrame !== undefined
        ? interpolate(frame, [exitFrame, exitFrame + 7], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
        : 1;

    const palette = TONE_MAP[tone];
    const s = interpolate(pop, [0, 1], [0.82, 1]);
    const xBase = quadrant === "center-top" ? "-50%" : "0px";

    return (
      <div
        style={{
          position: "absolute",
          ...QUADRANT_POS[quadrant],
          backgroundColor: palette.bg,
          border: `2.5px solid ${palette.border}`,
          borderRadius: 16,
          padding: "10px 26px",
          boxShadow: TOKENS.panelShadow,
          zIndex: 68,
          pointerEvents: "none",
          opacity: inOp * outOp,
          transform: `translate3d(${xBase}, 0, 0) scale(${s.toFixed(4)})`,
        }}
      >
        <span style={{ ...HINDI_TEXT_GUARD, fontSize, fontWeight: 900, color: palette.color, whiteSpace: "nowrap" }}>
          {text}
        </span>
      </div>
    );
  }
);

export interface ChapterProgressBarProps {
  chapterStartFrames?: number[];
}

/**
 * Ultra-thin (`4px`) gold GPU `scaleX` bottom timeline bar with subtle chapter notches.
 */
export const ChapterProgressBar: React.FC<ChapterProgressBarProps> = React.memo(
  ({ chapterStartFrames = [] }) => {
    const frame = useCurrentFrame();
    const { durationInFrames } = useVideoConfig();

    const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames - 1)));
    const notches = useMemo(
      () =>
        chapterStartFrames
          .filter((f) => f > 0 && f < durationInFrames)
          .map((f) => (f / durationInFrames) * 100),
      [chapterStartFrames, durationInFrames]
    );

    return (
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 4,
          backgroundColor: "rgba(255, 255, 255, 0.14)",
          zIndex: 80,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            backgroundColor: TOKENS.accentGold,
            transform: `scaleX(${progress.toFixed(5)})`,
            transformOrigin: "left center",
          }}
        />
        {notches.map((pct, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${pct.toFixed(3)}%`,
              top: -2,
              width: 3,
              height: 8,
              backgroundColor: "#0A121C",
            }}
          />
        ))}
      </div>
    );
  }
);
