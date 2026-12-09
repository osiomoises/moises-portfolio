import React from "react";
import { AbsoluteFill } from "remotion";
import { ease, keyframes } from "./time";

// Desktop walkthroughs (Treezor and later): a 1440 x 900 pt desktop screen on
// a 16:10 canvas. The phone engine (Stage, ScreenView, Push) is untouched;
// Screen.tsx's Sprite / Cover / ScreenImg work here too, since they only use
// the export's own size in points.

export const DESK_W = 1440;
export const DESK_H = 900;

/**
 * Camera key: `zoom` 1 shows the whole screen; (cx, cy) is the screen point
 * placed at the centre of the canvas. At zoom 1 it should be the screen's
 * centre (720, 450), so the screen sits centred with its margins.
 */
export type DeskCam = { t: number; zoom: number; cx: number; cy: number };

export const deskCam = (t: number, zoom = 1, cx = DESK_W / 2, cy = DESK_H / 2): DeskCam => ({ t, zoom, cx, cy });

/**
 * The video canvas for a desktop interface: the screen centred on a page,
 * with a soft shadow and rounded corners (no browser or laptop frame).
 * `background` "transparent" renders alpha video, as the phone Stage does.
 */
export const DesktopStage: React.FC<{
  t: number;
  width: number;
  height: number;
  scale: number;
  background: string;
  camera: DeskCam[];
  radius?: number;
  screenBackground?: string;
  children: React.ReactNode;
}> = ({ t, width, height, scale, background, camera, radius = 10, screenBackground = "#fff", children }) => {
  const zoom = keyframes(t, camera.map((k) => ({ t: k.t, v: k.zoom })), ease.camera);
  const cx = keyframes(t, camera.map((k) => ({ t: k.t, v: k.cx })), ease.camera);
  const cy = keyframes(t, camera.map((k) => ({ t: k.t, v: k.cy })), ease.camera);

  const left = (width - DESK_W * scale) / 2;
  const top = (height - DESK_H * scale) / 2;
  const tx = width / 2 - zoom * (left + cx * scale);
  const ty = height / 2 - zoom * (top + cy * scale);

  return (
    <AbsoluteFill style={{ background, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${zoom})` }}>
        <div
          style={{
            position: "absolute",
            left,
            top,
            width: DESK_W,
            height: DESK_H,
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
              boxShadow: "0 10px 30px rgba(26,25,22,0.10), 0 2px 8px rgba(26,25,22,0.06), 0 0 0 0.5px rgba(26,25,22,0.10)",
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
