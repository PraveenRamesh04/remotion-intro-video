import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, alpha } from "../theme";
import { ease, lin, sceneOpacity } from "../anim";
import { SceneShell } from "../components/SceneShell";
import { RobotGuide } from "../components/RobotGuide";

const STAMP_WORD = "HALF";
const VERDICT = "NOT DONE";
const ROWS = ["No tests", "No docs", "No monitoring", "No plan"];
const ROW_DELAYS = [0, 6, 12, 18];
const BAR_WIDTHS = [0.6, 0.85, 0.5, 0.75, 0.4, 0.9, 0.55];

/** Phone wireframe whose parts appear as the outline draw (0–1) progresses. */
const PhoneDrawing: React.FC<{ draw: number }> = ({ draw }) => {
  const part = (from: number, to: number, max = 1) => lin(draw, [from, to], [0, max]);
  return (
    <svg width={260} height={480} viewBox="0 0 260 480">
      <rect
        x={10}
        y={10}
        width={240}
        height={460}
        rx={30}
        fill={C.surface}
        fillOpacity={draw}
        stroke={C.textSecondary}
        strokeWidth={3}
        strokeDasharray={1500}
        strokeDashoffset={1500 * (1 - draw)}
      />
      <rect x={90} y={15} width={80} height={12} rx={6} fill={C.bg} opacity={part(0.1, 0.2)} />
      <rect x={30} y={32} width={200} height={4} rx={2} fill={C.accent} opacity={part(0.15, 0.25, 0.7)} />
      <rect x={30} y={48} width={200} height={30} fill={C.surfaceLight} opacity={part(0.2, 0.35, 0.8)} />
      <g fill={C.textMuted} opacity={part(0.25, 0.35, 0.6)}>
        {[56, 61, 66].map((y) => (
          <rect key={y} x={40} y={y} width={14} height={2} />
        ))}
      </g>
      <rect
        x={30}
        y={90}
        width={200}
        height={120}
        rx={10}
        fill={alpha(C.accent, 0.08)}
        stroke={C.border}
        opacity={part(0.3, 0.5)}
      />
      <g opacity={part(0.4, 0.55)}>
        <polygon points="100,130 130,155 85,155" fill={C.accent} opacity={0.3} />
        <circle cx={158} cy={125} r={12} fill={C.accent} opacity={0.2} />
      </g>
      {BAR_WIDTHS.map((w, j) => (
        <rect
          key={j}
          x={30}
          y={228 + 22 * j}
          width={200 * w}
          height={8}
          rx={4}
          fill={C.border}
          opacity={part(0.5 + 0.05 * j, 0.6 + 0.05 * j, 0.7)}
        />
      ))}
      <rect x={20} y={420} width={220} height={40} rx={8} fill={C.surfaceLight} opacity={part(0.8, 0.95, 0.6)} />
      <g fill={C.textMuted} opacity={part(0.85, 0.98, 0.5)}>
        {[0, 1, 2, 3].map((n) =>
          n === 1 ? (
            <circle key={n} cx={50 + 48 * n + 8} cy={440} r={8} />
          ) : (
            <rect key={n} x={50 + 48 * n} y={432} width={16} height={16} rx={3} />
          ),
        )}
      </g>
    </svg>
  );
};

const XMark: React.FC<{ size: number; width: number; draw: number }> = ({ size, width, draw }) => {
  const len = size * Math.SQRT2;
  const stroke = {
    stroke: C.accent,
    strokeWidth: width,
    strokeLinecap: "round" as const,
    strokeDasharray: len,
    strokeDashoffset: len * (1 - draw),
  };
  const p = width;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <line x1={p} y1={p} x2={size - p} y2={size - p} {...stroke} />
      <line x1={size - p} y1={p} x2={p} y2={size - p} {...stroke} />
    </svg>
  );
};

const VerdictRow: React.FC<{ frame: number; label: string; delay: number }> = ({
  frame,
  label,
  delay,
}) => {
  const start = 95 + delay;
  const draw = lin(frame, [100 + delay, 112 + delay], [0, 1]);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        opacity: lin(frame, [start, start + 15], [0, 1]),
        transform: `translateX(${lin(frame, [start, start + 15], [30, 0])}px)`,
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          background: alpha(C.accent, 0.08),
          border: `2px solid ${alpha(C.accent, 0.2)}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <XMark size={26} width={3} draw={draw} />
      </div>
      <span
        style={{
          fontSize: 24,
          fontWeight: 700,
          color: C.textSecondary,
          letterSpacing: 1,
          textDecoration: draw > 0.8 ? "line-through" : "none",
          textDecorationColor: C.accent,
          textDecorationThickness: 3,
        }}
      >
        {label}
      </span>
    </div>
  );
};

export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phoneDraw = ease(frame, [5, 65]);
  const infoReveal = ease(frame, [90, 115]);
  const phoneShift = ease(frame, [90, 115], [0, -280]);
  const stamp = spring({ frame: frame - 55, fps, config: { damping: 40, mass: 0.4 } });
  const glitch = interpolate(frame, [85, 93, 100, 115], [0, 1, 0.6, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <SceneShell frame={frame} bgOpacity={0.04} opacity={sceneOpacity(frame, null, [132, 150])}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 260,
          height: 480,
          transform: `translate(calc(-50% + ${phoneShift}px), -50%)`,
        }}
      >
        <PhoneDrawing draw={phoneDraw} />
        {stamp > 0.01 && (
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "38%",
              transform: `translate(-50%, -50%) rotate(-12deg) scale(${stamp})`,
              border: `4px solid ${alpha(C.accent, 0.67)}`,
              borderRadius: 10,
              padding: "10px 32px",
              opacity: Math.min(stamp, 0.65),
              fontSize: 42,
              fontWeight: 900,
              color: C.accent,
              letterSpacing: 8,
              whiteSpace: "nowrap",
            }}
          >
            {STAMP_WORD}
          </div>
        )}
      </div>

      <div
        style={{
          position: "absolute",
          right: "10%",
          top: "50%",
          transform: "translateY(-50%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 20,
          opacity: infoReveal,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            transform: `translate(-50%, -50%) scale(${lin(frame, [110, 125], [0.3, 1])}) rotate(${lin(
              frame,
              [110, 130],
              [-20, -12],
            )}deg)`,
            opacity: lin(frame, [110, 125], [0, 0.12]),
          }}
        >
          <XMark size={180} width={12} draw={1} />
        </div>
        <div
          style={{
            position: "relative",
            fontSize: 32,
            fontWeight: 900,
            color: C.accent,
            textTransform: "uppercase",
            letterSpacing: 3,
          }}
        >
          {VERDICT}
        </div>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 16 }}>
          {ROWS.map((label, i) => (
            <VerdictRow key={label} frame={frame} label={label} delay={ROW_DELAYS[i]} />
          ))}
        </div>
      </div>

      <AbsoluteFill
        style={{
          opacity: glitch,
          mixBlendMode: "screen",
          backgroundImage: `repeating-linear-gradient(0deg, transparent 0px, transparent 2px, ${alpha(
            C.accent,
            0.2,
          )} 2px, ${alpha(C.accent, 0.2)} 3px)`,
        }}
      />

      <RobotGuide
        frame={frame}
        x={3}
        y={3}
        scale={0.7}
        expression={frame >= 86 ? "thinking" : "neutral"}
      />
    </SceneShell>
  );
};
