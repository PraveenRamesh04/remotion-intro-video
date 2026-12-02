import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FONT } from "../theme";
import { GeometricBg } from "./GeometricBg";

/** Common scene wrapper: near-black fill, GeometricBg behind, scene fade applied. */
export const SceneShell: React.FC<{
  frame: number;
  opacity: number;
  bgOpacity: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ frame, opacity, bgOpacity, style, children }) => (
  <AbsoluteFill
    style={{ backgroundColor: C.bg, overflow: "hidden", opacity, fontFamily: FONT, ...style }}
  >
    <GeometricBg frame={frame} opacity={bgOpacity} />
    {children}
  </AbsoluteFill>
);
