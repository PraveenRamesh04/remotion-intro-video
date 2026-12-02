import { loadFont } from "@remotion/google-fonts/Inter";

const { fontFamily: inter } = loadFont("normal", {
  weights: ["700", "800", "900"],
  subsets: ["latin"],
});

export const FONT = `${inter}, 'Helvetica Neue', Arial, sans-serif`;

export const C = {
  bg: "#0C0F14",
  surface: "#151A22",
  surfaceLight: "#1E2530",
  border: "#2A3340",
  white: "#FFFFFF",
  textPrimary: "#FFFFFF",
  textSecondary: "rgba(255, 255, 255, 0.5)",
  textMuted: "rgba(255, 255, 255, 0.35)",
  accent: "#FF7A45",
  accentSoft: "#FFA27D",
  green: "#34C759",
  blue: "#4C8DFF",
  amber: "#FFB020",
  violet: "#9B7BFF",
} as const;

/** Appends an alpha (0–1) to a 6-digit hex colour, e.g. alpha(C.accent, 0.2). */
export const alpha = (hex: string, a: number): string => {
  const byte = Math.round(Math.min(1, Math.max(0, a)) * 255);
  return `${hex}${byte.toString(16).padStart(2, "0")}`;
};
