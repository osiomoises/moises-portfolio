import React from "react";
import { Img, staticFile } from "remotion";

export const VIEW_W = 375;
export const VIEW_H = 812;

/**
 * A screen exported from Figma as one tall PNG (at 3x), described in points.
 * `header` is the height pinned at the top (status bar + nav bar), `footer`
 * the height pinned at the bottom (CTA area + home indicator). Everything in
 * between scrolls.
 */
export type ScreenDef = {
  src: string;
  w: number;
  h: number;
  header?: number;
  footer?: number;
};

export const maxScroll = (d: ScreenDef) => Math.max(0, d.h - VIEW_H);

/** The full export, positioned at image coordinates 0,0. */
export const ScreenImg: React.FC<{ def: ScreenDef }> = ({ def }) => (
  <Img
    src={staticFile(def.src)}
    style={{ position: "absolute", left: 0, top: 0, width: def.w, height: def.h, display: "block" }}
  />
);

/**
 * A rectangle cut out of a screen export. Placed at the same image coordinates
 * unless `at` is given. Children are drawn in the sprite's own coordinates.
 */
export const Sprite: React.FC<{
  def: ScreenDef;
  x: number;
  y: number;
  w: number;
  h: number;
  at?: [number, number];
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ def, x, y, w, h, at, style, children }) => (
  <div
    style={{
      position: "absolute",
      left: at ? at[0] : x,
      top: at ? at[1] : y,
      width: w,
      height: h,
      overflow: "hidden",
      ...style,
    }}
  >
    <Img
      src={staticFile(def.src)}
      style={{ position: "absolute", left: -x, top: -y, width: def.w, height: def.h, display: "block" }}
    />
    {children}
  </div>
);

/** A plain rectangle, typically white, to hide part of an export. */
export const Cover: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  radius?: number;
  style?: React.CSSProperties;
}> = ({ x, y, w, h, color = "#ffffff", radius = 0, style }) => (
  <div
    style={{ position: "absolute", left: x, top: y, width: w, height: h, background: color, borderRadius: radius, ...style }}
  />
);

/**
 * A screen inside the 375 x 812 viewport, with a pinned header and footer and
 * a scrolling middle. Overlays are given in image coordinates for each layer.
 */
export const ScreenView: React.FC<{
  def: ScreenDef;
  scroll?: number;
  content?: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  /** Colour behind the export (dark UIs pass their own). */
  background?: string;
}> = ({ def, scroll = 0, content, header, footer, background = "#fff" }) => {
  const hTop = def.header ?? 0;
  const hBot = def.footer ?? 0;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: VIEW_H, overflow: "hidden", background }}>
      <div style={{ position: "absolute", left: 0, top: hTop, width: VIEW_W, height: VIEW_H - hTop - hBot, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: -hTop - scroll, width: def.w, height: def.h }}>
          <ScreenImg def={def} />
          {content}
        </div>
      </div>
      {hTop > 0 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: hTop, overflow: "hidden" }}>
          <ScreenImg def={def} />
          {header}
        </div>
      )}
      {hBot > 0 && (
        <div style={{ position: "absolute", left: 0, top: VIEW_H - hBot, width: VIEW_W, height: hBot, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: -(def.h - hBot), width: def.w, height: def.h }}>
            <ScreenImg def={def} />
            {footer}
          </div>
        </div>
      )}
    </div>
  );
};

/** Horizontal band [y0, y1) of an export, drawn at `top` in the viewport. */
export const Band: React.FC<{
  def: ScreenDef;
  y0: number;
  y1: number;
  top: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ def, y0, y1, top, children, style }) => (
  <div style={{ position: "absolute", left: 0, top, width: VIEW_W, height: y1 - y0, overflow: "hidden", ...style }}>
    <div style={{ position: "absolute", left: 0, top: -y0, width: def.w, height: def.h }}>
      <ScreenImg def={def} />
      {children}
    </div>
  </div>
);
