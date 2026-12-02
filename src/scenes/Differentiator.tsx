import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, alpha } from "../theme";
import { bob, ease, lin, sceneOpacity } from "../anim";
import { SceneShell } from "../components/SceneShell";
import { RobotGuide, Expression } from "../components/RobotGuide";

/*
 * Timing follows the voiceover onsets (voice/script.json, scene starts at global 1320):
 *   diff-1 −3 approach · diff-2 76 "here's how" · diff-3 134 architecture · diff-4 244 team
 *   diff-5 339 hard questions · diff-6 468 AI · diff-7 562 speed.
 * The spec's stale cues 286 / 485 are not used: phase 3 is pulled 12 frames earlier so the
 * team heading lands with diff-4, and phase 4 17 frames earlier so the layers land with diff-6.
 */
const P1 = [0, 30, 125, 150];
const P2 = [134, 164, 232, 254];
const P3 = [243, 260, 455, 483];
const P4 = [468, 498, 610, 645];
const S3 = 243 - 255; // phase 3 shift against the spec's local frames
const S4 = 468 - 485; // phase 4 shift against the spec's local frames
const QUESTIONS_AT = 337; // question cells start so the first one reads at diff-5 (339)
const FINAL_CAPTION_AT = 562; // diff-7

const BRAND = "Quillstone";
const BUBBLES = [
  { text: "What are users stuck on?", side: "left" as const, delay: 276 + S3, top: 40 },
  { text: "Here's the data.", side: "right" as const, delay: 290 + S3, top: 90 },
  { text: "Ship it Friday.", side: "left" as const, delay: 304 + S3, top: 140 },
];

const windowOpacity = (frame: number, k: number[]): number =>
  Math.min(lin(frame, [k[0], k[1]], [0, 1]), lin(frame, [k[2], k[3]], [1, 0]));

const drawn = (p: number) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p });

/** Point at fraction t along a polyline. */
const along = (pts: number[][], t: number): number[] => {
  const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = segs.reduce((a, b) => a + b, 0);
  let d = Math.min(1, Math.max(0, t)) * total;
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i]) {
      const r = segs[i] ? d / segs[i] : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r];
    }
    d -= segs[i];
  }
  return pts[pts.length - 1];
};

const label = (size: number, color: string, spacing: number): React.CSSProperties => ({
  fontSize: size,
  fontWeight: 900,
  color,
  letterSpacing: spacing,
  textTransform: "uppercase",
  whiteSpace: "nowrap",
});

/* ---------------------------------------------------------------- phase 1: the wheel */

const starPoints = (n: number, outer: number, inner: number, cx = 80, cy = 80): string =>
  Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI * i) / n - Math.PI / 2;
    return `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`;
  }).join(" ");

const FacetStar: React.FC<{ frame: number }> = ({ frame }) => (
  <svg
    width={160}
    height={160}
    viewBox="0 0 160 160"
    style={{ transform: `rotate(${frame * 0.5}deg) scale(${1 + 0.04 * Math.sin(frame * 0.1)})` }}
  >
    <polygon points={starPoints(8, 72, 38)} fill={alpha(C.accent, 0.2)} stroke={C.accent} strokeWidth={2.5} strokeLinejoin="round" />
    <polygon points={starPoints(4, 40, 18)} fill={alpha(C.accent, 0.2)} stroke={C.accent} strokeWidth={2.5} strokeLinejoin="round" />
    <circle cx={80} cy={80} r={8} fill={C.accent} fillOpacity={0.7} />
  </svg>
);

// Spec offsets, with dy stretched 1.5× so the bobbing pills clear the 56 px heading.
const BADGES = [
  { word: "Strategy", dx: -380, dy: -90 },
  { word: "Design", dx: 320, dy: -75 },
  { word: "AI", dx: -340, dy: 120 },
  { word: "Scale", dx: 360, dy: 105 },
];

const HeadingBlock: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ opacity: Math.min(lin(frame, [0, 15], [0, 1]), lin(frame, [50, 70], [1, 0])) }}>
    <div style={{ position: "absolute", left: 960 - 80, top: 300 }}>
      <FacetStar frame={frame} />
    </div>
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 540 - 34,
        textAlign: "center",
        lineHeight: "68px",
        ...label(56, C.accent, 4),
      }}
    >
      Approach over tools
    </div>
    {BADGES.map((b, i) => (
      <div
        key={b.word}
        style={{
          position: "absolute",
          left: 960 + b.dx,
          top: 540 + b.dy,
          transform: `translate(-50%, -50%) translateY(${bob(frame, 6, 0.07, i * 1.3)}px)`,
          opacity: lin(frame, [8 + 7 * i, 18 + 7 * i], [0, 0.7]),
          padding: "8px 20px",
          borderRadius: 999,
          backgroundColor: alpha(C.accent, 0.07),
          border: `1.5px solid ${alpha(C.accent, 0.2)}`,
          ...label(18, C.accent, 3),
          fontWeight: 800,
        }}
      >
        {b.word}
      </div>
    ))}
  </AbsoluteFill>
);

const ICON_STROKE = { fill: "none", stroke: C.accent, strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const ConceptIcon: React.FC<{ kind: number }> = ({ kind }) => (
  <svg width={36} height={36} viewBox="0 0 24 24">
    {kind === 0 ? (
      <g {...ICON_STROKE}>
        <path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" fill={alpha(C.accent, 0.15)} />
        <path d="M9.5 19h5M10.5 21.5h3" />
      </g>
    ) : null}
    {kind === 1 ? (
      <g {...ICON_STROKE}>
        <path d="M14.5 4.5a4.5 4.5 0 0 0 5 5.9L20.5 9.4M14.5 4.5l-1 1M14.5 4.5a4.5 4.5 0 0 0-4.6 5.8L3.5 16.7a1.9 1.9 0 0 0 2.7 2.7l6.4-6.4a4.5 4.5 0 0 0 5.8-4.6l-2.6 2.6-2.4-.6-.6-2.4z" fill={alpha(C.accent, 0.15)} />
      </g>
    ) : null}
    {kind === 2 ? (
      <g {...ICON_STROKE}>
        <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill={alpha(C.accent, 0.15)} />
        <circle cx={12} cy={12} r={3} fill={C.accent} />
      </g>
    ) : null}
    {kind === 3 ? (
      <polygon points="13.5,2 4.5,13.5 11,13.5 10,22 19.5,10 13,10" {...ICON_STROKE} fill={alpha(C.accent, 0.25)} />
    ) : null}
  </svg>
);

const CONCEPTS = [
  { left: 35, top: 25, lines: ["Product", "thinking"] },
  { left: 490, top: 25, lines: ["System", "design"] },
  { left: 35, top: 255, lines: ["User", "focus"] },
  { left: 490, top: 255, lines: ["Speed", ""] },
];
const NODE_W = 175;
const HUB = [350, 185];
// Circuit ends: the four concept icons (pulled back short of the icon) plus two side stubs.
const CIRCUIT_ENDS = [
  ...CONCEPTS.map((c) => {
    const tx = c.left + NODE_W / 2;
    const ty = c.top + 18;
    const len = Math.hypot(tx - HUB[0], ty - HUB[1]);
    const k = (len - 34) / len;
    return [HUB[0] + (tx - HUB[0]) * k, HUB[1] + (ty - HUB[1]) * k];
  }),
  [93, 185],
  [607, 185],
];

const CentralGear: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={280} height={280} viewBox="0 0 150 150">
    <g transform={`rotate(${frame * 0.5} 75 75)`}>
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={71} y={75 - 62 - 5} width={8} height={10} rx={1.5} fill={alpha(C.accent, 0.33)} transform={`rotate(${22.5 * i} 75 75)`} />
      ))}
    </g>
    <circle cx={75} cy={75} r={52} fill={C.bg} stroke={alpha(C.accent, 0.27)} strokeWidth={3} />
    <circle cx={75} cy={75} r={32} fill="none" stroke={C.accent} strokeWidth={2.5} strokeDasharray="12 6" strokeDashoffset={frame * 0.4} />
    {[0, 72, 144, 216, 288].map((deg, i) => {
      const a = ((deg - 90) * Math.PI) / 180;
      const x = 75 + Math.cos(a) * 20;
      const y = 75 + Math.sin(a) * 20;
      const p = lin(frame, [10 + 8 * i, 20 + 8 * i], [0, 1]);
      return (
        <g key={deg} opacity={p}>
          <line x1={75} y1={75} x2={x} y2={y} stroke={C.accent} strokeWidth={1.5} strokeOpacity={0.6} />
          <circle cx={x} cy={y} r={3} fill={C.accent} />
        </g>
      );
    })}
    <circle cx={75} cy={75} r={8 + 2 * Math.sin(frame * 0.15)} fill={C.accent} />
  </svg>
);

const GearBlock: React.FC<{ frame: number }> = ({ frame }) => {
  const p = ease(frame, [55, 80]);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", opacity: lin(frame, [55, 80], [0, 1]) }}>
      <div style={{ position: "relative", width: 700, height: 440, transform: `scale(${0.85 + 0.15 * p})` }}>
        <svg width={700} height={440} style={{ position: "absolute", inset: 0 }}>
          {CIRCUIT_ENDS.map(([x, y], i) => {
            const d = lin(frame, [60 + 4 * i, 85 + 4 * i], [0, 1]);
            return (
              <g key={i}>
                <line x1={HUB[0]} y1={HUB[1]} x2={HUB[0] + (x - HUB[0]) * d} y2={HUB[1] + (y - HUB[1]) * d} stroke={alpha(C.accent, 0.15)} strokeWidth={1} />
                {d >= 1 ? <circle cx={x} cy={y} r={4} fill={alpha(C.accent, 0.3)} /> : null}
              </g>
            );
          })}
        </svg>
        <div style={{ position: "absolute", left: HUB[0] - 140, top: HUB[1] - 140 }}>
          <CentralGear frame={frame} />
        </div>
        {CONCEPTS.map((c, i) => {
          const q = lin(frame, [75 + 6 * i, 95 + 6 * i], [0, 1]);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: c.left,
                top: c.top,
                width: NODE_W,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
                opacity: q,
                transform: `translateY(${bob(frame, 4, 0.06, i)}px) scale(${0.7 + 0.3 * q})`,
              }}
            >
              <ConceptIcon kind={i} />
              <div style={{ fontSize: 16, fontWeight: 700, color: C.textMuted, letterSpacing: 1.5, textTransform: "uppercase", textAlign: "center", lineHeight: 1.3 }}>
                {c.lines[0]}
                {c.lines[1] ? <br /> : null}
                {c.lines[1]}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ ...label(48, C.accent, 4), marginTop: -20, transform: `translateY(${bob(frame, 3, 0.06)}px)` }}>How we think</div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ phase 2: blueprint */

const BOXES = [
  { name: "API GATEWAY", x: 250, y: 20, w: 200, h: 60, color: C.accent, size: 14 },
  { name: "FRONTEND", x: 50, y: 160, w: 160, h: 60, color: C.blue, size: 14 },
  { name: "BACKEND", x: 270, y: 160, w: 160, h: 60, color: C.green, size: 14 },
  { name: "SERVICES", x: 490, y: 160, w: 160, h: 60, color: C.violet, size: 14 },
  { name: "QUEUE", x: 440, y: 100, w: 80, h: 35, color: C.accent, size: 9 },
  { name: "CACHE", x: 130, y: 305, w: 100, h: 40, color: C.green, size: 10 },
  { name: "MONITORING", x: 470, y: 305, w: 120, h: 40, color: C.amber, size: 10 },
];
const TO_FRONTEND = [[350, 80], [350, 145], [130, 145], [130, 160]];
const TO_BACKEND = [[350, 80], [350, 160]];
const TO_SERVICES = [[350, 80], [350, 145], [570, 145], [570, 160]];
const CONNECTORS = [
  "M350 80 V145 H130 V160",
  "M350 80 V160",
  "M350 145 H570 V160",
  "M350 220 V295",
  "M230 325 H290",
  "M470 325 H410",
  "M445 100 V80",
  "M520 117 H570 V145",
];

const Builder: React.FC<{ x: number; y: number; frame: number; kind: number; walking?: boolean }> = ({
  x,
  y,
  frame,
  kind,
  walking,
}) => {
  const step = walking ? Math.sin(frame * 0.5) * 4 : 0;
  const hammer = kind === 1 ? Math.sin(frame * 0.6) * 35 - 20 : 0;
  const type = kind === 2 ? Math.sin(frame * 1.2) * 1.5 : 0;
  const limb = { stroke: C.textSecondary, strokeWidth: 1.4, strokeLinecap: "round" as const, fill: "none" };
  return (
    <g transform={`translate(${x} ${y})`} opacity={0.7}>
      <circle cx={0} cy={-27} r={5} fill={C.textSecondary} />
      <line x1={0} y1={-22} x2={0} y2={-10} {...limb} strokeWidth={1.5} />
      <line x1={0} y1={-10} x2={-4 + step} y2={0} {...limb} />
      <line x1={0} y1={-10} x2={4 - step} y2={0} {...limb} />
      {kind === 1 ? (
        <>
          <line x1={0} y1={-19} x2={-6} y2={-12} {...limb} />
          <g transform={`rotate(${hammer} 0 -19)`}>
            <line x1={0} y1={-19} x2={9} y2={-19} {...limb} />
            <line x1={9} y1={-19} x2={9} y2={-26} {...limb} />
            <rect x={6} y={-30} width={7} height={4} fill={C.blue} />
          </g>
        </>
      ) : null}
      {kind === 2 ? (
        <>
          <line x1={0} y1={-19} x2={7} y2={-13 + type} {...limb} />
          <line x1={0} y1={-19} x2={9} y2={-13 - type} {...limb} />
          <rect x={6} y={-12} width={12} height={2} fill={C.green} />
          <path d="M8 -12 L12 -20 H22 L18 -12" fill={alpha(C.green, 0.3)} stroke={C.green} strokeWidth={0.8} />
        </>
      ) : null}
      {kind === 3 ? (
        <>
          <line x1={0} y1={-19} x2={9} y2={-15} {...limb} />
          <line x1={0} y1={-17} x2={9} y2={-12} {...limb} />
          <g transform={`rotate(${frame * 4} 17 -13)`}>
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <rect key={a} x={16} y={-21} width={2} height={3} fill={C.violet} transform={`rotate(${a} 17 -13)`} />
            ))}
            <circle cx={17} cy={-13} r={6} fill={C.bg} stroke={C.violet} strokeWidth={1.4} />
            <circle cx={17} cy={-13} r={2} fill={C.violet} />
          </g>
        </>
      ) : null}
      {kind === 4 ? (
        <>
          <line x1={0} y1={-19} x2={7} y2={-15} {...limb} />
          <line x1={0} y1={-19} x2={-5} y2={-12} {...limb} />
          <rect x={6} y={-22} width={8} height={11} rx={1} fill={C.surface} stroke={C.textSecondary} strokeWidth={1} />
          <line x1={8} y1={-18} x2={12} y2={-18} stroke={C.textSecondary} strokeWidth={0.8} />
          <line x1={8} y1={-15} x2={12} y2={-15} stroke={C.textSecondary} strokeWidth={0.8} />
        </>
      ) : null}
      {kind === 0 ? (
        <>
          <line x1={0} y1={-19} x2={-5 - step} y2={-12} {...limb} />
          <line x1={0} y1={-19} x2={5 + step} y2={-12} {...limb} />
        </>
      ) : null}
    </g>
  );
};

const Blueprint: React.FC<{ frame: number }> = ({ frame }) => {
  const d = ease(frame, [134, 236]);
  const flows = [TO_FRONTEND, TO_BACKEND, TO_SERVICES];
  return (
    <AbsoluteFill style={{ opacity: windowOpacity(frame, P2) }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 20 }, (_, i) => (
          <line key={`v${i}`} x1={i * 100} y1={0} x2={i * 100} y2={1080} stroke={alpha(C.accent, 0.04)} strokeWidth={0.5} />
        ))}
        {Array.from({ length: 11 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={i * 100} x2={1920} y2={i * 100} stroke={alpha(C.accent, 0.04)} strokeWidth={0.5} />
        ))}
      </svg>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 60 }}>
        <svg width={1100} height={620} viewBox="0 0 700 400" style={{ overflow: "visible" }}>
          {CONNECTORS.map((path, i) => (
            <path key={i} d={path} fill="none" stroke={alpha(C.white, 0.25)} strokeWidth={1.5} {...drawn(lin(d, [0.25 + 0.04 * i, 0.7 + 0.03 * i], [0, 1]))} />
          ))}
          {BOXES.map((b) => (
            <g key={b.name}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} fill={alpha(b.color, 0.1 * d)} stroke={b.color} strokeWidth={2} {...drawn(d)} />
              <text
                x={b.x + b.w / 2}
                y={b.y + b.h / 2 + b.size * 0.36}
                textAnchor="middle"
                fontSize={b.size}
                fontWeight={800}
                letterSpacing={1}
                fill={b.color}
                opacity={lin(d, [0.3, 0.6], [0, 1])}
              >
                {b.name}
              </text>
            </g>
          ))}
          <g opacity={lin(d, [0.2, 0.6], [0, 1])}>
            <path d="M290 310 V340 A60 15 0 0 0 410 340 V310" fill={alpha(C.white, 0.04)} stroke={C.textMuted} strokeWidth={2} />
            <ellipse cx={350} cy={310} rx={60} ry={15} fill={C.surface} stroke={C.textMuted} strokeWidth={2} />
            <text x={350} y={376} textAnchor="middle" fontSize={16} fontWeight={800} letterSpacing={1} fill={C.textSecondary}>
              DATABASE
            </text>
          </g>
          {[[350, 80], [130, 160], [350, 160], [570, 160]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill={alpha(C.accent, 0.7)} opacity={lin(d, [0.6, 0.8], [0, 1])} />
          ))}
          {d > 0.5
            ? flows.map((pts, i) => {
                const t = ((frame + 50 - i * 15) % 50) / 50;
                const [x, y] = along(pts, t);
                return <circle key={i} cx={x} cy={y} r={3} fill={C.accent} opacity={lin(t, [0, 0.15, 0.85, 1], [0, 1, 1, 0])} />;
              })
            : null}
          {d >= 0.35 ? <Builder x={lin(d, [0.35, 0.55], [262, 438])} y={20} frame={frame} kind={0} walking={d < 0.55} /> : null}
          {d >= 0.45 ? <Builder x={70} y={160} frame={frame} kind={1} /> : null}
          {d >= 0.5 ? <Builder x={395} y={160} frame={frame} kind={2} /> : null}
          {d >= 0.55 ? <Builder x={600} y={160} frame={frame} kind={3} /> : null}
          {d >= 0.65 ? <Builder x={258} y={392} frame={frame} kind={4} /> : null}
        </svg>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          bottom: "6%",
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 18,
          transform: `translateY(${bob(frame, 3, 0.06)}px)`,
        }}
      >
        <svg width={40} height={40} viewBox="0 0 40 40">
          <rect x={3} y={3} width={34} height={34} rx={4} fill="none" stroke={C.accent} strokeWidth={2.5} />
          <path d="M3 20 H37 M20 3 V37" stroke={alpha(C.accent, 0.5)} strokeWidth={1.5} />
          <circle cx={20} cy={20} r={4} fill={C.accent} />
        </svg>
        <div style={label(40, C.accent, 4)}>Architecture first</div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------ phase 3: partner workspace */

/** Drawn in a solid colour with group opacity so overlapping limbs don't double up. */
const Silhouette: React.FC<{ color: string; opacity?: number; mirror?: boolean }> = ({ color, opacity = 1, mirror }) => (
  <svg width={100} height={150} viewBox="0 0 100 150" style={{ transform: mirror ? "scaleX(-1)" : undefined, opacity }}>
    <circle cx={50} cy={25} r={18} fill={color} />
    <rect x={35} y={48} width={30} height={45} rx={10} fill={color} />
    <path d="M60 58 L80 80 M42 60 L68 84" stroke={color} strokeWidth={6} strokeLinecap="round" />
    <rect x={55} y={80} width={45} height={28} rx={3} fill={C.surface} stroke={color} strokeWidth={2} />
    <path d="M42 92 L38 140 M58 92 L62 140" stroke={color} strokeWidth={7} strokeLinecap="round" />
  </svg>
);

const Monitor: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={240} height={180} viewBox="0 0 200 150">
    <rect x={10} y={5} width={180} height={110} rx={6} fill={C.surface} stroke={C.textSecondary} strokeWidth={2} />
    {[90, 70, 110, 55, 85].map((w, l) => (
      <rect
        key={l}
        x={25}
        y={22 + 16 * l}
        width={w * lin(frame, [264 + S3 + 3 * l, 272 + S3 + 3 * l], [0, 1])}
        height={6}
        rx={2}
        fill={l === 2 ? alpha(C.green, 0.5) : alpha(C.accent, 0.2)}
      />
    ))}
    <rect x={25 + ((frame * 1.2) % 110)} y={20} width={2} height={10} fill={C.accent} opacity={Math.sin(frame * 0.4) > 0 ? 1 : 0.2} />
    <rect x={94} y={115} width={12} height={20} fill={alpha(C.white, 0.105)} />
    <rect x={65} y={135} width={70} height={6} rx={3} fill={alpha(C.white, 0.105)} />
  </svg>
);

const Workspace: React.FC<{ frame: number }> = ({ frame }) => {
  const at = (from: number, to: number) => lin(frame, [from + S3, to + S3], [0, 1]);
  const you = at(258, 270);
  const us = at(260, 272);
  return (
    <div style={{ position: "relative", width: 900, height: 440, zIndex: 1 }}>
      <div
        style={{
          position: "absolute",
          left: 100,
          bottom: 50,
          width: 700,
          height: 8,
          borderRadius: 4,
          background: `linear-gradient(90deg, ${C.surfaceLight}, ${C.border}, ${C.surfaceLight})`,
          opacity: at(255, 265),
        }}
      />
      <div style={{ position: "absolute", left: 330, top: 30, opacity: at(257, 268) }}>
        <Monitor frame={frame} />
      </div>
      {[
        { side: "left" as const, p: you, color: C.white, fade: 0.5, name: "You", dx: -30 },
        { side: "right" as const, p: us, color: C.accent, fade: 1, name: BRAND, dx: 30 },
      ].map((f) => (
        <div
          key={f.side}
          style={{
            position: "absolute",
            [f.side]: 60,
            bottom: 60,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: f.p,
            transform: `translateX(${(1 - f.p) * f.dx}px)`,
          }}
        >
          <Silhouette color={f.color} opacity={f.fade} mirror={f.side === "right"} />
          <div style={{ ...label(18, f.color, 3), marginTop: 6, opacity: f.fade }}>{f.name}</div>
        </div>
      ))}
      <svg width={900} height={440} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <path
          d="M110 402 Q450 452 790 402"
          fill="none"
          stroke={C.accent}
          strokeWidth={2}
          strokeDasharray="8 4"
          opacity={lin(frame, [282 + S3, 295 + S3], [0, 0.35])}
        />
      </svg>
      <svg width={100} height={100} viewBox="0 0 100 100" style={{ position: "absolute", left: 20, top: 20, opacity: 0.7 * at(271, 283) }}>
        <rect x={2} y={2} width={96} height={96} rx={8} fill="none" stroke={C.border} strokeWidth={2} />
        {[C.accent, C.green, C.blue, C.violet].map((c, i) => (
          <rect key={c} x={14 + (i % 2) * 40} y={14 + Math.floor(i / 2) * 40} width={32} height={32} rx={4} fill={alpha(c, 0.25)} stroke={alpha(c, 0.5)} />
        ))}
      </svg>
      <svg width={60} height={80} viewBox="0 0 60 80" style={{ position: "absolute", right: 20, top: 20, opacity: 0.7 * at(274, 285) }}>
        <path d="M2 2 H44 L58 16 V78 H2 Z" fill={C.surface} stroke={C.border} strokeWidth={2} />
        {[16, 26, 36, 46, 56].map((y, i) => (
          <rect key={y} x={10} y={y} width={[34, 40, 28, 38, 22][i]} height={3} rx={1.5} fill={C.textMuted} />
        ))}
        <circle cx={46} cy={66} r={8} fill={C.green} />
        <path d="M42 66 l3 3 l5 -6" fill="none" stroke={C.bg} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {BUBBLES.map((b) => {
        const p = ease(frame, [b.delay, b.delay + 15]);
        const o = Math.min(p, lin(frame, [b.delay + 40, b.delay + 55], [1, 0]));
        if (o <= 0) return null;
        const tint = b.side === "left" ? C.white : C.accent;
        return (
          <div
            key={b.text}
            style={{
              position: "absolute",
              top: b.top,
              // Left bubbles end just short of the monitor; right ones start just past it.
              ...(b.side === "left" ? { right: 900 - 326 } : { left: 582 }),
              whiteSpace: "nowrap",
              padding: "8px 14px",
              borderRadius: 12,
              backgroundColor: alpha(tint, 0.13),
              border: `1px solid ${alpha(tint, 0.13)}`,
              color: b.side === "left" ? C.textSecondary : C.accent,
              fontSize: 14,
              fontWeight: 700,
              lineHeight: 1.35,
              opacity: o,
              transform: `translateY(${(1 - p) * 6}px) scale(${0.8 + 0.2 * p})`,
              transformOrigin: b.side === "left" ? "right bottom" : "left bottom",
            }}
          >
            {b.text}
          </div>
        );
      })}
    </div>
  );
};

const QuestionCell: React.FC<{ frame: number; i: number }> = ({ frame, i }) => {
  const show = ease(frame, [QUESTIONS_AT + 12 * i, QUESTIONS_AT + 20 + 12 * i]);
  const morphStart = QUESTIONS_AT + 22 + 12 * i;
  const m = lin(frame, [morphStart, morphStart + 28], [0, 1]);
  const ring = frame > morphStart + 14 ? ((frame - morphStart - 14) % 40) / 40 : 0;
  return (
    <div
      style={{
        position: "relative",
        width: 56,
        height: 56,
        borderRadius: 14,
        border: `1.5px solid ${m > 0.5 ? alpha(C.green, 0.4) : C.border}`,
        backgroundColor: C.surface,
        opacity: show,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {ring > 0 ? (
        <div
          style={{
            position: "absolute",
            inset: -12 * ring,
            borderRadius: 14 + 12 * ring,
            border: `2px solid ${C.green}`,
            opacity: 0.5 * (1 - ring),
          }}
        />
      ) : null}
      <div style={{ position: "absolute", fontSize: 38, fontWeight: 800, color: C.textMuted, opacity: lin(m, [0, 0.5], [1, 0]), lineHeight: 1 }}>?</div>
      <svg width={34} height={34} viewBox="0 0 34 34" style={{ position: "absolute", opacity: lin(m, [0.5, 1], [0, 1]), filter: `drop-shadow(0 0 8px ${C.green})` }}>
        <path d="M6 18 L14 26 L28 9" fill="none" stroke={C.green} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
};

const PartnerPhase: React.FC<{ frame: number }> = ({ frame }) => {
  const head = lin(frame, [256 + S3, 268 + S3], [0, 1]);
  return (
    <AbsoluteFill style={{ opacity: windowOpacity(frame, P3) }}>
      <div
        style={{
          position: "absolute",
          top: 40,
          left: 0,
          right: 0,
          textAlign: "center",
          opacity: head,
          transform: `translateY(${(1 - head) * 15}px)`,
          ...label(36, C.textSecondary, 4),
        }}
      >
        One team, one goal
      </div>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 36, paddingTop: 40 }}>
        <Workspace frame={frame} />
        <div style={{ display: "flex", gap: 40 }}>
          {[0, 1, 2].map((i) => (
            <QuestionCell key={i} frame={frame} i={i} />
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- phase 4: layers */

const LAYERS = [
  { name: "Frontend", color: C.blue, x: 0, y: 0 },
  { name: "Backend", color: C.green, x: 460, y: 0 },
  { name: "Data", color: C.violet, x: 0, y: 290 },
  { name: "Infra", color: C.accent, x: 460, y: 290 },
];

const LayerGlyph: React.FC<{ i: number; color: string }> = ({ i, color }) => {
  const s = { fill: "none", stroke: color, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg width={32} height={32} viewBox="0 0 32 32">
      {i === 0 ? (
        <g {...s}>
          <rect x={3} y={5} width={26} height={22} rx={3} />
          <path d="M3 11 H29" />
          <circle cx={7} cy={8} r={0.8} fill={color} />
          <circle cx={10} cy={8} r={0.8} fill={color} />
        </g>
      ) : null}
      {i === 1 ? (
        <g {...s}>
          <rect x={4} y={5} width={24} height={9} rx={2} />
          <rect x={4} y={18} width={24} height={9} rx={2} />
          <circle cx={9} cy={9.5} r={1} fill={color} />
          <circle cx={9} cy={22.5} r={1} fill={color} />
        </g>
      ) : null}
      {i === 2 ? (
        <g {...s}>
          <ellipse cx={16} cy={8} rx={10} ry={4} />
          <path d="M6 8 V24 C6 26.2 10.5 28 16 28 C21.5 28 26 26.2 26 24 V8 M6 16 C6 18.2 10.5 20 16 20 C21.5 20 26 18.2 26 16" />
        </g>
      ) : null}
      {i === 3 ? (
        <path d="M9 25 H24 A6 6 0 0 0 23 13.1 A8 8 0 0 0 8 13.5 A5.8 5.8 0 0 0 9 25 Z" {...s} />
      ) : null}
    </svg>
  );
};

const NodeGraph: React.FC<{ color: string }> = ({ color }) => (
  <svg width={14} height={14} viewBox="0 0 14 14">
    <path d="M3 11 L7 3 L11 11 Z" fill="none" stroke={color} strokeWidth={1.2} />
    <circle cx={7} cy={3} r={2} fill={color} />
    <circle cx={3} cy={11} r={2} fill={color} />
    <circle cx={11} cy={11} r={2} fill={color} />
  </svg>
);

const LayerBox: React.FC<{ frame: number; i: number }> = ({ frame, i }) => {
  const l = LAYERS[i];
  const start = 490 + S4 + 10 * i;
  const p = ease(frame, [start, start + 20]);
  const badge = lin(frame, [start + 15, start + 30], [0, 1]);
  const scanT = frame >= start + 30 ? ((frame - start - 30) % 80) / 80 : -1;
  return (
    <div
      style={{
        position: "absolute",
        left: l.x,
        top: l.y,
        width: 280,
        height: 220,
        borderRadius: 20,
        backgroundColor: C.surface,
        border: `2px solid ${alpha(l.color, 0.27)}`,
        boxShadow: `0 20px 50px rgba(0, 0, 0, 0.45), 0 0 30px ${alpha(l.color, 0.06)}`,
        boxSizing: "border-box",
        overflow: "hidden",
        opacity: p,
        transform: `translateY(${bob(frame, 2, 0.07, i)}px) scale(${0.7 + 0.3 * p})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
      }}
    >
      {scanT >= 0 ? (
        <div
          style={{
            position: "absolute",
            top: -60,
            bottom: -60,
            left: `${-30 + 160 * scanT}%`,
            width: 40,
            background: `linear-gradient(90deg, transparent, ${alpha(l.color, 0.12)}, transparent)`,
            transform: "rotate(20deg)",
          }}
        />
      ) : null}
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 18,
          backgroundColor: alpha(l.color, 0.18),
          border: `1.5px solid ${alpha(l.color, 0.4)}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <LayerGlyph i={i} color={l.color} />
      </div>
      <div style={label(22, C.textSecondary, 4)}>{l.name}</div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "6px 16px",
          borderRadius: 999,
          backgroundColor: alpha(l.color, 0.15),
          border: `1.5px solid ${alpha(l.color, 0.5)}`,
          opacity: badge,
        }}
      >
        <NodeGraph color={l.color} />
        <div style={label(14, l.color, 2)}>AI powered</div>
        <div
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: l.color,
            opacity: 0.5 + 0.5 * Math.sin(frame * 0.2 + i),
          }}
        />
      </div>
    </div>
  );
};

const OUTER = [
  [[280, 110], [460, 110]],
  [[280, 400], [460, 400]],
  [[140, 225], [140, 290]],
  [[600, 225], [600, 290]],
];
const DIAGONALS = [
  [[280, 225], [460, 290]],
  [[460, 225], [280, 290]],
];

const Layers: React.FC<{ frame: number }> = ({ frame }) => {
  const lineP = lin(frame, [510 + S4, 552 + S4], [0, 1]);
  const node = lin(frame, [530 + S4, 548 + S4], [0, 1]);
  const ai = lin(frame, [535 + S4, 550 + S4], [0, 1]);
  const swap = lin(frame, [FINAL_CAPTION_AT - 6, FINAL_CAPTION_AT + 4], [0, 1]);
  const seg = (s: number[][], key: string, op: number) => (
    <line key={key} x1={s[0][0]} y1={s[0][1]} x2={s[1][0]} y2={s[1][1]} stroke={C.accent} strokeOpacity={op} strokeWidth={2} {...drawn(lineP)} />
  );
  return (
    <AbsoluteFill style={{ opacity: windowOpacity(frame, P4), alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
      <div style={{ position: "relative", width: 740, height: 520 }}>
        {[0, 1, 2, 3].map((i) => (
          <LayerBox key={i} frame={frame} i={i} />
        ))}
        <svg width={740} height={520} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {OUTER.map((s, i) => seg(s, `o${i}`, 0.45))}
          {DIAGONALS.map((s, i) => seg(s, `d${i}`, 0.15))}
          {frame > 540 + S4
            ? OUTER.map((s, i) => {
                const t = ((frame - (540 + S4) + i * 15) % 60) / 60;
                return (
                  <circle
                    key={`dot${i}`}
                    cx={s[0][0] + (s[1][0] - s[0][0]) * t}
                    cy={s[0][1] + (s[1][1] - s[0][1]) * t}
                    r={4}
                    fill={C.accent}
                    opacity={0.7}
                  />
                );
              })
            : null}
          <circle cx={370} cy={258} r={28 + 8 * Math.sin(frame * 0.12)} fill="none" stroke={C.accent} strokeOpacity={0.2} strokeWidth={1.5} opacity={node} />
          <circle cx={370} cy={258} r={18 + 2 * Math.sin(frame * 0.15)} fill={alpha(C.accent, 0.6)} opacity={node} />
          <circle cx={370} cy={258} r={14} fill={C.accent} opacity={node} />
          <text x={370} y={263} textAnchor="middle" fontSize={14} fontWeight={900} fill={C.bg} opacity={ai}>
            AI
          </text>
        </svg>
      </div>
      <div
        style={{
          position: "relative",
          marginTop: 28,
          height: 44,
          width: 1000,
          transform: `translateY(${bob(frame, 3, 0.06)}px)`,
          opacity: lin(frame, [500 + S4, 515 + S4], [0, 1]),
        }}
      >
        {["AI in every layer", "Fast, never careless"].map((text, k) => (
          <div
            key={text}
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
              opacity: k ? swap : 1 - swap,
            }}
          >
            <svg width={34} height={34} viewBox="0 0 34 34">
              <rect x={3} y={3} width={28} height={28} rx={5} fill="none" stroke={C.textMuted} strokeWidth={2.5} />
              {k ? (
                <path d="M10 17 L15 22 L24 12" fill="none" stroke={C.textMuted} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <circle cx={17} cy={17} r={4} fill={C.textMuted} />
              )}
            </svg>
            <div style={label(34, C.textMuted, 4)}>{text}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------------ scene */

const robotExpression = (frame: number): Expression => {
  if (frame < 150) return "thinking";
  if (frame < 300) return "neutral";
  if (frame < P4[0]) return "happy";
  return "waving";
};

export const Differentiator: React.FC = () => {
  const frame = useCurrentFrame();
  const barTop = interpolate(frame, [0, 645], [8, 92], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.ease),
  });
  const p1 = windowOpacity(frame, P1);

  return (
    <SceneShell frame={frame} bgOpacity={0.03} opacity={sceneOpacity(frame, [0, 15], [615, 645])}>
      <div
        style={{
          position: "absolute",
          left: 80,
          top: `${barTop}%`,
          width: 3,
          height: 100,
          marginTop: -50,
          background: `linear-gradient(180deg, ${C.accent}, transparent)`,
        }}
      />
      {p1 > 0 ? (
        <AbsoluteFill style={{ opacity: p1 }}>
          <HeadingBlock frame={frame} />
          <GearBlock frame={frame} />
        </AbsoluteFill>
      ) : null}
      {frame >= P2[0] && frame < P2[3] ? <Blueprint frame={frame} /> : null}
      {frame >= P3[0] && frame < P3[3] ? <PartnerPhase frame={frame} /> : null}
      {frame >= P4[0] ? <Layers frame={frame} /> : null}

      <RobotGuide frame={frame} x={4} y={3} scale={0.6} expression={robotExpression(frame)} />
    </SceneShell>
  );
};
