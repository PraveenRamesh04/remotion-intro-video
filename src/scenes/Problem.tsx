import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { C, alpha } from "../theme";
import { bob, ease, lin, sceneOpacity } from "../anim";
import { SceneShell } from "../components/SceneShell";
import { RobotGuide } from "../components/RobotGuide";

const KEYS = [0, 60, 97, 158, 252, 345];
const SPEED = [90, 85, 70, 30, 15, 5];
const CHAR_X = [5, 25, 42, 52, 60, 62];
// The runner is drawn in a 60×72 box and shown at this scale so it reads at 1080p.
const RUNNER_SCALE = 2;

const caption: React.CSSProperties = {
  fontSize: 32,
  fontWeight: 900,
  color: C.textMuted,
  textTransform: "uppercase",
  letterSpacing: 5,
  whiteSpace: "nowrap",
};

const smallLabel: React.CSSProperties = {
  fontSize: 22,
  fontWeight: 800,
  color: C.textMuted,
  letterSpacing: 2,
  textTransform: "uppercase",
};

/** Point at `len` from (x, y) along `deg`, where 0° points straight down. */
const limb = (x: number, y: number, len: number, deg: number) => {
  const r = (deg * Math.PI) / 180;
  return { x1: x, y1: y, x2: x + Math.sin(r) * len, y2: y + Math.cos(r) * len };
};

const Runner: React.FC<{ frame: number; speed: number }> = ({ frame, speed }) => {
  const s = speed / 100;
  const cycle = Math.sin(frame * (0.06 + 0.12 * s)) * (0.3 + 0.7 * s);
  const leg = 25 * cycle;
  const arm = 35 * cycle;
  const front = limb(33, 39, 20, leg);
  const back = limb(33, 39, 20, -leg);
  const lean = -10 * s;
  const stroke = { stroke: alpha(C.accent, 0.85), strokeLinecap: "round" as const };

  return (
    <svg
      width={60 * RUNNER_SCALE}
      height={72 * RUNNER_SCALE}
      viewBox="0 0 60 72"
      overflow="visible"
      style={{ filter: `drop-shadow(0 0 ${16 * s}px ${alpha(C.accent, 0.4)})` }}
    >
      {speed > 50 && (
        <g stroke={alpha(C.accent, 0.4)} strokeWidth={1.5} strokeLinecap="round">
          <line x1={2} y1={24} x2={16} y2={24} />
          <line x1={0} y1={31} x2={18} y2={31} />
          <line x1={4} y1={38} x2={16} y2={38} />
        </g>
      )}
      <line {...back} {...stroke} strokeWidth={4.5} opacity={0.7} />
      <line {...limb(33, 24, 15, -arm)} {...stroke} strokeWidth={3} opacity={0.7} />
      <g transform={`rotate(${lean} 33 39)`}>
        <rect x={25} y={21} width={16} height={18} rx={6} fill={alpha(C.accent, 0.8)} />
      </g>
      <line {...front} {...stroke} strokeWidth={4.5} />
      <ellipse cx={front.x2 + 2} cy={front.y2} rx={5} ry={2.5} fill={C.accent} />
      <line {...limb(33, 24, 15, arm)} {...stroke} strokeWidth={3} />
      {speed > 30 && (
        <g fill="none" stroke={C.accentSoft} strokeWidth={1.5} strokeLinecap="round">
          <path d="M25 6 Q18 4 12 8" />
          <path d="M24 11 Q18 10 13 14" />
        </g>
      )}
      <circle cx={34} cy={11} r={10} fill={alpha(C.accent, 0.9)} />
      <circle cx={38} cy={9} r={1.8} fill={C.bg} />
      <circle cx={38.6} cy={8.4} r={0.6} fill={C.white} />
      <path d="M36 15 Q38.5 16.5 41 15" fill="none" stroke={C.bg} strokeWidth={1.2} strokeLinecap="round" />
    </svg>
  );
};

const PersonGlyph: React.FC<{ color: string; briefcase?: boolean }> = ({ color, briefcase }) => (
  <svg
    width={64}
    height={64}
    viewBox="0 0 52 52"
    style={{ filter: `drop-shadow(0 0 10px ${alpha(color, 0.5)})` }}
  >
    <circle cx={26} cy={14} r={10} fill={color} />
    <path d="M6 48 Q6 28 26 28 Q46 28 46 48 Z" fill={color} />
    {briefcase && (
      <rect x={14} y={32} width={24} height={14} rx={2} fill={alpha(C.white, 0.3)} stroke={C.bg} strokeWidth={1.5} />
    )}
  </svg>
);

const PersonaLabel: React.FC<{
  frame: number;
  reveal: [number, number];
  color: string;
  text: string;
  side: "left" | "right";
  briefcase?: boolean;
}> = ({ frame, reveal, color, text, side, briefcase }) => {
  const r = ease(frame, reveal);
  const out = lin(frame, [85, 105], [1, 0]);
  return (
    <div
      style={{
        position: "absolute",
        top: "26%",
        [side]: "8%",
        display: "flex",
        alignItems: "center",
        gap: 18,
        opacity: Math.min(r, out),
        transform: `translateY(${(1 - r) * 20}px)`,
      }}
    >
      <PersonGlyph color={color} briefcase={briefcase} />
      <span
        style={{
          fontSize: 44,
          fontWeight: 900,
          color: C.textPrimary,
          textTransform: "uppercase",
          letterSpacing: 4,
        }}
      >
        {text}
      </span>
    </div>
  );
};

const Speedometer: React.FC<{ frame: number; speed: number }> = ({ frame, speed }) => {
  const color = speed > 50 ? C.green : speed > 25 ? C.amber : C.accent;
  const angle = ((180 - 1.8 * speed) * Math.PI) / 180;
  const arc = "M10 45 A35 35 0 0 1 70 45";
  return (
    <div
      style={{
        position: "absolute",
        top: 50,
        right: 60,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        opacity: lin(frame, [5, 25], [0, 0.8]),
        transform: `translateY(${bob(frame, 2, 0.08)}px)`,
      }}
    >
      <svg width={120} height={75} viewBox="0 0 80 50">
        <path d={arc} fill="none" stroke={C.border} strokeWidth={5} strokeLinecap="round" />
        <path
          d={arc}
          fill="none"
          stroke={color}
          strokeWidth={5}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${speed} 100`}
        />
        <line
          x1={40}
          y1={45}
          x2={40 + Math.cos(angle) * 28}
          y2={45 - Math.sin(angle) * 28}
          stroke={C.textPrimary}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <circle cx={40} cy={45} r={3} fill={C.textPrimary} />
      </svg>
      <span style={smallLabel}>Velocity</span>
    </div>
  );
};

const Gears: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={160} height={160} viewBox="0 0 160 160">
    <g transform={`rotate(${frame * 1.2} 55 55)`} stroke={C.textMuted} fill="none">
      <circle cx={55} cy={55} r={28} strokeWidth={6} />
      <circle cx={55} cy={55} r={12} fill={C.textMuted} stroke="none" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={i}
          x={50}
          y={17}
          width={10}
          height={10}
          rx={2}
          fill={C.textMuted}
          stroke="none"
          transform={`rotate(${i * 45} 55 55)`}
        />
      ))}
    </g>
    <g transform={`rotate(${-frame * 1.8} 100 95)`}>
      <circle cx={100} cy={95} r={18} fill="none" stroke={C.accent} strokeWidth={5} />
      <circle cx={100} cy={95} r={7} fill={C.accent} />
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={96} y={71} width={8} height={7} rx={1.5} fill={C.accent} transform={`rotate(${i * 60} 100 95)`} />
      ))}
    </g>
  </svg>
);

const Warning: React.FC = () => (
  <svg
    width={150}
    height={150}
    viewBox="0 0 120 120"
    style={{ filter: `drop-shadow(0 0 14px ${alpha(C.accent, 0.2)})` }}
  >
    <polygon
      points="60,10 110,100 10,100"
      fill="none"
      stroke={alpha(C.accent, 0.6)}
      strokeWidth={5}
      strokeLinejoin="round"
    />
    <rect x={56} y={45} width={8} height={28} rx={3} fill={C.accent} />
    <circle cx={60} cy={82} r={5} fill={C.accent} />
  </svg>
);

const Wall: React.FC<{
  progress: number;
  left: string;
  top: string;
  maxHeight: number;
  labelPos: React.CSSProperties;
  icon: React.ReactNode;
  text: string;
}> = ({ progress, left, top, maxHeight, labelPos, icon, text }) => (
  <>
    <div
      style={{
        position: "absolute",
        left,
        top,
        width: 4,
        height: `${maxHeight * progress}%`,
        borderRadius: 2,
        background: `linear-gradient(180deg, ${alpha(C.accent, 0.8)}, ${alpha(C.accent, 0.13)})`,
      }}
    />
    <div
      style={{
        position: "absolute",
        ...labelPos,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        opacity: lin(progress, [0.5, 1], [0, 1]),
      }}
    >
      {icon}
      <span style={caption}>{text}</span>
    </div>
  </>
);

const Impact: React.FC<{
  frame: number;
  at: number;
  peak: number;
  peakAt: number;
  endAt: number;
  debrisEnd: number;
  x: number;
  y: number;
}> = ({ frame, at, peak, peakAt, endAt, debrisEnd, x, y }) => {
  if (frame < at || frame > debrisEnd) return null;
  const p = lin(frame, [at, debrisEnd], [0, 1]);
  const dotOpacity = lin(p, [0, 0.2, 1], [0, 0.5, 0]);
  return (
    <>
      <AbsoluteFill
        style={{
          backgroundColor: C.accent,
          mixBlendMode: "overlay",
          opacity: lin(frame, [at, peakAt, endAt], [0, peak, 0]),
        }}
      />
      {Array.from({ length: 12 }, (_, i) => {
        // Spread −90°..+90°, flying back from the wall (to the left).
        const deg = -90 + (180 * i) / 11 + (random(`a${at}-${i}`) - 0.5) * 10;
        const dist = (30 + 40 * random(`d${at}-${i}`)) * p;
        const r = (deg * Math.PI) / 180;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - Math.cos(r) * dist,
              top: y + Math.sin(r) * dist,
              width: 3,
              height: 3,
              backgroundColor: C.accent,
              opacity: dotOpacity,
            }}
          />
        );
      })}
    </>
  );
};

export const Problem: React.FC = () => {
  const frame = useCurrentFrame();

  const speed = lin(frame, KEYS, SPEED);
  const charX = lin(frame, KEYS, CHAR_X);
  const shake1 = frame >= 158 && frame <= 172 ? lin(frame, [158, 172], [6, 0]) * Math.sin(frame * 2.5) : 0;
  const shake2 = frame >= 252 && frame <= 270 ? lin(frame, [252, 270], [8, 0]) * Math.sin(frame * 2.5) : 0;
  const wall1 = ease(frame, [150, 170]);
  const wall2 = ease(frame, [244, 264]);
  const speedOpacity = lin(frame, [0, 97, 200], [0.8, 0.4, 0]);
  const progressFill = lin(frame, [0, 97, 158, 252, 345], [5, 45, 45, 38, 30]);
  const progressColor = frame < 158 ? C.green : frame < 252 ? C.amber : C.accent;
  const gridShift = lin(frame, [0, 345], [0, -400]);

  return (
    <SceneShell
      frame={frame}
      bgOpacity={0.03}
      opacity={sceneOpacity(frame, [0, 15], [315, 345])}
    >
      <AbsoluteFill style={{ transform: `translateX(${shake1 + shake2}px)` }}>
        {/* track */}
        <div
          style={{
            position: "absolute",
            top: "42%",
            left: "5%",
            right: "5%",
            height: "16%",
            overflow: "hidden",
            opacity: 0.25,
          }}
        >
          <div style={{ position: "absolute", inset: 0, transform: `translateX(${gridShift}px)` }}>
            {Array.from({ length: 30 }, (_, i) => (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: i * 70,
                  top: 0,
                  bottom: 0,
                  width: 1,
                  backgroundColor: C.textSecondary,
                }}
              />
            ))}
          </div>
          {["0%", "50%", "calc(100% - 1px)"].map((top) => (
            <div
              key={top}
              style={{ position: "absolute", top, left: 0, right: 0, height: 1, backgroundColor: C.textSecondary }}
            />
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "5%",
            right: "5%",
            height: 2,
            background: `linear-gradient(90deg, ${alpha(C.accent, 0.4)}, ${C.border})`,
          }}
        />

        <PersonaLabel frame={frame} reveal={[11, 30]} color={C.accent} text="Founder" side="left" />
        <PersonaLabel
          frame={frame}
          reveal={[50, 69]}
          color={C.blue}
          text="Product lead"
          side="right"
          briefcase
        />

        <Wall
          progress={wall1}
          left="55%"
          top="30%"
          maxHeight={40}
          labelPos={{ top: "5%", left: "50%" }}
          icon={<Gears frame={frame} />}
          text="Rewrites"
        />
        <Wall
          progress={wall2}
          left="72%"
          top="28%"
          maxHeight={42}
          labelPos={{ top: "3%", left: "68%" }}
          icon={<Warning />}
          text="Tech debt"
        />

        {/* speed lines trail behind the runner */}
        {Array.from({ length: 5 }, (_, i) => {
          const end = Math.max(5, charX - 3 - 1.5 * i);
          const width = (speed / 100) * (220 - i * 25);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                top: `${47 + (i - 2) * 2}%`,
                left: `calc(${end}% - ${width}px)`,
                width,
                height: 2,
                borderRadius: 1,
                background: `linear-gradient(90deg, transparent, ${C.accent})`,
                opacity: speedOpacity * (1 - 0.15 * i),
              }}
            />
          );
        })}

        <div
          style={{
            position: "absolute",
            left: `${charX}%`,
            top: "50%",
            transform: "translate(-50%, -84%)",
          }}
        >
          <Runner frame={frame} speed={speed} />
        </div>

        <Impact frame={frame} at={158} peak={0.3} peakAt={162} endAt={168} debrisEnd={190} x={1056} y={540} />
        <Impact frame={frame} at={252} peak={0.4} peakAt={256} endAt={264} debrisEnd={288} x={1382} y={540} />
      </AbsoluteFill>

      <Speedometer frame={frame} speed={speed} />

      <div
        style={{
          position: "absolute",
          bottom: 60,
          left: "10%",
          ...smallLabel,
          opacity: lin(frame, [10, 30], [0, 0.5]),
        }}
      >
        Progress
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 50,
          left: "10%",
          right: "10%",
          height: 3,
          backgroundColor: C.surface,
          opacity: lin(frame, [10, 30], [0, 0.7]),
        }}
      >
        <div style={{ width: `${progressFill}%`, height: "100%", backgroundColor: progressColor }} />
      </div>

      {frame >= 260 && (
        <AbsoluteFill
          style={{
            border: `2px solid ${C.accent}`,
            opacity: lin(frame % 25, [0, 12, 25], [0.12, 0.4, 0.12]),
          }}
        />
      )}

      <RobotGuide
        frame={frame}
        x={88}
        y={3}
        scale={0.6}
        expression={frame >= 159 ? "thinking" : "neutral"}
      />
    </SceneShell>
  );
};
