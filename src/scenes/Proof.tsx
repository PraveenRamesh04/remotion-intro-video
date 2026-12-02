import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, alpha } from "../theme";
import { bob, ease, lin, sceneOpacity } from "../anim";
import { SceneShell } from "../components/SceneShell";
import { RobotGuide } from "../components/RobotGuide";

const USERS_K = 120;
const MONTHS_LABEL = "6+ months";
const WEEKS_LABEL = "4–8 weeks";

const CATEGORIES = [
  { name: "Media", sub: "Streaming tools", color: C.violet, keys: [0, 15, 70, 85] },
  { name: "Health", sub: "Clinic dashboards", color: C.green, keys: [85, 100, 155, 170] },
  { name: "Finance", sub: "Finance operations", color: C.blue, keys: [170, 185, 240, 255] },
] as const;

/** Opacity for an in / hold / out window [inStart, inEnd, outStart, outEnd]. */
const windowOpacity = (frame: number, k: readonly number[]): number =>
  Math.min(lin(frame, [k[0], k[1]], [0, 1]), lin(frame, [k[2], k[3]], [1, 0]));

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

const svgLabel = (size: number, color: string, extra: React.SVGProps<SVGTextElement> = {}) => ({
  fontSize: size,
  fontWeight: 800,
  fill: color,
  letterSpacing: 1.5,
  ...extra,
});

/** Gear: square teeth, ring and hub, rotated by `angle` degrees about (cx, cy). */
const Gear: React.FC<{
  cx: number;
  cy: number;
  r: number;
  hub: number;
  teeth: number;
  tooth: number;
  angle: number;
  color: string;
}> = ({ cx, cy, r, hub, teeth, tooth, angle, color }) => (
  <g transform={`rotate(${angle} ${cx} ${cy})`}>
    {Array.from({ length: teeth }, (_, i) => (
      <rect
        key={i}
        x={cx - tooth / 2}
        y={cy - r - tooth + 1}
        width={tooth}
        height={tooth}
        fill={color}
        transform={`rotate(${(360 / teeth) * i} ${cx} ${cy})`}
      />
    ))}
    <circle cx={cx} cy={cy} r={r} fill={C.surface} stroke={color} strokeWidth={3} />
    <circle cx={cx} cy={cy} r={hub} fill={color} />
  </g>
);

const TitleBar: React.FC<{ x: number; y: number; w: number; label?: string }> = ({ x, y, w, label }) => (
  <g>
    <path
      d={`M${x} ${y + 28} V${y + 12} Q${x} ${y} ${x + 12} ${y} H${x + w - 12} Q${x + w} ${y} ${x + w} ${y + 12} V${y + 28} Z`}
      fill={C.surfaceLight}
    />
    {[C.accent, C.amber, C.green].map((c, i) => (
      <circle key={i} cx={x + 16 + i * 12} cy={y + 14} r={3} fill={c} fillOpacity={0.6} />
    ))}
    {label ? (
      <text x={x + w / 2} y={y + 18} textAnchor="middle" {...svgLabel(10, C.textMuted, { letterSpacing: 2 })}>
        {label}
      </text>
    ) : null}
  </g>
);

const MediaMock: React.FC<{ frame: number }> = ({ frame }) => {
  const head = 20 + ((frame * 2) % 560);
  return (
    <svg width={720} height={400} viewBox="0 0 600 340">
      <g opacity={lin(frame, [5, 20], [0, 1])}>
        <rect x={10} y={10} width={580} height={320} rx={12} fill={C.surface} stroke={alpha(C.violet, 0.4)} strokeWidth={1.5} />
        <TitleBar x={10} y={10} w={580} label="VIDEO EDITOR" />
        <rect x={20} y={45} width={360} height={180} rx={8} fill={C.bg} stroke={C.border} />
        <polygon points="180,120 220,140 180,160" fill={C.violet} opacity={0.5 + 0.3 * Math.sin(frame * 0.1)} />
        {[0, 1, 2].map((c) => (
          <g key={c} opacity={lin(frame, [15 + 10 * c, 30 + 10 * c], [0, 1])}>
            <rect x={395} y={50 + 58 * c} width={185} height={48} rx={6} fill={C.surfaceLight} stroke={alpha(C.violet, 0.2)} />
            <rect x={401} y={56 + 58 * c} width={36} height={36} rx={4} fill={alpha(C.violet, 0.2)} />
            <polygon points={`414,${67 + 58 * c} 426,${74 + 58 * c} 414,${81 + 58 * c}`} fill={C.violet} />
            <text x={446} y={70 + 58 * c} {...svgLabel(10, C.textPrimary)}>{`B-ROLL 0${c + 1}`}</text>
            <text x={446} y={85 + 58 * c} {...svgLabel(8, C.textMuted, { fontWeight: 700, letterSpacing: 1 })}>
              {["00:12 · 4K", "00:08 · 4K", "00:21 · 1080P"][c]}
            </text>
          </g>
        ))}
        {[0, 1, 2].map((t) => {
          const g = ease(frame, [25 + 8 * t, 55 + 8 * t]);
          const y = 240 + 28 * t;
          return (
            <g key={t}>
              <rect x={20} y={y} width={560 * g} height={20} rx={4} fill={alpha(C.violet, 0.08)} />
              {[0, 0.25, 0.55, 0.8].map((f, s) => (
                <rect
                  key={s}
                  x={20 + f * 540 * g}
                  y={y + 2}
                  width={[120, 140, 100, 80][s] * g}
                  height={16}
                  rx={3}
                  fill={alpha(C.violet, 0.3 + 0.1 * ((s + t) % 3))}
                />
              ))}
            </g>
          );
        })}
        <g opacity={lin(frame, [30, 45], [0, 1])}>
          <line x1={head} y1={235} x2={head} y2={310} stroke={C.violet} strokeWidth={2} />
          <circle cx={head} cy={235} r={4} fill={C.violet} />
        </g>
      </g>
    </svg>
  );
};

const ECG = [
  [120, 85], [150, 85], [158, 77], [165, 85], [174, 85], [180, 62], [187, 100], [193, 85],
  [208, 85], [215, 76], [222, 85], [250, 85],
];

const HealthMock: React.FC<{ frame: number }> = ({ frame }) => {
  const draw = lin(frame, [88, 140], [0, 1]);
  const pulse = frame > 140 ? along(ECG, ((frame - 140) % 45) / 45) : null;
  const targets = [88, 64, 46];
  return (
    <svg width={660} height={420} viewBox="0 0 550 360">
      <rect x={10} y={10} width={530} height={340} rx={14} fill={C.surface} stroke={alpha(C.green, 0.27)} strokeWidth={2} />
      <path d="M11 24 Q11 11 24 11 H110 V349 H24 Q11 349 11 336 Z" fill={C.surfaceLight} />
      {[0, 1, 2, 3, 4].map((n) => (
        <rect key={n} x={27} y={40 + 22 * n} width={66} height={8} rx={4} fill={n === 1 ? alpha(C.green, 0.6) : C.border} />
      ))}
      <polyline
        points={ECG.map((p) => p.join(",")).join(" ")}
        fill="none"
        stroke={C.green}
        strokeWidth={2}
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - draw}
      />
      {pulse ? (
        <circle cx={pulse[0]} cy={pulse[1]} r={3.5} fill={C.green} style={{ filter: `drop-shadow(0 0 4px ${C.green})` }} />
      ) : null}
      <g opacity={lin(frame, [100, 115], [0, 1])}>
        <text x={275} y={80} {...svgLabel(22, C.green, { fontWeight: 900, letterSpacing: 0 })}>72</text>
        <text x={305} y={80} {...svgLabel(9, C.textMuted)}>BPM</text>
        <rect x={360} y={62} width={150} height={6} rx={3} fill={C.border} />
        <rect x={360} y={76} width={100} height={6} rx={3} fill={C.border} />
      </g>
      {["VITALS", "LABS", "SCANS"].map((label, c) => {
        const x = 120 + 140 * c;
        const cx = x + 26;
        const cy = 146;
        return (
          <g key={label} opacity={lin(frame, [90 + 12 * c, 108 + 12 * c], [0, 1])}>
            <rect x={x} y={120} width={125} height={100} rx={8} fill={alpha(C.surfaceLight, 0.6)} stroke={alpha(C.green, 0.15)} />
            <circle cx={cx} cy={cy} r={14} fill={alpha(C.green, 0.12)} stroke={C.green} strokeWidth={2} />
            {c === 0 ? (
              <path
                d={`M${cx - 6} ${cy} L${cx - 2} ${cy + 5} L${cx + 6} ${cy - 5}`}
                fill="none"
                stroke={C.green}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
            {c === 1 ? (
              <path d={`M${cx} ${cy - 6} V${cy + 6} M${cx - 6} ${cy} H${cx + 6}`} stroke={C.green} strokeWidth={2.5} strokeLinecap="round" />
            ) : null}
            {c === 2 ? <circle cx={cx} cy={cy} r={4} fill={C.green} /> : null}
            <rect x={x + 14} y={172} width={80} height={6} rx={3} fill={C.border} />
            <rect x={x + 14} y={184} width={55} height={6} rx={3} fill={C.border} />
            <text x={x + 14} y={208} {...svgLabel(10, C.textMuted)}>{label}</text>
          </g>
        );
      })}
      {targets.map((target, i) => {
        const p = ease(frame, [100 + 10 * i, 120 + 10 * i]);
        const y = 245 + 28 * i;
        return (
          <g key={i}>
            <rect x={120} y={y} width={400} height={14} rx={7} fill={C.surfaceLight} />
            <rect x={120} y={y} width={400 * (target / 100) * p} height={14} rx={7} fill={alpha(C.green, 0.7 - 0.15 * i)} />
            <text x={516} y={y + 11} textAnchor="end" {...svgLabel(10, C.textMuted)}>{`${Math.floor(target * p)}%`}</text>
          </g>
        );
      })}
    </svg>
  );
};

const KPIS = [
  { value: "£312K", label: "REVENUE" },
  { value: "4,270", label: "PAYMENTS" },
  { value: "99.2%", label: "MATCH RATE" },
];
const CANDLES = Array.from({ length: 16 }, (_, i) => 250 - i * 5 + 18 * Math.sin(i * 1.1) + 6 * Math.cos(i * 2.3));

const FinanceMock: React.FC<{ frame: number }> = ({ frame }) => {
  const spin = Math.max(0, frame - 170);
  return (
    <svg width={700} height={400} viewBox="0 0 580 340">
      <rect x={10} y={10} width={560} height={320} rx={14} fill={C.surface} stroke={alpha(C.blue, 0.27)} strokeWidth={2} />
      {KPIS.map((k, c) => (
        <g key={k.label} opacity={lin(frame, [175 + 8 * c, 190 + 8 * c], [0, 1])}>
          <rect x={25 + 182 * c} y={25} width={168} height={65} rx={8} fill={C.surfaceLight} stroke={alpha(C.blue, 0.15)} />
          <text x={40 + 182 * c} y={56} {...svgLabel(22, C.blue, { fontWeight: 900, letterSpacing: 0 })}>{k.value}</text>
          <text x={40 + 182 * c} y={76} {...svgLabel(9, C.textMuted)}>{k.label}</text>
        </g>
      ))}
      <rect x={25} y={105} width={340} height={200} rx={8} fill={alpha(C.blue, 0.03)} stroke={alpha(C.blue, 0.12)} />
      {[145, 185, 225, 265].map((y) => (
        <line key={y} x1={35} y1={y} x2={355} y2={y} stroke={C.border} strokeWidth={0.8} />
      ))}
      {CANDLES.map((mid, i) => {
        const up = i === 0 || mid < CANDLES[i - 1];
        const color = up ? C.green : C.accent;
        const x = 40 + 20 * i;
        return (
          <g key={i} opacity={lin(frame, [180 + 2 * i, 192 + 2 * i], [0, 1])}>
            <line x1={x} y1={mid - 22} x2={x} y2={mid + 22} stroke={color} strokeWidth={1.2} />
            <rect x={x - 5} y={mid - 11} width={10} height={22} rx={1} fill={color} />
          </g>
        );
      })}
      <rect x={385} y={105} width={170} height={200} rx={8} fill={alpha(C.blue, 0.03)} stroke={alpha(C.blue, 0.12)} />
      <text x={470} y={127} textAnchor="middle" {...svgLabel(10, C.blue, { letterSpacing: 2 })}>AUTOMATION</text>
      <Gear cx={440} cy={170} r={18} hub={6} teeth={6} tooth={6} angle={spin * 1.2} color={alpha(C.blue, 0.8)} />
      <Gear cx={500} cy={190} r={12} hub={4} teeth={6} tooth={5} angle={-spin * 1.8 + 15} color={alpha(C.blue, 0.6)} />
      {["INV-2031", "INV-2032", "INV-2033"].map((id, r) => (
        <g key={id} opacity={lin(frame, [190 + 10 * r, 205 + 10 * r], [0, 1])}>
          <rect x={395} y={215 + 28 * r} width={150} height={20} rx={4} fill={alpha(C.blue, 0.08)} />
          <text x={405} y={229 + 28 * r} {...svgLabel(9, C.textSecondary)}>{id}</text>
          <path
            d={`M521 ${225 + 28 * r} l4 4 l8 -8`}
            fill="none"
            stroke={C.green}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
    </svg>
  );
};

const MOCKS = [MediaMock, HealthMock, FinanceMock];

const Showcases: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {CATEGORIES.map((cat, i) => {
      const o = windowOpacity(frame, cat.keys);
      if (o <= 0) return null;
      const Mock = MOCKS[i];
      return (
        <AbsoluteFill
          key={cat.name}
          style={{ alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 60, opacity: o, paddingTop: 40 }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12, width: 380 }}>
            <div style={{ width: 48, height: 4, borderRadius: 2, backgroundColor: cat.color, marginBottom: 8 }} />
            <div style={{ fontSize: 52, fontWeight: 900, letterSpacing: 3, color: cat.color, textTransform: "uppercase" }}>
              {cat.name}
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.textSecondary, letterSpacing: 1 }}>{cat.sub}</div>
          </div>
          <div style={{ transform: `translateY(${bob(frame, 3, 0.05)}px)` }}>
            <Mock frame={frame} />
          </div>
        </AbsoluteFill>
      );
    })}
  </>
);

const Person: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 44 44">
    <circle cx={22} cy={17} r={7} fill={C.bg} fillOpacity={0.75} />
    <path d="M9 38 Q22 22 35 38 Z" fill={C.bg} fillOpacity={0.75} />
  </svg>
);

const DeviceStack: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ position: "relative", width: 280, height: 230 }}>
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 20,
        width: 240,
        height: 160,
        borderRadius: 12,
        backgroundColor: C.surface,
        border: `2px solid ${C.border}`,
        transform: "rotate(-4deg)",
        opacity: lin(frame, [260, 278], [0, 1]),
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ height: 16, backgroundColor: C.surfaceLight, display: "flex", alignItems: "center", gap: 4, paddingLeft: 8 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: C.textMuted }} />
        ))}
        <div
          style={{
            marginLeft: "auto",
            marginRight: 8,
            width: 7,
            height: 7,
            borderRadius: 4,
            backgroundColor: C.green,
            opacity: 0.5 + 0.5 * Math.abs(Math.sin(frame * 0.12)),
          }}
        />
      </div>
      <div style={{ flex: 1, display: "flex" }}>
        <div style={{ width: 44, backgroundColor: alpha(C.surfaceLight, 0.5) }} />
        <div style={{ flex: 1, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          {[70, 50, 85, 40, 60].map((w, j) => (
            <div key={j} style={{ width: `${w}%`, height: 6, borderRadius: 3, backgroundColor: C.border }} />
          ))}
        </div>
      </div>
    </div>
    <div
      style={{
        position: "absolute",
        right: 0,
        top: 40,
        width: 110,
        height: 190,
        borderRadius: 18,
        backgroundColor: C.surface,
        border: `2px solid ${alpha(C.accent, 0.33)}`,
        transform: "rotate(3deg)",
        opacity: lin(frame, [265, 285], [0, 1]),
        boxShadow: "0 16px 40px rgba(0, 0, 0, 0.5)",
        padding: "14px 10px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ height: 14, borderRadius: 4, backgroundColor: C.accent, opacity: 0.7, marginBottom: 10 }} />
      {[80, 60, 70, 45].map((w, j) => (
        <div key={j} style={{ width: `${w}%`, height: 5, borderRadius: 3, backgroundColor: C.border, marginBottom: 7 }} />
      ))}
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 9,
          marginTop: 6,
          background: `linear-gradient(135deg, ${C.accent}, ${C.accentSoft})`,
          opacity: 0.8,
        }}
      />
    </div>
  </div>
);

const RealUsers: React.FC<{ frame: number }> = ({ frame }) => {
  const o = windowOpacity(frame, [255, 275, 325, 345]);
  if (o <= 0) return null;
  const count = Math.floor(lin(frame, [268, 310], [0, USERS_K]));
  const colors = [C.accent, C.green, C.blue, C.violet];
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 40, opacity: o }}>
      <div style={{ fontSize: 36, fontWeight: 900, color: C.accent, letterSpacing: 5, textTransform: "uppercase" }}>
        Real products, real users
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 50, transform: `translateY(${bob(frame, 3, 0.06)}px)` }}>
        <DeviceStack frame={frame} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", paddingLeft: 10 }}>
            {Array.from({ length: 6 }, (_, i) => {
              const p = ease(frame, [262 + 3 * i, 274 + 3 * i]);
              return (
                <div
                  key={i}
                  style={{
                    width: 44,
                    height: 44,
                    marginLeft: -10,
                    borderRadius: "50%",
                    border: `3px solid ${C.bg}`,
                    backgroundColor: colors[i % 4],
                    opacity: 0.85 * p,
                    transform: `scale(${0.3 + 0.7 * p})`,
                    overflow: "hidden",
                  }}
                >
                  <Person size={38} />
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: 60, fontWeight: 900, color: C.accent, letterSpacing: -2, lineHeight: 1 }}>{count}K+</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.textMuted, letterSpacing: 3, textTransform: "uppercase" }}>
            Active Users
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const drawStroke = (frame: number, range: [number, number]) => ({
  pathLength: 1,
  strokeDasharray: 1,
  strokeDashoffset: 1 - lin(frame, range, [0, 1]),
});

const CalendarStack: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ position: "relative", width: 130, height: 130 }}>
    {[0.4, 0.7, 1].map((op, k) => (
      <div
        key={k}
        style={{
          position: "absolute",
          left: 16 - 8 * k,
          top: 16 - 8 * k,
          width: 110,
          height: 110,
          borderRadius: 12,
          backgroundColor: C.surface,
          border: `2px solid ${C.border}`,
          boxSizing: "border-box",
          opacity: op,
          overflow: "hidden",
        }}
      >
        {k === 2 ? (
          <>
            <div style={{ height: 22, backgroundColor: C.surfaceLight }} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, padding: 12 }}>
              {Array.from({ length: 9 }, (_, b) => (
                <div key={b} style={{ height: 14, borderRadius: 3, backgroundColor: C.border }} />
              ))}
            </div>
          </>
        ) : null}
      </div>
    ))}
    <svg width={130} height={130} style={{ position: "absolute", left: 0, top: 0 }}>
      <line x1={8} y1={8} x2={122} y2={122} stroke={C.accent} strokeWidth={3} strokeLinecap="round" {...drawStroke(frame, [360, 380])} />
      <line x1={122} y1={8} x2={8} y2={122} stroke={C.accent} strokeWidth={3} strokeLinecap="round" {...drawStroke(frame, [365, 385])} />
    </svg>
  </div>
);

const Rocket: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={40} height={50} viewBox="0 0 40 50">
    <ellipse cx={20} cy={42 + Math.sin(frame * 0.9)} rx={5} ry={7 + 2 * Math.sin(frame * 0.7)} fill={C.amber} opacity={0.85} />
    <ellipse cx={20} cy={40} rx={3} ry={4 + Math.sin(frame * 1.1)} fill={C.accent} />
    <path d="M20 2 C28 10 29 22 27 34 H13 C11 22 12 10 20 2 Z" fill={C.accent} />
    <path d="M13 26 L6 36 L13 34 Z M27 26 L34 36 L27 34 Z" fill={C.accentSoft} />
    <circle cx={20} cy={18} r={4} fill={C.bg} stroke={C.accentSoft} strokeWidth={1.5} />
  </svg>
);

const SprintCalendar: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ position: "relative", width: 130, height: 130 }}>
    <svg width={130} height={130} viewBox="0 0 130 130">
      <rect x={1.25} y={1.25} width={127.5} height={127.5} rx={14} fill={C.surface} stroke={C.green} strokeWidth={2.5} />
      <path d="M1.25 27 V15 Q1.25 1.25 15 1.25 H115 Q128.75 1.25 128.75 15 V27 Z" fill={C.green} />
      {Array.from({ length: 10 }, (_, d) => {
        const x = 16 + (d % 5) * 21;
        const y = 38 + Math.floor(d / 5) * 26;
        return (
          <g key={d}>
            <rect x={x} y={y} width={16} height={18} rx={3} fill={C.border} />
            <rect
              x={x}
              y={y}
              width={16}
              height={18}
              rx={3}
              fill={C.green}
              opacity={0.6 * lin(frame, [380 + 2 * d, 388 + 2 * d], [0, 1])}
            />
          </g>
        );
      })}
      <path
        d="M50 102 L60 112 L80 92"
        fill="none"
        stroke={C.green}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={lin(frame, [395, 405], [0, 0.8])}
      />
    </svg>
    {/* Rocket is drawn nose-up; tilting it 30° clockwise points it up and away. */}
    <div style={{ position: "absolute", top: -20, right: -15, transform: "rotate(30deg)", opacity: lin(frame, [385, 395], [0, 1]) }}>
      <Rocket frame={frame} />
    </div>
  </div>
);

const Chevron: React.FC<{ opacity: number; shade: number }> = ({ opacity, shade }) => (
  <svg width={24} height={50} viewBox="0 0 24 50" style={{ opacity }}>
    <path d="M4 4 L20 25 L4 46" fill="none" stroke={alpha(C.accent, shade)} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const compareLabel = (color: string): React.CSSProperties => ({
  fontSize: 24,
  fontWeight: 800,
  color,
  letterSpacing: 3,
  textTransform: "uppercase",
  marginTop: 24,
  whiteSpace: "nowrap",
});

const MonthsVsWeeks: React.FC<{ frame: number }> = ({ frame }) => {
  const o = windowOpacity(frame, [335, 355, 405, 435]);
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 60, opacity: o }}>
      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 260, opacity: lin(frame, [340, 355], [0, 1]) }}>
          <CalendarStack frame={frame} />
          <div style={{ ...compareLabel(C.textMuted), textDecoration: `line-through ${C.accent}` }}>{MONTHS_LABEL}</div>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 50 }}>
          {[0.3, 0.5, 0.7].map((shade, a) => (
            <Chevron key={a} shade={shade} opacity={ease(frame, [370 + 6 * a, 383 + 6 * a])} />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 260, opacity: lin(frame, [375, 390], [0, 1]) }}>
          <SprintCalendar frame={frame} />
          <div style={compareLabel(C.green)}>{WEEKS_LABEL}</div>
        </div>
      </div>
      <div
        style={{
          fontSize: 40,
          fontWeight: 900,
          color: C.textSecondary,
          letterSpacing: 5,
          textTransform: "uppercase",
          transform: `translateY(${bob(frame, 3, 0.06)}px)`,
        }}
      >
        Weeks, not months
      </div>
    </AbsoluteFill>
  );
};

export const Proof: React.FC = () => {
  const frame = useCurrentFrame();
  const pill = lin(frame, [0, 12], [0, 1]);

  return (
    <SceneShell frame={frame} bgOpacity={0.04} opacity={sceneOpacity(frame, [0, 15], [405, 435])}>
      <Showcases frame={frame} />
      <RealUsers frame={frame} />
      <MonthsVsWeeks frame={frame} />

      {frame < 265 ? (
        <div
          style={{
            position: "absolute",
            top: 40,
            left: "50%",
            transform: `translateX(-50%) scale(${0.8 + 0.2 * pill})`,
            opacity: Math.min(pill, lin(frame, [245, 260], [1, 0])),
            padding: "14px 40px",
            borderRadius: 20,
            backgroundColor: alpha(C.accent, 0.08),
            border: `2px solid ${alpha(C.accent, 0.27)}`,
            boxShadow: `0 0 24px ${alpha(C.accent, 0.13)}`,
            fontSize: 22,
            fontWeight: 900,
            color: C.accent,
            letterSpacing: 5,
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          What we shipped
        </div>
      ) : null}

      <RobotGuide frame={frame} x={90} y={3} scale={0.6} expression="happy" />
    </SceneShell>
  );
};
