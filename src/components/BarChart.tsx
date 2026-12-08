import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { UI_DISPLAY_FONT } from "./fonts";

export interface ChartBarData {
  label: string;
  value: number;
  displayValue?: string;
  color?: string;
  highlight?: boolean;
}

export interface BarChartProps {
  title: string;
  subtitle?: string;
  bars: ChartBarData[];
  maxValue?: number;
  enterFrame?: number;
  growFrames?: number;
  staggerFrames?: number;
  style?: React.CSSProperties;
}

/**
 * Animated 16:9 horizontal comparison bar chart with numeric count-ups.
 */
export const BarChart: React.FC<BarChartProps> = ({
  title,
  subtitle,
  bars,
  maxValue,
  enterFrame = 0,
  growFrames = 32,
  staggerFrames = 10,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rel = frame - enterFrame;
  if (rel < 0) return null;

  const computedMax =
    maxValue ?? Math.max(1, ...bars.map((b) => Math.abs(b.value)));

  const wrapSpring = spring({
    frame: rel,
    fps,
    config: { damping: 16, stiffness: 200, mass: 0.75 },
  });

  return (
    <div
      style={{
        width: "100%",
        backgroundColor: "rgba(9, 14, 24, 0.92)",
        border: "2px solid rgba(255, 255, 255, 0.14)",
        borderRadius: 22,
        padding: "28px 34px",
        boxShadow: "0 24px 60px rgba(0, 0, 0, 0.72)",
        fontFamily: UI_DISPLAY_FONT,
        opacity: interpolate(rel, [0, 8], [0, 1], { extrapolateRight: "clamp" }),
        transform: `translateY(${interpolate(wrapSpring, [0, 1], [20, 0])}px)`,
        ...style,
      }}
    >
      <div style={{ fontSize: 34, fontWeight: 900, color: "#FFFFFF" }}>{title}</div>
      {subtitle && (
        <div style={{ fontSize: 22, fontWeight: 700, color: "rgba(255, 255, 255, 0.65)", marginTop: 4 }}>
          {subtitle}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 22, marginTop: 26 }}>
        {bars.map((bar, idx) => {
          const barStart = idx * staggerFrames + 6;
          const t = interpolate(rel, [barStart, barStart + growFrames], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.out(Easing.cubic),
          });
          const pct = Math.min(100, Math.max(2, (bar.value / computedMax) * 100 * t));
          const barColor = bar.color || (bar.highlight ? "#EF4444" : "#38BDF8");

          return (
            <div key={idx} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontSize: 26, fontWeight: 800, color: "#F8FAFC" }}>{bar.label}</span>
                <span style={{ fontSize: 30, fontWeight: 900, color: barColor }}>
                  {t > 0.96 && bar.displayValue ? bar.displayValue : Math.round(bar.value * t)}
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: 30,
                  borderRadius: 999,
                  backgroundColor: "rgba(255, 255, 255, 0.08)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: "100%",
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${barColor}CC, ${barColor})`,
                    boxShadow: bar.highlight ? `0 0 22px ${barColor}88` : "none",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
