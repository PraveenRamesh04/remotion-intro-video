import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, alpha } from "../theme";
import { bob, ease, lin, sceneOpacity } from "../anim";
import { SceneShell } from "../components/SceneShell";
import { RobotGuide } from "../components/RobotGuide";
import { BrandMark } from "../components/BrandMark";

const BRAND = "Quillstone";
const DESCRIPTOR = "Product studio · Web & Mobile";
const YEARS = 7;
const PRODUCTS = 40;
const REGIONS = [
  { label: "UK", start: 0, delay: 281 },
  { label: "NZ", start: 120, delay: 281 },
  { label: "Nordics", start: 240, delay: 300 },
];
const CX = 960;
const CY = 540;
const ORBIT = 350;

const counterLabel: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 800,
  color: C.textMuted,
  letterSpacing: 2,
  textTransform: "uppercase",
};

const caption = (color: string): React.CSSProperties => ({
  fontSize: 18,
  fontWeight: 800,
  color,
  letterSpacing: 3,
  textTransform: "uppercase",
  marginTop: 10,
});

const Bar: React.FC<{ width: string; height?: number; mb?: number; color?: string }> = ({
  width,
  height = 6,
  mb = 0,
  color = C.border,
}) => <div style={{ width, height, borderRadius: height / 2, backgroundColor: color, marginBottom: mb }} />;

const PhoneMock: React.FC<{ years: number; counterOpacity: number }> = ({ years, counterOpacity }) => (
  <div
    style={{
      width: 220,
      height: 380,
      borderRadius: 28,
      border: `3px solid ${alpha(C.accent, 0.4)}`,
      backgroundColor: C.surface,
      boxShadow: "0 24px 60px rgba(0, 0, 0, 0.5)",
      padding: "22px 16px",
      boxSizing: "border-box",
      position: "relative",
      overflow: "hidden",
    }}
  >
    <div style={{ height: 22, borderRadius: 6, backgroundColor: C.accent, opacity: 0.7, marginBottom: 12 }} />
    {[60, 80, 50, 70, 40].map((w, j) => (
      <Bar key={j} width={`${w}%`} mb={7 + j} />
    ))}
    <div
      style={{
        width: 50,
        height: 50,
        borderRadius: 12,
        marginTop: 6,
        background: `linear-gradient(135deg, ${C.accent}, ${C.accentSoft})`,
        opacity: 0.8,
      }}
    />
    <div
      style={{
        position: "absolute",
        bottom: 50,
        left: 0,
        right: 0,
        textAlign: "center",
        opacity: counterOpacity,
      }}
    >
      <div style={{ fontSize: 64, fontWeight: 900, color: C.accent, lineHeight: 1 }}>{years}+</div>
      <div style={{ ...counterLabel, marginTop: 6 }}>Years</div>
    </div>
  </div>
);

const DesktopMock: React.FC<{ products: number; counterOpacity: number }> = ({
  products,
  counterOpacity,
}) => (
  <div
    style={{
      width: 380,
      height: 260,
      borderRadius: 14,
      border: `3px solid ${alpha(C.blue, 0.4)}`,
      backgroundColor: C.surface,
      boxShadow: "0 24px 60px rgba(0, 0, 0, 0.5)",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
    }}
  >
    <div
      style={{
        height: 18,
        backgroundColor: C.surfaceLight,
        display: "flex",
        alignItems: "center",
        gap: 5,
        paddingLeft: 8,
      }}
    >
      {[C.accent, C.textMuted, C.textMuted].map((c, i) => (
        <div key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c, opacity: i ? 0.5 : 1 }} />
      ))}
    </div>
    <div style={{ flex: 1, display: "flex" }}>
      <div style={{ width: 55, backgroundColor: alpha(C.surfaceLight, 0.4) }} />
      <div style={{ flex: 1, padding: 16, position: "relative" }}>
        {[70, 50, 80, 40].map((w, j) => (
          <Bar key={j} width={`${w}%`} mb={9} />
        ))}
        <div
          style={{
            position: "absolute",
            bottom: 22,
            left: 0,
            right: 0,
            textAlign: "center",
            opacity: counterOpacity,
          }}
        >
          <div style={{ fontSize: 56, fontWeight: 900, color: C.blue, lineHeight: 1 }}>{products}+</div>
          <div style={{ ...counterLabel, marginTop: 6 }}>Products shipped</div>
        </div>
      </div>
    </div>
  </div>
);

const DesktopStand: React.FC = () => (
  <svg width={70} height={22} viewBox="0 0 70 22">
    <path d="M30 0 V12 H8 V20 H62 V12 H40 V0" fill="none" stroke={C.border} strokeWidth={3} strokeLinejoin="round" />
  </svg>
);

const Globe: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 50 50">
    <g fill="none" stroke={color} strokeWidth={2}>
      <circle cx={25} cy={25} r={22} strokeOpacity={0.5} />
      <ellipse cx={25} cy={25} rx={10} ry={22} strokeOpacity={0.4} />
      <line x1={3} y1={25} x2={47} y2={25} strokeOpacity={0.3} />
    </g>
    <circle cx={25} cy={25} r={4} fill={color} fillOpacity={0.5} />
  </svg>
);

/** Point on a quadratic curve from the map centre to (x, y), bowed 40 px sideways. */
const curve = (x: number, y: number) => {
  const mx = (CX + x) / 2;
  const my = (CY + y) / 2;
  const len = Math.hypot(x - CX, y - CY) || 1;
  const qx = mx - ((y - CY) / len) * 40;
  const qy = my + ((x - CX) / len) * 40;
  const at = (t: number) => ({
    x: (1 - t) ** 2 * CX + 2 * (1 - t) * t * qx + t * t * x,
    y: (1 - t) ** 2 * CY + 2 * (1 - t) * t * qy + t * t * y,
  });
  return { d: `M${CX} ${CY} Q${qx} ${qy} ${x} ${y}`, at };
};

const RegionMap: React.FC<{ frame: number }> = ({ frame }) => {
  const markers = REGIONS.map((r) => {
    const deg = r.start + Math.max(0, frame - r.delay) * 0.35;
    const rad = (deg * Math.PI) / 180;
    return {
      ...r,
      x: CX + Math.cos(rad) * ORBIT,
      y: CY + Math.sin(rad) * ORBIT,
      p: ease(frame, [r.delay, r.delay + 20]),
    };
  });
  const halo = 80 + Math.sin(frame * 0.1) * 6;

  return (
    <AbsoluteFill style={{ opacity: lin(frame, [270, 290], [0, 1]) }}>
      <div
        style={{
          position: "absolute",
          left: CX - 350,
          top: CY - 350,
          width: 700,
          height: 700,
          borderRadius: "50%",
          border: `2px dashed ${C.textMuted}`,
          boxSizing: "border-box",
          opacity: lin(frame, [275, 295], [0, 0.35]),
        }}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {markers.map((m) => {
          if (m.p < 0.5) return null;
          const c = curve(m.x, m.y);
          const t = (frame % 60) / 60;
          const dot = c.at(t);
          return (
            <g key={m.label}>
              <path d={c.d} fill="none" stroke={alpha(C.accent, 0.3)} strokeWidth={2} strokeDasharray="4 4" />
              <circle cx={dot.x} cy={dot.y} r={4} fill={C.accent} opacity={lin(t, [0, 0.5, 1], [0, 0.8, 0])} />
            </g>
          );
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          left: CX - 25,
          top: CY - 25,
          transform: `scale(${ease(frame, [285, 305])})`,
        }}
      >
        <Globe size={50} color={C.accent} />
      </div>
      {markers.map((m) => (
        <div
          key={m.label}
          style={{
            position: "absolute",
            left: m.x,
            top: m.y,
            transform: `translate(-50%, -30px) scale(${0.3 + 0.7 * m.p})`,
            transformOrigin: "50% 30px",
            opacity: m.p,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 30 - halo / 2,
              left: "50%",
              width: halo,
              height: halo,
              marginLeft: -halo / 2,
              borderRadius: "50%",
              border: `2px solid ${alpha(C.accent, 0.27)}`,
              boxSizing: "border-box",
              opacity: 0.4,
            }}
          />
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: "50%",
              // Solid bg under the gradient hides the connection line ends.
              background: `radial-gradient(circle, ${alpha(C.accent, 0.33)}, ${alpha(C.accent, 0.13)}), ${C.bg}`,
              border: `2px solid ${alpha(C.accent, 0.53)}`,
              boxShadow: `0 0 24px ${alpha(C.accent, 0.2)}`,
              boxSizing: "border-box",
            }}
          />
          <div
            style={{
              marginTop: 18,
              fontSize: 18,
              fontWeight: 900,
              color: C.textPrimary,
              letterSpacing: 1.5,
              whiteSpace: "nowrap",
            }}
          >
            {m.label}
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

export const Authority: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logo = spring({ frame, fps, config: { damping: 100, mass: 0.5 } });
  const descriptor = spring({ frame: frame - 43, fps, config: { damping: 120 } });
  const brandShift = ease(frame, [95, 125], [0, -320]);
  const brandLift = ease(frame, [130, 180], [0, -80]);
  const headline = ease(frame, [1, 40], [0, 100]);
  const sheen = lin(frame, [5, 35], [-100, 200]);
  const phone = spring({ frame: frame - 108, fps, config: { damping: 60, mass: 0.4 } });
  const desktop = spring({ frame: frame - 118, fps, config: { damping: 60, mass: 0.4 } });
  const years = Math.floor(lin(frame, [164, 200], [0, YEARS]));
  const products = Math.floor(lin(frame, [219, 260], [0, PRODUCTS]));
  // Brand and devices step aside so the region map (270+) reads on its own.
  const handOff = lin(frame, [258, 278], [1, 0]);

  return (
    <SceneShell frame={frame} bgOpacity={0.04} opacity={sceneOpacity(frame, [0, 15], [360, 390])}>
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          transform: `translateX(${brandShift}px) translateY(${brandLift}px)`,
          opacity: handOff,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: 600,
            height: 600,
            marginLeft: -300,
            marginTop: -300,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${alpha(C.accent, 0.07)} 0%, transparent 70%)`,
            filter: "blur(60px)",
            opacity: logo,
          }}
        />
        <div
          style={{
            position: "relative",
            width: 180,
            height: 180,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${0.7 + 0.3 * logo})`,
            opacity: logo,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: `1px solid ${alpha(C.accent, 0.13)}`,
              opacity: 0.5 + 0.3 * Math.sin(frame * 0.08),
            }}
          />
          <div
            style={{
              position: "relative",
              width: 130,
              height: 130,
              borderRadius: 8,
              overflow: "hidden",
              backgroundColor: C.surface,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <BrandMark size={104} knockout={C.surface} />
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: `${sheen}%`,
                width: "40%",
                background: `linear-gradient(105deg, transparent, ${alpha(C.white, 0.15)}, transparent)`,
                transform: "skewX(-20deg)",
              }}
            />
          </div>
        </div>
        <h1
          style={{
            margin: "24px 0 0",
            fontSize: 80,
            fontWeight: 900,
            color: C.textPrimary,
            letterSpacing: -2,
            lineHeight: 1.1,
            clipPath: `inset(0 ${100 - headline}% 0 0)`,
            transform: `translateY(${bob(frame, 1, 0.07)}px)`,
            whiteSpace: "nowrap",
          }}
        >
          We're <span style={{ color: C.accent }}>{BRAND}</span>.
        </h1>
        <div
          style={{
            marginTop: 16,
            fontSize: 30,
            fontWeight: 700,
            color: C.textSecondary,
            letterSpacing: 1,
            opacity: descriptor,
          }}
        >
          {DESCRIPTOR}
        </div>
      </AbsoluteFill>

      <div
        style={{
          position: "absolute",
          top: "12%",
          right: "10%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 28,
          opacity: handOff,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: phone,
            transform: `translateY(${bob(frame, 3, 0.06)}px) scale(${0.5 + 0.5 * phone})`,
          }}
        >
          <PhoneMock years={years} counterOpacity={lin(frame, [164, 175], [0, 1])} />
          <div style={caption(C.accent)}>Mobile</div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: desktop,
            transform: `translateY(${bob(frame, 3, 0.06, Math.PI)}px) scale(${0.5 + 0.5 * desktop})`,
          }}
        >
          <DesktopMock products={products} counterOpacity={lin(frame, [219, 230], [0, 1])} />
          <DesktopStand />
          <div style={caption(C.blue)}>Web</div>
        </div>
      </div>

      <RegionMap frame={frame} />

      <RobotGuide frame={frame} x={4} y={3} scale={0.65} expression="happy" />
    </SceneShell>
  );
};
