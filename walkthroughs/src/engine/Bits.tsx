import React from "react";

/**
 * Emoji drawn in code. Figma's PNG export drops emoji characters, so they are
 * placed back at the exact box the design uses (Apple Color Emoji, as in the
 * Figma render).
 */
export const Emoji: React.FC<{ ch: string; x: number; y: number; size: number; font: number }> = ({ ch, x, y, size, font }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: size,
      height: size,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: font,
      lineHeight: 1,
      fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif',
    }}
  >
    {ch}
  </div>
);

/** Text drawn in code, positioned by its line box like a Figma text layer. */
export const Text: React.FC<{
  x: number;
  y: number;
  w?: number;
  size: number;
  weight: 400 | 500 | 600 | 700;
  lineHeight: number;
  color: string;
  letterSpacing?: number;
  align?: "left" | "center" | "right";
  family: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ x, y, w, size, weight, lineHeight, color, letterSpacing = 0, align = "left", family, style, children }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      fontFamily: family,
      fontSize: size,
      fontWeight: weight,
      lineHeight: `${lineHeight}px`,
      letterSpacing,
      color,
      textAlign: align,
      whiteSpace: "nowrap",
      fontKerning: "normal",
      ...style,
    }}
  >
    {children}
  </div>
);

/**
 * A white arc that hides part of a ring and shrinks clockwise, so the ring
 * underneath appears to draw itself. Angles in degrees, SVG convention
 * (0 = 3 o'clock, clockwise positive).
 */
export const ArcCover: React.FC<{
  cx: number;
  cy: number;
  r: number;
  width: number;
  start: number;
  end: number;
  p: number;
  color?: string;
}> = ({ cx, cy, r, width, start, end, p, color = "#ffffff" }) => {
  if (p >= 1) return null;
  const a0 = start + (end - start) * p;
  const pt = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = pt(a0);
  const [x1, y1] = pt(end);
  const large = end - a0 > 180 ? 1 : 0;
  const pad = r + width;
  return (
    <svg
      style={{ position: "absolute", left: cx - pad, top: cy - pad, overflow: "visible" }}
      width={pad * 2}
      height={pad * 2}
      viewBox={`${cx - pad} ${cy - pad} ${pad * 2} ${pad * 2}`}
    >
      <path d={`M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`} stroke={color} strokeWidth={width} fill="none" strokeLinecap="butt" />
    </svg>
  );
};

/**
 * Donut chart drawn segment by segment, clockwise, as `p` goes 0 -> 1.
 * Starts at 12 o'clock unless `startDeg` is given (SVG convention: 0 = 3
 * o'clock, clockwise positive; the default -90 is 12 o'clock).
 */
export const Donut: React.FC<{
  cx: number;
  cy: number;
  r: number;
  width: number;
  parts: { value: number; color: string }[];
  p: number;
  gap?: number;
  startDeg?: number;
}> = ({ cx, cy, r, width, parts, p, gap = 1, startDeg = -90 }) => {
  const total = parts.reduce((s, x) => s + x.value, 0);
  const circ = 2 * Math.PI * r;
  const drawn = circ * p;
  let offset = 0;
  return (
    <svg
      style={{ position: "absolute", left: cx - r - width, top: cy - r - width, overflow: "visible" }}
      width={(r + width) * 2}
      height={(r + width) * 2}
    >
      <g transform={`translate(${r + width} ${r + width}) rotate(${startDeg})`}>
        {parts.map((part, i) => {
          const len = (part.value / total) * circ;
          const visible = Math.max(0, Math.min(len - gap, drawn - offset));
          const el = (
            <circle
              key={i}
              r={r}
              fill="none"
              stroke={part.color}
              strokeWidth={width}
              strokeDasharray={`${visible} ${circ}`}
              strokeDashoffset={-offset}
            />
          );
          offset += len;
          return el;
        })}
      </g>
    </svg>
  );
};
