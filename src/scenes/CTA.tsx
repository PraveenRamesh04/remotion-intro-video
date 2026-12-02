import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, alpha } from "../theme";
import { bob, ease, lin, sceneOpacity } from "../anim";
import { SceneShell } from "../components/SceneShell";
import { RobotGuide } from "../components/RobotGuide";
import { BrandMark } from "../components/BrandMark";

const BUILD_CAPTION = "Got something to build?";
const HEADLINE = "Let's build";
const WEB = "quillstone.example";
const EMAIL = "hello@quillstone.example";
const BARS = [
  { w: 16, h: 24, a: 0.45 },
  { w: 18, h: 36, a: 0.65 },
  { w: 22, h: 52, a: 1 },
  { w: 18, h: 40, a: 0.65 },
  { w: 16, h: 28, a: 0.45 },
];

const chipIcon = { fill: "none", stroke: C.textMuted, strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Chip glyphs: rocket (sprints), two people (senior engineers), key (code ownership). */
const ChipIcon: React.FC<{ kind: number }> = ({ kind }) => (
  <svg width={20} height={20} viewBox="0 0 20 20">
    {kind === 0 ? (
      <g {...chipIcon}>
        <path d="M10 1.5 C13.5 4.5 14 9 13 13.5 H7 C6 9 6.5 4.5 10 1.5 Z" />
        <path d="M7 10.5 L4 15 L7 14 M13 10.5 L16 15 L13 14 M9 16.5 L10 19 L11 16.5" />
        <circle cx={10} cy={7.5} r={1.6} />
      </g>
    ) : null}
    {kind === 1 ? (
      <g {...chipIcon}>
        <circle cx={7} cy={6.5} r={2.8} />
        <path d="M1.8 17 C2.2 12.8 4.4 11 7 11 C9.6 11 11.8 12.8 12.2 17" />
        <circle cx={14} cy={5.5} r={2.3} />
        <path d="M13.5 10 C16.2 10 18 11.8 18.3 15.5" />
      </g>
    ) : null}
    {kind === 2 ? (
      <g {...chipIcon}>
        <circle cx={6} cy={10} r={4} />
        <path d="M10 10 H18.5 M15.5 10 V13 M18 10 V12.5" />
      </g>
    ) : null}
  </svg>
);

const CHIPS = ["Fixed-scope sprints", "Senior engineers", "You own the code"];

const Globe: React.FC = () => (
  <svg width={28} height={28} viewBox="0 0 28 28">
    <g fill="none" stroke={C.accent} strokeWidth={2}>
      <circle cx={14} cy={14} r={12} />
      <ellipse cx={14} cy={14} rx={5.5} ry={12} />
      <line x1={2} y1={14} x2={26} y2={14} />
    </g>
  </svg>
);

const Envelope: React.FC = () => (
  <svg width={28} height={22} viewBox="0 0 28 22">
    <rect x={1.5} y={1.5} width={25} height={19} rx={3} fill="none" stroke={C.textMuted} strokeWidth={2} />
    <path d="M3 4 L14 12.5 L25 4" fill="none" stroke={C.textMuted} strokeWidth={2} strokeLinejoin="round" />
  </svg>
);

const BuildGraphic: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  if (frame < 13 || frame > 82) return null;
  return (
    <div
      style={{
        position: "absolute",
        top: "8%",
        left: 0,
        right: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 16,
        opacity: Math.min(lin(frame, [13, 35], [0, 1]), lin(frame, [68, 82], [1, 0])),
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 52 }}>
        {BARS.map((b, i) => {
          const s = spring({ frame: frame - (13 + 8 * i), fps, config: { damping: 50, mass: 0.3 } });
          return (
            <div
              key={i}
              style={{
                width: b.w,
                height: b.h * s,
                borderRadius: 4,
                backgroundColor: alpha(C.accent, b.a),
                transform: `translateY(${(1 - s) * 10}px)`,
              }}
            />
          );
        })}
      </div>
      <div
        style={{
          width: lin(frame, [13, 35], [0, 120]),
          height: 2,
          background: `linear-gradient(90deg, transparent, ${C.accent}, transparent)`,
        }}
      />
      <div
        style={{
          marginTop: 8,
          fontSize: 22,
          fontWeight: 700,
          color: C.textMuted,
          letterSpacing: 3,
          textTransform: "uppercase",
        }}
      >
        {BUILD_CAPTION}
      </div>
    </div>
  );
};

const Rings: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {[50, 130, 210].map((start) => {
      if (frame < start) return null;
      const t = ((frame - start) % 200) / 200;
      const size = 100 + 500 * t;
      return (
        <div
          key={start}
          style={{
            position: "absolute",
            left: 960 - size / 2,
            top: 540 - size / 2,
            width: size,
            height: size,
            borderRadius: "50%",
            border: `1px solid ${C.accent}`,
            opacity: lin(t, [0, 0.3, 1], [0, 0.15, 0]),
          }}
        />
      );
    })}
  </>
);

const Particles: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {Array.from({ length: 8 }, (_, i) => {
      const start = 30 + 30 * i;
      if (frame < start) return null;
      const t = ((frame - start) % 120) / 120;
      const size = 2 + (i % 2);
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: `${42 + (18 / 7) * i}%`,
            bottom: `${80 * t}%`,
            width: size,
            height: size,
            borderRadius: "50%",
            backgroundColor: C.accent,
            opacity: lin(t, [0, 0.5, 1], [0, 0.2, 0]),
          }}
        />
      );
    })}
  </>
);

export const CTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const mark = lin(frame, [0, 20], [0, 1]);
  const reveal = ease(frame, [73, 100], [0, 100]);
  const headSpring = spring({ frame: frame - 75, fps, config: { damping: 60, mass: 0.4 } });
  const shimmer = interpolate(frame, [105, 145], [-20, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.ease),
  });
  const underline = ease(frame, [100, 135], [0, 100]);
  const address = spring({ frame: frame - 120, fps, config: { damping: 100 } });

  return (
    <SceneShell frame={frame} bgOpacity={0.03} opacity={sceneOpacity(frame, [0, 15], null)}>
      <div
        style={{
          position: "absolute",
          left: 960 - 350,
          top: 540 - 350,
          width: 700,
          height: 700,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${alpha(C.accent, 0.13)} 0%, transparent 60%)`,
          filter: "blur(80px)",
          opacity: lin(frame, [0, 125, 250, 375], [0.1, 0.25, 0.15, 0.2]),
        }}
      />
      <Rings frame={frame} />
      <Particles frame={frame} />
      <BuildGraphic frame={frame} fps={fps} />

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        <div
          style={{
            marginBottom: 30,
            opacity: mark,
            transform: `translateY(${bob(frame, 3, 0.06)}px) scale(${(0.85 + 0.15 * mark) * (1 + 0.008 * Math.sin(frame * 0.08))})`,
          }}
        >
          <BrandMark size={120} />
        </div>

        <div
          style={{
            position: "relative",
            transform: `translateY(${bob(frame, 1.5, 0.07)}px) scale(${0.85 + 0.15 * headSpring})`,
            opacity: frame < 73 ? 0 : 1,
          }}
        >
          <h1
            style={{
              position: "relative",
              margin: 0,
              maxWidth: 1000,
              fontSize: 96,
              fontWeight: 900,
              color: C.accent,
              letterSpacing: -2,
              lineHeight: 1.25,
              textAlign: "center",
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              clipPath: `inset(0 ${100 - reveal}% 0 0)`,
            }}
          >
            {HEADLINE}
            <span
              aria-hidden
              style={{
                position: "absolute",
                inset: 0,
                color: "transparent",
                backgroundImage: `linear-gradient(90deg, transparent ${shimmer}%, ${alpha(C.white, 0.15)} ${shimmer + 10}%, transparent ${shimmer + 20}%)`,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                opacity: frame >= 105 && frame <= 145 ? 1 : 0,
              }}
            >
              {HEADLINE}
            </span>
          </h1>
          <div
            style={{
              marginTop: 6,
              width: `${underline}%`,
              height: 3,
              borderRadius: 2,
              background: `linear-gradient(90deg, ${C.accent}, ${C.accentSoft})`,
              boxShadow: underline > 50 ? `0 0 14px ${alpha(C.accent, 0.6)}` : "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              right: -12,
              top: "10%",
              width: 3,
              height: "65%",
              backgroundColor: C.accent,
              opacity: frame >= 100 && Math.sin(frame * 0.15) > 0 ? 1 : 0,
            }}
          />
        </div>

        <div
          style={{
            marginTop: 56,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 18,
            opacity: address,
            transform: `scale(${0.9 + 0.1 * address})`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Globe />
            <div style={{ fontSize: 36, fontWeight: 800, color: C.textPrimary, letterSpacing: 1 }}>{WEB}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Envelope />
            <div style={{ fontSize: 30, fontWeight: 700, color: C.textSecondary, letterSpacing: 0.5 }}>{EMAIL}</div>
          </div>
        </div>
      </AbsoluteFill>

      {frame >= 160 ? (
        <div
          style={{
            position: "absolute",
            bottom: "6%",
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            gap: 50,
            opacity: lin(frame, [160, 185], [0, 0.6]),
          }}
        >
          {CHIPS.map((chip, i) => (
            <div
              key={chip}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                opacity: lin(frame, [165 + 12 * i, 180 + 12 * i], [0, 1]),
              }}
            >
              <ChipIcon kind={i} />
              <div style={{ fontSize: 16, fontWeight: 700, color: C.textMuted, letterSpacing: 2, textTransform: "uppercase" }}>
                {chip}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <RobotGuide frame={frame} x={92} y={88} scale={0.55} expression="waving" />
    </SceneShell>
  );
};
