import React from "react";
import { Easing } from "remotion";
import { clamp, ease, lerp, seg } from "./time";

/**
 * Desktop pointer, for desktop walkthroughs (the phone ones use Touch.tsx).
 *
 * The pointer glides between targets: each move goes to (x, y) over
 * [from, to] seconds with a natural ease (quick start, soft landing) and a
 * slight arc, as a hand moving a mouse does. Between moves it rests. A click
 * at time `at` presses the pointer briefly and leaves a faint ring.
 * Coordinates are screen points; the pointer's tip is the hotspot.
 */
export type CursorMove = { from: number; to: number; x: number; y: number };
export type CursorClick = { at: number };

const glide = Easing.bezier(0.3, 0.05, 0.15, 1);

export const cursorAt = (t: number, start: [number, number], moves: CursorMove[]) => {
  let [x, y] = start;
  for (const m of moves) {
    if (t <= m.from) break;
    const p = glide(seg(t, m.from, m.to));
    const dx = m.x - x;
    const dy = m.y - y;
    const dist = Math.hypot(dx, dy);
    // bow sideways a little, more on long moves (perpendicular to the path)
    const bow = Math.sin(Math.PI * p) * Math.min(28, dist * 0.06);
    const nx = dist > 0 ? -dy / dist : 0;
    const ny = dist > 0 ? dx / dist : 0;
    const px = lerp(x, m.x, p) + nx * bow;
    const py = lerp(y, m.y, p) + ny * bow;
    if (t < m.to) return [px, py] as const;
    x = m.x;
    y = m.y;
  }
  return [x, y] as const;
};

export const Cursor: React.FC<{
  t: number;
  start: [number, number];
  moves: CursorMove[];
  clicks: number[];
  /** fade the pointer in from this time (it is hidden before) */
  showAt?: number;
  size?: number;
  ring?: boolean;
}> = ({ t, start, moves, clicks, showAt = 0, size = 1, ring = true }) => {
  const [x, y] = cursorAt(t, start, moves);
  const opacity = ease.out(seg(t, showAt, showAt + 0.3));
  if (opacity <= 0) return null;

  let press = 0;
  let ringP = -1;
  for (const c of clicks) {
    if (t >= c - 0.07 && t <= c + 0.2) {
      press = t < c ? seg(t, c - 0.07, c) : 1 - ease.out(seg(t, c + 0.06, c + 0.2));
    }
    if (t >= c && t <= c + 0.45) ringP = seg(t, c, c + 0.45);
  }
  const s = size * (1 - 0.12 * clamp(press));

  return (
    <>
      {ring && ringP >= 0 && (
        <div
          style={{
            position: "absolute",
            left: x - 18,
            top: y - 18,
            width: 36,
            height: 36,
            borderRadius: 18,
            border: "2px solid rgba(46,62,80,0.55)",
            transform: `scale(${0.3 + 0.9 * ease.out(ringP)})`,
            opacity: 0.5 * (1 - ringP),
          }}
        />
      )}
      <svg
        width={26}
        height={34}
        viewBox="-2 -2 26 34"
        style={{
          position: "absolute",
          left: x - 2,
          top: y - 2,
          overflow: "visible",
          opacity,
          transformOrigin: "2px 2px",
          transform: `scale(${s})`,
          filter: "drop-shadow(0 1.5px 2px rgba(0,0,0,0.28))",
        }}
      >
        {/* macOS-style arrow: black body with a white outline, tip at (0, 0) */}
        <path
          d="M0 0 L0 22.2 L5.3 17.2 L8.9 25.6 L12.6 24 L9.1 15.9 L16 15.9 Z"
          fill="#111"
          stroke="#fff"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      </svg>
    </>
  );
};
