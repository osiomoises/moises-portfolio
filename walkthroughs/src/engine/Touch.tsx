import React from "react";
import { ease, lerp, seg } from "./time";

export type Tap = { at: number; x: number; y: number; dur?: number };
/** A drag. Vertical by default; give `x1` for a horizontal (or diagonal) drag ending at x1. */
export type Swipe = { from: number; to: number; x: number; y0: number; y1: number; x1?: number };

const LEAD = 0.25; // indicator appears this long before the press
const TAIL = 0.22; // and fades this long after release

/**
 * The touch indicator: a soft grey circle, like iOS screen recordings with
 * touches shown. Positions are in viewport points.
 */
export const TouchIndicator: React.FC<{ t: number; taps: Tap[]; swipes: Swipe[] }> = ({ t, taps, swipes }) => {
  let x = 0;
  let y = 0;
  let opacity = 0;
  let scale = 1;

  for (const tap of taps) {
    const dur = tap.dur ?? 0.15;
    if (t >= tap.at - LEAD && t <= tap.at + dur + TAIL) {
      x = tap.x;
      y = tap.y;
      const fadeIn = ease.out(seg(t, tap.at - LEAD, tap.at - LEAD + 0.12));
      const fadeOut = 1 - ease.out(seg(t, tap.at + dur, tap.at + dur + TAIL));
      opacity = Math.min(fadeIn, fadeOut);
      const pressIn = ease.out(seg(t, tap.at, tap.at + 0.06));
      const release = ease.out(seg(t, tap.at + dur, tap.at + dur + TAIL));
      scale = lerp(1.15, 1, fadeIn) - 0.18 * pressIn + 0.18 * pressIn * release + 0.15 * release;
    }
  }

  for (const s of swipes) {
    const dragEnd = s.from + (s.to - s.from) * 0.45;
    if (t >= s.from - 0.18 && t <= dragEnd + 0.2) {
      const p = ease.inOut(seg(t, s.from, dragEnd));
      if (s.x1 === undefined) {
        x = s.x + 6 * p; // a thumb drifts slightly sideways
        y = lerp(s.y0, s.y1, p);
      } else {
        x = lerp(s.x, s.x1, p);
        y = lerp(s.y0, s.y1, p) - 4 * Math.sin(Math.PI * p); // a thumb arcs slightly
      }
      const fadeIn = ease.out(seg(t, s.from - 0.18, s.from - 0.04));
      const fadeOut = 1 - ease.out(seg(t, dragEnd, dragEnd + 0.2));
      opacity = Math.min(fadeIn, fadeOut);
      scale = 0.88 + 0.12 * (1 - fadeIn) + 0.1 * (1 - fadeOut);
    }
  }

  if (opacity <= 0) return null;
  const d = 44;
  return (
    <div
      style={{
        position: "absolute",
        left: x - d / 2,
        top: y - d / 2,
        width: d,
        height: d,
        borderRadius: d / 2,
        background: "rgba(60, 60, 60, 0.24)",
        boxShadow: "0 0 0 1.5px rgba(255,255,255,0.75), 0 2px 8px rgba(0,0,0,0.12)",
        opacity,
        transform: `scale(${scale})`,
      }}
    />
  );
};
