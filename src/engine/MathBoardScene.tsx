import React, { useMemo } from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { HINDI_TEXT_GUARD, UI_DISPLAY_FONT } from "../components/fonts";
import { resolveLongFormAsset } from "./perfHelpers";
import { TOKENS } from "./tokens";

export interface MathLedgerLine {
  label: string;
  amount: number;
  prefix?: string;
  type?: "revenue" | "expense" | "net";
  enterFrame?: number;
}

export interface MathBarItem {
  label: string;
  percentage: number;
  displayLabel?: string;
  color?: string;
}

export interface MathSplitBullet {
  title: string;
  value?: string;
  accentColor?: string;
}

export interface MathBoardSceneProps {
  layout: "ledger" | "bar-compare" | "split-visual";
  title: string;
  subtitle?: string;
  /** Used when `layout === "ledger"` */
  ledgerLines?: MathLedgerLine[];
  /** Used when `layout === "bar-compare"` */
  bars?: MathBarItem[];
  /** Used when `layout === "split-visual"` */
  still?: string;
  clip?: string;
  episodeFolder?: string;
  bullets?: MathSplitBullet[];
  children?: React.ReactNode;
}

const INR_FORMAT = new Intl.NumberFormat("en-IN");

export const formatIndianRupees = (value: number): string => {
  const abs = Math.round(Math.abs(value));
  const formatted = INR_FORMAT.format(abs);
  return value < 0 ? `-₹${formatted}` : `₹${formatted}`;
};

const STUDIO_BG_STYLE: React.CSSProperties = {
  backgroundColor: TOKENS.bgDark,
  backgroundImage:
    "radial-gradient(circle at 50% 42%, #13283A 0%, #0A121C 64%, #05090E 100%)",
};

const GRID_STYLE: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  backgroundImage:
    "linear-gradient(rgba(56, 189, 248, 0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(56, 189, 248, 0.055) 1px, transparent 1px)",
  backgroundSize: "64px 64px",
  pointerEvents: "none",
};

const PANEL_STYLE: React.CSSProperties = {
  backgroundColor: TOKENS.panelBg,
  backgroundImage: TOKENS.panelTopHighlight,
  border: TOKENS.panelBorder,
  borderRadius: 22,
  boxShadow: TOKENS.panelShadow,
};

/**
 * Pure Remotion 16:9 Documentary Math & Data Canvas (NO backdropFilter, GPU transforms only).
 */
export const MathBoardScene: React.FC<MathBoardSceneProps> = React.memo(
  ({ layout, title, subtitle, ledgerLines = [], bars = [], still, clip, episodeFolder, bullets = [], children }) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const headerPop = spring({
      frame,
      fps,
      config: { damping: 16, stiffness: 220, mass: 0.75 },
    });

    const maxBarPct = useMemo(
      () => Math.max(10, ...bars.map((b) => Math.abs(b.percentage))),
      [bars]
    );

    return (
      <AbsoluteFill style={{ ...STUDIO_BG_STYLE, overflow: "hidden" }}>
        <div style={GRID_STYLE} />

        <div
          style={{
            position: "absolute",
            top: TOKENS.safeMargin,
            left: TOKENS.safeMargin,
            right: TOKENS.safeMargin,
            bottom: TOKENS.bottomReserve,
            display: "flex",
            flexDirection: "column",
            fontFamily: UI_DISPLAY_FONT,
          }}
        >
          {/* Header */}
          <div
            style={{
              marginBottom: 28,
              opacity: interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" }),
              transform: `translate3d(0, ${interpolate(headerPop, [0, 1], [16, 0])}px, 0)`,
            }}
          >
            <div
              style={{
                ...HINDI_TEXT_GUARD,
                fontSize: 46,
                fontWeight: 900,
                color: TOKENS.textPrimary,
              }}
            >
              {title}
            </div>
            {subtitle && (
              <div
                style={{
                  ...HINDI_TEXT_GUARD,
                  fontSize: 26,
                  fontWeight: 700,
                  color: TOKENS.accentGold,
                }}
              >
                {subtitle}
              </div>
            )}
          </div>

          {/* Layout 1: Indian Rupee P&L Receipt Ledger */}
          {layout === "ledger" && (
            <div style={{ ...PANEL_STYLE, padding: "28px 36px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 14 }}>
              {ledgerLines.map((line, idx) => {
                const startF = line.enterFrame ?? idx * 14 + 8;
                const rel = frame - startF;
                const vis = rel >= 0;
                const rowSpr = spring({
                  frame: Math.max(0, rel),
                  fps,
                  config: { damping: 15, stiffness: 240, mass: 0.65 },
                });
                const rollT = interpolate(rel, [0, 20], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.out(Easing.cubic),
                });
                const currentAmt = Math.round(line.amount * rollT);

                const isNet = line.type === "net";
                const isExp = line.type === "expense";
                const valColor = isNet
                  ? line.amount >= 0
                    ? TOKENS.profitGreen
                    : TOKENS.alertRed
                  : isExp
                  ? TOKENS.alertRed
                  : TOKENS.neutralTeal;

                return (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: isNet ? "20px 26px" : "16px 24px",
                      borderRadius: 16,
                      backgroundColor: isNet
                        ? "rgba(34, 197, 94, 0.14)"
                        : "rgba(255, 255, 255, 0.04)",
                      border: isNet
                        ? `2px solid ${TOKENS.profitGreen}`
                        : "1.5px solid rgba(255, 255, 255, 0.10)",
                      opacity: vis ? interpolate(rel, [0, 6], [0, 1], { extrapolateRight: "clamp" }) : 0,
                      transform: `translate3d(${interpolate(rowSpr, [0, 1], [-22, 0])}px, 0, 0)`,
                    }}
                  >
                    <span
                      style={{
                        ...HINDI_TEXT_GUARD,
                        fontSize: isNet ? 34 : 30,
                        fontWeight: isNet ? 900 : 700,
                        color: TOKENS.textPrimary,
                      }}
                    >
                      {line.label}
                    </span>
                    <span
                      style={{
                        ...HINDI_TEXT_GUARD,
                        fontSize: isNet ? 42 : 34,
                        fontWeight: 900,
                        color: valColor,
                      }}
                    >
                      {line.prefix || ""}
                      {formatIndianRupees(currentAmt)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Layout 2: GPU scaleX Animated Bar Comparison */}
          {layout === "bar-compare" && (
            <div style={{ ...PANEL_STYLE, padding: "36px 42px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 32 }}>
              {bars.map((bar, idx) => {
                const startF = idx * 14 + 10;
                const rel = Math.max(0, frame - startF);
                const growT = interpolate(rel, [0, 26], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.out(Easing.cubic),
                });
                const scaleX = Math.max(0.02, Math.min(1, (bar.percentage / maxBarPct) * growT));
                const color = bar.color || (idx % 2 === 0 ? TOKENS.alertRed : TOKENS.profitGreen);
                const livePct = Math.round(bar.percentage * growT);

                return (
                  <div key={idx} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <span style={{ ...HINDI_TEXT_GUARD, fontSize: 32, fontWeight: 800, color: TOKENS.textPrimary }}>
                        {bar.label}
                      </span>
                      <span style={{ ...HINDI_TEXT_GUARD, fontSize: 36, fontWeight: 900, color }}>
                        {growT > 0.96 && bar.displayLabel ? bar.displayLabel : `${livePct}%`}
                      </span>
                    </div>
                    <div
                      style={{
                        width: "100%",
                        height: 36,
                        borderRadius: 999,
                        backgroundColor: "rgba(255, 255, 255, 0.08)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          borderRadius: 999,
                          backgroundColor: color,
                          transform: `scaleX(${scaleX.toFixed(4)})`,
                          transformOrigin: "left center",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Layout 3: 55% Visual Left + 45% Animated Breakdown Right */}
          {layout === "split-visual" && (
            <div style={{ flex: 1, display: "flex", gap: 34, alignItems: "stretch" }}>
              <div
                style={{
                  flex: "0 0 55%",
                  borderRadius: 22,
                  overflow: "hidden",
                  border: TOKENS.panelBorder,
                  boxShadow: TOKENS.panelShadow,
                  backgroundColor: "#09101A",
                }}
              >
                {clip ? (
                  <OffthreadVideo
                    src={resolveLongFormAsset(clip, episodeFolder)}
                    muted
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : still ? (
                  <Img
                    src={resolveLongFormAsset(still, episodeFolder)}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      background: "radial-gradient(circle at 48% 45%, #193148 0%, #0A121C 100%)",
                    }}
                  />
                )}
              </div>

              <div style={{ flex: "1 1 45%", display: "flex", flexDirection: "column", justifyContent: "center", gap: 18 }}>
                {bullets.map((b, idx) => {
                  const startF = idx * 14 + 8;
                  const rel = Math.max(0, frame - startF);
                  const spr = spring({ frame: rel, fps, config: { damping: 15, stiffness: 240, mass: 0.7 } });
                  const acc = b.accentColor || TOKENS.accentGold;

                  return (
                    <div
                      key={idx}
                      style={{
                        ...PANEL_STYLE,
                        padding: "20px 26px",
                        borderLeft: `6px solid ${acc}`,
                        opacity: frame < startF ? 0 : interpolate(rel, [0, 6], [0, 1], { extrapolateRight: "clamp" }),
                        transform: `translate3d(${interpolate(spr, [0, 1], [24, 0])}px, 0, 0)`,
                      }}
                    >
                      <div style={{ ...HINDI_TEXT_GUARD, fontSize: 28, fontWeight: 800, color: TOKENS.textPrimary }}>
                        {b.title}
                      </div>
                      {b.value && (
                        <div style={{ ...HINDI_TEXT_GUARD, fontSize: 34, fontWeight: 900, color: acc, marginTop: 4 }}>
                          {b.value}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {children}
      </AbsoluteFill>
    );
  }
);
