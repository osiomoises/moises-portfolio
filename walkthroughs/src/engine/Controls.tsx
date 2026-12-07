import React from "react";
import { Cover, ScreenDef, Sprite } from "./Screen";

type Rect = { x: number; y: number; w: number; h: number };

/**
 * A button in its pressed state: the exported button is lifted out, shrunk to
 * 97% and darkened slightly, over a cover in the background colour.
 */
export const PressedButton: React.FC<{
  def: ScreenDef;
  rect: Rect;
  amount: number;
  bg?: string;
  radius?: number;
}> = ({ def, rect, amount, bg = "#ffffff", radius = 16 }) => {
  if (amount <= 0) return null;
  return (
    <>
      <Cover {...rect} color={bg} />
      <Sprite
        def={def}
        {...rect}
        style={{
          transform: `scale(${1 - 0.03 * amount})`,
          filter: `brightness(${1 - 0.1 * amount})`,
          borderRadius: radius,
        }}
      />
    </>
  );
};

/** A light tint over a tapped row or tile. */
export const RowTint: React.FC<{ rect: Rect; amount: number; radius?: number }> = ({ rect, amount, radius = 12 }) =>
  amount > 0 ? (
    <Cover {...rect} radius={radius} color={`rgba(0,0,0,${0.05 * amount})`} />
  ) : null;

/** An iOS number-pad key press: the key greys while held. */
export const KeyPress: React.FC<{ rect: Rect; amount: number }> = ({ rect, amount }) =>
  amount > 0 ? (
    <Cover {...rect} radius={5} color={`rgba(110,118,135,${0.32 * amount})`} style={{ mixBlendMode: "multiply" }} />
  ) : null;

/** Hides an area left to right as `p` goes 0 -> 1, revealing what is under it. */
export const WipeReveal: React.FC<{ rect: Rect; p: number; color?: string }> = ({ rect, p, color = "#ffffff" }) => {
  if (p >= 1) return null;
  const shown = rect.w * p;
  // a soft 12pt feathered edge so the reveal reads as drawing, not a hard cut
  return (
    <div
      style={{
        position: "absolute",
        left: rect.x + shown - 12,
        top: rect.y,
        width: rect.w - shown + 12,
        height: rect.h,
        background: `linear-gradient(90deg, rgba(255,255,255,0) 0, ${color} 12px)`,
      }}
    />
  );
};
