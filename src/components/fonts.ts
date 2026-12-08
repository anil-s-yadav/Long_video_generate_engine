import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadNotoSansDevanagari } from "@remotion/google-fonts/NotoSansDevanagari";
import React from "react";

export const { fontFamily: uiDevanagariFont } = loadNotoSansDevanagari("normal", {
  weights: ["600", "700", "800", "900"],
  subsets: ["devanagari", "latin"],
  ignoreTooManyRequestsWarning: true,
});

export const { fontFamily: uiMontserratFont } = loadMontserrat("normal", {
  weights: ["600", "700", "800", "900"],
  subsets: ["latin"],
  ignoreTooManyRequestsWarning: true,
});

export const UI_DISPLAY_FONT = `${uiDevanagariFont}, ${uiMontserratFont}, sans-serif`;

/** Shared Devanagari text metrics so top matras and bottom ukar/halant never clip. */
export const HINDI_TEXT_GUARD: React.CSSProperties = {
  fontFamily: UI_DISPLAY_FONT,
  lineHeight: 1.35,
  paddingTop: 4,
  paddingBottom: 4,
};
