import React from "react";
import { AbsoluteFill } from "remotion";
import { VIEW_H, VIEW_W } from "./Screen";
import { keyframes, ease } from "./time";

export type CameraKey = { t: number; zoom: number; fx: number; fy: number };

/**
 * The video canvas: the phone screen centred on a page.
 * The camera zooms by scaling around a focus point given in screen points.
 *
 * `background` is the page colour. Pass "transparent" to render the screen,
 * its shadow and all motion on an empty canvas, for alpha video (WebM VP9,
 * HEVC, ProRes 4444) that a website places on its own background.
 */
export const Stage: React.FC<{
  t: number;
  width: number;
  height: number;
  scale: number;
  background: string;
  camera: CameraKey[];
  radius?: number;
  /** Colour under the screen exports, inside the rounded screen (dark UIs pass their own). */
  screenBackground?: string;
  children: React.ReactNode;
}> = ({ t, width, height, scale, background, camera, radius = 40, screenBackground = "#fff", children }) => {
  const zoom = keyframes(t, camera.map((k) => ({ t: k.t, v: k.zoom })), ease.camera);
  const fx = keyframes(t, camera.map((k) => ({ t: k.t, v: k.fx })), ease.camera);
  const fy = keyframes(t, camera.map((k) => ({ t: k.t, v: k.fy })), ease.camera);

  const left = (width - VIEW_W * scale) / 2;
  const top = (height - VIEW_H * scale) / 2;

  return (
    <AbsoluteFill style={{ background, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: `${left + fx * scale}px ${top + fy * scale}px`,
          transform: `scale(${zoom})`,
        }}
      >
        <div
          style={{
            position: "absolute",
            left,
            top,
            width: VIEW_W,
            height: VIEW_H,
            transformOrigin: "0 0",
            transform: `scale(${scale})`,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: radius,
              overflow: "hidden",
              background: screenBackground,
              boxShadow: "0 12px 36px rgba(26,25,22,0.10), 0 2px 8px rgba(26,25,22,0.06), 0 0 0 0.5px rgba(26,25,22,0.08)",
              // keeps the rounded clip crisp while children transform
              isolation: "isolate",
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** iOS push: the new screen slides in from the right over the old one. */
export const Push: React.FC<{ p: number; from: React.ReactNode; to: React.ReactNode }> = ({ p, from, to }) => (
  <>
    <div style={{ position: "absolute", inset: 0, transform: `translateX(${-0.3 * VIEW_W * p}px)` }}>
      {from}
      <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${0.1 * p})` }} />
    </div>
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: `translateX(${VIEW_W * (1 - p)}px)`,
        boxShadow: p > 0 && p < 1 ? "-8px 0 24px rgba(0,0,0,0.10)" : "none",
      }}
    >
      {to}
    </div>
  </>
);
