import { Easing } from "remotion";

// All walkthrough timing is expressed in seconds. These helpers turn a
// global time `t` into progress values for a single animation.

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Linear progress of `t` between `a` and `b`, clamped to 0..1. */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

export const ease = {
  // iOS navigation push/pop feel: quick start, long soft landing.
  ios: Easing.bezier(0.32, 0.72, 0, 1),
  // Scroll after a flick: fast, then decelerates.
  scroll: Easing.bezier(0.15, 0.75, 0.25, 1),
  // Camera moves: symmetric and calm.
  camera: Easing.bezier(0.65, 0, 0.35, 1),
  out: Easing.bezier(0.2, 0.8, 0.2, 1),
  inOut: Easing.bezier(0.45, 0, 0.55, 1),
};

/** Eased progress between a and b. */
export const eseg = (t: number, a: number, b: number, fn: (x: number) => number = ease.inOut) =>
  fn(seg(t, a, b));

/** Overshoot pop: 0 -> 1 with a small bounce, for selections and badges. */
export const pop = (p: number, overshoot = 0.12) => {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (p < 0.6) return ease.out(p / 0.6) * (1 + overshoot);
  return 1 + overshoot - overshoot * ease.inOut((p - 0.6) / 0.4);
};

/**
 * How pressed a control is (0..1) for a tap that presses at `at` and lifts
 * after `dur` seconds. Used for button shrink and row tint.
 */
export const pressAmount = (t: number, at: number, dur = 0.15) => {
  if (t < at || t > at + dur + 0.14) return 0;
  if (t < at + 0.06) return seg(t, at, at + 0.06);
  if (t < at + dur) return 1;
  return 1 - ease.out(seg(t, at + dur, at + dur + 0.14));
};

/** Piecewise value over keyframes [{t, v}], eased between neighbours. */
export const keyframes = (t: number, frames: { t: number; v: number }[], fn = ease.inOut) => {
  if (t <= frames[0].t) return frames[0].v;
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1];
    const b = frames[i];
    if (t <= b.t) return lerp(a.v, b.v, fn(seg(t, a.t, b.t)));
  }
  return frames[frames.length - 1].v;
};
