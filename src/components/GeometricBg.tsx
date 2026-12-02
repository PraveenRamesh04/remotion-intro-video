import React from "react";
import { AbsoluteFill } from "remotion";
import { C } from "../theme";

const V_LINES = Array.from({ length: 10 }, (_, i) => i * 213);
const H_LINES = [0, 216, 432, 648, 864, 1080];
const DOTS = [
  { x: 120, y: 200, r: 3, s: 0.05, a: 14 },
  { x: 1800, y: 150, r: 2, s: 0.07, a: 12 },
  { x: 200, y: 900, r: 4, s: 0.04, a: 20 },
  { x: 1750, y: 880, r: 3, s: 0.09, a: 10 },
  { x: 960, y: 80, r: 2, s: 0.06, a: 16 },
];

export const GeometricBg: React.FC<{ frame: number; opacity?: number }> = ({
  frame,
  opacity = 0.06,
}) => {
  const ringA = frame * 0.15;
  const ringB = -0.6 * ringA;
  const hair = { stroke: C.white, strokeWidth: 0.5, strokeOpacity: opacity * 0.5 };

  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="none">
        {V_LINES.map((x) => (
          <line key={`v${x}`} x1={x} y1={0} x2={x} y2={1080} {...hair} />
        ))}
        {H_LINES.map((y) => (
          <line key={`h${y}`} x1={0} y1={y} x2={1920} y2={y} {...hair} />
        ))}
        <circle
          cx={960}
          cy={540}
          r={420}
          fill="none"
          stroke={C.accent}
          strokeWidth={0.8}
          strokeOpacity={opacity * 0.8}
          strokeDasharray="40 20"
          transform={`rotate(${ringA} 960 540)`}
        />
        <circle
          cx={960}
          cy={540}
          r={600}
          fill="none"
          stroke={C.white}
          strokeWidth={0.4}
          strokeOpacity={opacity * 0.4}
          strokeDasharray="80 40"
          transform={`rotate(${ringB} 960 540)`}
        />
        {DOTS.map((d, i) => (
          <circle
            key={i}
            cx={d.x}
            cy={d.y + Math.sin(frame * d.s + i) * d.a}
            r={d.r}
            fill={C.accent}
            fillOpacity={0.4}
          />
        ))}
      </svg>
    </AbsoluteFill>
  );
};
