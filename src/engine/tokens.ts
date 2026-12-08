/**
 * 16:9 Broadcast Documentary Design System Tokens (`1920x1080`, `30fps`)
 */
export const TOKENS = {
  width: 1920,
  height: 1080,
  fps: 30,
  bgDark: "#0A121C",
  panelBg: "rgba(10, 18, 28, 0.90)",
  panelBorder: "1.5px solid rgba(255, 255, 255, 0.14)",
  panelTopHighlight:
    "linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, rgba(10, 18, 28, 0.0) 32%)",
  panelShadow: "0 18px 42px rgba(0, 0, 0, 0.65)",
  accentGold: "#FACC15",
  alertRed: "#FF3B30",
  profitGreen: "#22C55E",
  neutralTeal: "#38BDF8",
  textPrimary: "#FFFFFF",
  textMuted: "rgba(255, 255, 255, 0.74)",
  safeMargin: 64,
  bottomReserve: 110,
} as const;
