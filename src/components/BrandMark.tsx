import React from "react";
import { C, alpha } from "../theme";

// Pebble outline (organic rounded shape) and a quill nib laid diagonally across it.
const PEBBLE =
  "M54 14 C79 12 95 30 93 54 C91 76 71 89 46 88 C21 87 6 72 8 50 C10 28 28 16 54 14 Z";
const NIB = "M40 2 H60 V18 C60 40 58 58 50 98 C42 58 40 40 40 18 Z";

/**
 * Quillstone mark. `knockout` is the colour behind the mark: it outlines the nib so the
 * nib reads as cut through the pebble outline.
 */
export const BrandMark: React.FC<{ size: number; color?: string; knockout?: string }> = ({
  size,
  color = C.accent,
  knockout = C.bg,
}) => (
  <svg viewBox="0 0 100 100" width={size} height={size}>
    <path
      d={PEBBLE}
      fill={alpha(color, 0.12)}
      stroke={color}
      strokeWidth={6}
      strokeLinejoin="round"
    />
    <g transform="rotate(38 50 50)">
      <path
        d={NIB}
        fill={color}
        stroke={knockout}
        strokeWidth={6}
        strokeLinejoin="round"
        paintOrder="stroke"
      />
      <line x1={50} y1={48} x2={50} y2={96} stroke={knockout} strokeWidth={2.5} />
      <circle cx={50} cy={44} r={4.5} fill={knockout} />
    </g>
  </svg>
);
