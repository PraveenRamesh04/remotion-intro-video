import React from "react";
import { C, alpha } from "../theme";
import { lin } from "../anim";

export type Expression = "neutral" | "happy" | "thinking" | "waving";

const Eyes: React.FC<{ expression: Expression }> = ({ expression }) => {
  if (expression === "thinking") {
    return (
      <>
        <circle cx={39} cy={34} r={4} fill={C.accent} />
        <ellipse cx={61} cy={34} rx={5} ry={2} fill={C.accent} />
      </>
    );
  }
  if (expression === "happy" || expression === "waving") {
    // Quadratic arcs whose peak sits at y = 28.
    const arc = (x: number) => `M${x - 5} 33 Q${x} 23 ${x + 5} 33`;
    return (
      <g fill="none" stroke={C.accent} strokeWidth={2.5} strokeLinecap="round">
        <path d={arc(39)} />
        <path d={arc(61)} />
      </g>
    );
  }
  return (
    <>
      <circle cx={39} cy={34} r={4} fill={C.accent} />
      <circle cx={61} cy={34} r={4} fill={C.accent} />
    </>
  );
};

const Mouth: React.FC<{ expression: Expression }> = ({ expression }) => {
  if (expression === "happy" || expression === "waving") {
    return (
      <path
        d="M40 45 Q50 52 60 45"
        fill="none"
        stroke={C.accent}
        strokeWidth={2}
        strokeLinecap="round"
      />
    );
  }
  if (expression === "thinking") {
    return <line x1={42} y1={46} x2={58} y2={48} stroke={C.textMuted} strokeWidth={2} />;
  }
  return <line x1={42} y1={47} x2={58} y2={47} stroke={C.textMuted} strokeWidth={2} />;
};

export const RobotGuide: React.FC<{
  frame: number;
  x?: number;
  y?: number;
  scale?: number;
  expression?: Expression;
}> = ({ frame, x = 5, y = 5, scale = 1, expression = "neutral" }) => {
  const breathe = Math.sin((frame * Math.PI) / 30) * 3;
  const tilt = Math.sin(frame * 0.04) * 2;
  const antenna = Math.sin(frame * 0.2) > 0.7 ? 1 : 0.4;
  const chest = 0.4 + 0.3 * Math.sin(frame * 0.12);
  const wave = expression === "waving" ? Math.sin(frame * 0.25) * 15 - 30 : 0;
  const line = { stroke: C.textMuted, strokeWidth: 2 };
  const fill = { fill: C.surface, ...line };

  return (
    <div
      style={{
        position: "absolute",
        left: `${x}%`,
        bottom: `${y}%`,
        width: 100,
        height: 140,
        transform: `scale(${scale}) translateY(${breathe}px)`,
        transformOrigin: "bottom center",
        opacity: lin(frame, [0, 20], [0, 1]),
        zIndex: 10,
        pointerEvents: "none",
      }}
    >
      <svg width={100} height={140} viewBox="0 0 100 140" overflow="visible">
        {/* legs and feet */}
        <g stroke={C.textMuted} strokeWidth={3} strokeLinecap="round">
          <line x1={42} y1={105} x2={38} y2={128} />
          <line x1={58} y1={105} x2={62} y2={128} />
        </g>
        <ellipse cx={35} cy={131} rx={8} ry={4} {...fill} />
        <ellipse cx={65} cy={131} rx={8} ry={4} {...fill} />

        {/* arms */}
        <line x1={30} y1={68} x2={15} y2={90} stroke={C.textMuted} strokeWidth={3} strokeLinecap="round" />
        <circle cx={15} cy={90} r={5} {...fill} />
        <g transform={`rotate(${wave} 70 68)`}>
          <line x1={70} y1={68} x2={85} y2={90} stroke={C.textMuted} strokeWidth={3} strokeLinecap="round" />
          <circle cx={85} cy={90} r={5} {...fill} />
        </g>

        {/* body */}
        <rect x={30} y={60} width={40} height={45} rx={8} {...fill} />
        <circle cx={50} cy={78} r={6} fill={C.accent} opacity={chest} />

        {/* head */}
        <g transform={`rotate(${tilt} 50 40)`}>
          <line x1={50} y1={20} x2={50} y2={8} {...line} />
          <circle cx={50} cy={5} r={5} fill={C.accent} opacity={antenna} />
          <rect x={25} y={18} width={50} height={40} rx={12} {...fill} />
          <Eyes expression={expression} />
          <Mouth expression={expression} />
        </g>

        {expression === "thinking" && (
          <g>
            <circle cx={80} cy={15} r={3} fill={alpha(C.white, 0.35 * 0.7)} />
            <circle cx={88} cy={8} r={5} fill={alpha(C.white, 0.35 * 0.9)} />
            <rect x={82} y={-8} width={18} height={14} rx={7} fill={alpha(C.white, 0.35 * 1.1)} />
            <text
              x={91}
              y={2}
              fontSize={8}
              fontWeight={900}
              textAnchor="middle"
              fill={C.bg}
            >
              ?
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
