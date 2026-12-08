import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { UI_DISPLAY_FONT } from "./fonts";

export interface LedgerRowData {
  label: string;
  values: string[];
  highlight?: boolean;
  accentColor?: string;
}

export interface LedgerTableProps {
  title: string;
  columns: string[];
  rows: LedgerRowData[];
  summaryRow?: { label: string; value: string; accentColor?: string };
  enterFrame?: number;
  staggerFrames?: number;
  accentColor?: string;
  style?: React.CSSProperties;
}

/**
 * Animated 16:9 accounting ledger table with sequential row reveals and summary bar.
 */
export const LedgerTable: React.FC<LedgerTableProps> = ({
  title,
  columns,
  rows,
  summaryRow,
  enterFrame = 0,
  staggerFrames = 14,
  accentColor = "#F59E0B",
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rel = frame - enterFrame;
  if (rel < 0) return null;

  const containerSpring = spring({
    frame: rel,
    fps,
    config: { damping: 16, stiffness: 210, mass: 0.8 },
  });

  const summaryEnter = rows.length * staggerFrames + 8;
  const summarySpring = spring({
    frame: Math.max(0, rel - summaryEnter),
    fps,
    config: { damping: 14, stiffness: 240, mass: 0.7 },
  });

  return (
    <div
      style={{
        width: "100%",
        backgroundColor: "rgba(9, 14, 24, 0.92)",
        border: "2px solid rgba(255, 255, 255, 0.14)",
        borderRadius: 22,
        padding: "28px 32px",
        boxShadow: "0 24px 60px rgba(0, 0, 0, 0.72)",
        fontFamily: UI_DISPLAY_FONT,
        opacity: interpolate(rel, [0, 8], [0, 1], { extrapolateRight: "clamp" }),
        transform: `translateY(${interpolate(containerSpring, [0, 1], [24, 0])}px)`,
        ...style,
      }}
    >
      <div
        style={{
          fontSize: 34,
          fontWeight: 900,
          color: "#FFFFFF",
          marginBottom: 18,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <span
          style={{
            width: 10,
            height: 32,
            borderRadius: 6,
            backgroundColor: accentColor,
            display: "inline-block",
          }}
        />
        <span>{title}</span>
      </div>

      {/* Column Headers */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `2.1fr repeat(${Math.max(1, columns.length - 1)}, 1fr)`,
          gap: 16,
          padding: "10px 16px",
          borderBottom: "2px solid rgba(255, 255, 255, 0.14)",
          color: "rgba(255, 255, 255, 0.62)",
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: "0.4px",
        }}
      >
        {columns.map((col, idx) => (
          <div key={idx} style={{ textAlign: idx === 0 ? "left" : "right" }}>
            {col}
          </div>
        ))}
      </div>

      {/* Staggered Rows */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
        {rows.map((row, idx) => {
          const rowRel = rel - (idx + 1) * staggerFrames;
          const rowVis = Math.max(0, rowRel);
          const rowSpr = spring({
            frame: rowVis,
            fps,
            config: { damping: 15, stiffness: 250, mass: 0.65 },
          });
          const rowOpacity = rowRel < 0 ? 0 : interpolate(rowRel, [0, 6], [0, 1], { extrapolateRight: "clamp" });
          const hlColor = row.accentColor || accentColor;

          return (
            <div
              key={idx}
              style={{
                display: "grid",
                gridTemplateColumns: `2.1fr repeat(${Math.max(1, columns.length - 1)}, 1fr)`,
                gap: 16,
                alignItems: "center",
                padding: "14px 16px",
                borderRadius: 14,
                backgroundColor: row.highlight ? `${hlColor}22` : "rgba(255, 255, 255, 0.04)",
                border: row.highlight ? `2px solid ${hlColor}` : "1px solid rgba(255, 255, 255, 0.07)",
                opacity: rowOpacity,
                transform: `translateX(${interpolate(rowSpr, [0, 1], [-18, 0])}px)`,
              }}
            >
              <div style={{ fontSize: 26, fontWeight: 800, color: "#F8FAFC" }}>{row.label}</div>
              {row.values.map((val, vIdx) => (
                <div
                  key={vIdx}
                  style={{
                    textAlign: "right",
                    fontSize: 28,
                    fontWeight: 900,
                    color: row.highlight ? hlColor : "#E2E8F0",
                  }}
                >
                  {val}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Optional Summary Footer */}
      {summaryRow && (
        <div
          style={{
            marginTop: 18,
            padding: "16px 20px",
            borderRadius: 16,
            backgroundColor: `${summaryRow.accentColor || "#10B981"}26`,
            border: `2.5px solid ${summaryRow.accentColor || "#10B981"}`,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            opacity: rel >= summaryEnter ? interpolate(rel - summaryEnter, [0, 8], [0, 1], { extrapolateRight: "clamp" }) : 0,
            transform: `scale(${interpolate(summarySpring, [0, 1], [0.94, 1])})`,
          }}
        >
          <span style={{ fontSize: 28, fontWeight: 900, color: "#FFFFFF" }}>{summaryRow.label}</span>
          <span style={{ fontSize: 34, fontWeight: 900, color: summaryRow.accentColor || "#34D399" }}>
            {summaryRow.value}
          </span>
        </div>
      )}
    </div>
  );
};
