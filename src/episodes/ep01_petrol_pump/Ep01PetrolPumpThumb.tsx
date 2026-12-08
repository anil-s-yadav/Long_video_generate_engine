import React from "react";
import { AbsoluteFill } from "remotion";
import { UI_DISPLAY_FONT } from "../../components/fonts";

export const Ep01PetrolPumpThumb: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 36% 48%, #1E293B 0%, #090D16 62%, #030508 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "0 120px",
      }}
    >
      <div
        style={{
          fontFamily: UI_DISPLAY_FONT,
          fontWeight: 900,
          fontSize: 108,
          color: "#FFFFFF",
          WebkitTextStroke: "14px #04060B",
          paintOrder: "stroke fill",
          maxWidth: 1180,
          lineHeight: 1.08,
        }}
      >
        PETROL PUMP REALITY
      </div>
      <div
        style={{
          marginTop: 28,
          padding: "16px 40px",
          backgroundColor: "#F59E0B",
          borderRadius: 18,
          border: "5px solid #FFFFFF",
          fontFamily: UI_DISPLAY_FONT,
          fontWeight: 900,
          fontSize: 54,
          color: "#04060B",
        }}
      >
        EP01 // 16:9 LONG-FORM
      </div>
    </AbsoluteFill>
  );
};
