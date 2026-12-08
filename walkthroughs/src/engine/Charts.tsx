import React from "react";

/**
 * Chart pieces drawn in code, so they can animate. Coordinates are in screen
 * points (place them inside the layer whose coordinates they use).
 */

/** A rounded progress bar: track plus a fill `fill` points wide (it grows from the left). */
export const ProgressBar: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  fill: number;
  color: string;
  track: string;
}> = ({ x, y, w, h, fill, color, track }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: h / 2, background: track, overflow: "hidden" }}>
    {fill > 0 && <div style={{ position: "absolute", left: 0, top: 0, width: fill, height: h, borderRadius: h / 2, background: color }} />}
  </div>
);

const polar = (cx: number, cy: number, r: number, deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)] as const;

/**
 * A semicircle gauge (left to right over the top) made of equal coloured
 * bands with round caps, each drawn over the previous one, plus a knob.
 *
 * - `sweep` 0..1 reveals the bands left to right (1 = the whole gauge).
 * - `knob` is the knob's position in degrees from the left end (0..180), or
 *   null for none. Its ring takes the colour of the band it sits on.
 */
export const SemiGauge: React.FC<{
  cx: number;
  cy: number;
  r: number;
  width: number;
  bands: string[];
  sweep: number;
  knob: number | null;
  knobR?: number;
  knobRing?: number;
  knobOpacity?: number;
  knobScale?: number;
}> = ({ cx, cy, r, width, bands, sweep, knob, knobR = 8, knobRing = 4, knobOpacity = 1, knobScale = 1 }) => {
  const step = 180 / bands.length;
  const pad = r + width + knobR + knobRing;
  const id = `g${Math.round(cx * 10)}${Math.round(cy * 10)}`;
  // the reveal wedge, from just below the left end (to include its round cap)
  const a0 = 180 - 12;
  const a1 = sweep >= 1 ? 372 : 180 + 180 * Math.max(0, sweep);
  const [wx0, wy0] = polar(cx, cy, pad * 2, a0);
  const [wx1, wy1] = polar(cx, cy, pad * 2, a1);
  const wedge = `M ${cx} ${cy} L ${wx0} ${wy0} A ${pad * 2} ${pad * 2} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${wx1} ${wy1} Z`;
  const k = knob === null ? null : Math.max(0, Math.min(180, knob));
  const band = k === null ? 0 : Math.min(bands.length - 1, Math.floor(k / step - 1e-9));
  const [kx, ky] = k === null ? [0, 0] : polar(cx, cy, r, 180 + k);
  return (
    <svg
      style={{ position: "absolute", left: cx - pad, top: cy - pad, overflow: "visible" }}
      width={pad * 2}
      height={pad * 2}
      viewBox={`${cx - pad} ${cy - pad} ${pad * 2} ${pad * 2}`}
    >
      {sweep > 0 && (
        <>
          <defs>
            <mask id={id} maskUnits="userSpaceOnUse" x={cx - pad * 2} y={cy - pad * 2} width={pad * 4} height={pad * 4}>
              <path d={wedge} fill="#fff" />
            </mask>
          </defs>
          <g mask={sweep >= 1 ? undefined : `url(#${id})`}>
            {bands.map((c, i) => {
              const [x0, y0] = polar(cx, cy, r, 180 + step * i);
              const [x1, y1] = polar(cx, cy, r, 180 + step * (i + 1));
              return <path key={i} d={`M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`} stroke={c} strokeWidth={width} fill="none" strokeLinecap="round" />;
            })}
          </g>
        </>
      )}
      {k !== null && knobOpacity > 0 && (
        <g opacity={knobOpacity} transform={`translate(${kx} ${ky}) scale(${knobScale})`}>
          <circle r={knobR + knobRing / 2} fill="#fff" stroke={bands[band]} strokeWidth={knobRing} />
        </g>
      )}
    </svg>
  );
};
