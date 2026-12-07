import React from "react";
import { Composition } from "remotion";

/**
 * Transparent-background rendering for every walkthrough.
 *
 * A walkthrough component takes one prop, `background`: its page colour, or
 * "transparent". From one component, <WalkthroughVariants> registers:
 *
 *   <id>             the approved master: page colour baked in (unchanged)
 *   <id>-alpha       transparent, master size and fps   -> alpha master
 *   <id>-web         transparent, web fps (30)          -> website WebM / HEVC
 *   <id>-web-solid   web fps, flattened on `background` -> website MP4 fallback
 *
 * Web sizes come from `--scale` at render time (0.75 turns 1440x1800 into
 * 1080x1350). The story is timed in seconds (frame / fps), so a lower fps
 * samples the same motion, it never changes timing.
 * scripts/render-web.mjs renders all website files for one walkthrough.
 */
export type WalkthroughProps = { background?: string };

export const WEB_FPS = 30;

export const WalkthroughVariants: React.FC<{
  id: string;
  component: React.FC<WalkthroughProps>;
  seconds: number;
  fps: number;
  width: number;
  height: number;
  /** Colour the web MP4 fallback is flattened on; the Video block's default background. */
  fallbackBackground?: string;
}> = ({ id, component, seconds, fps, width, height, fallbackBackground = "#ffffff" }) => (
  <>
    <Composition id={id} component={component} durationInFrames={Math.round(seconds * fps)} fps={fps} width={width} height={height} />
    <Composition
      id={`${id}-alpha`}
      component={component}
      durationInFrames={Math.round(seconds * fps)}
      fps={fps}
      width={width}
      height={height}
      defaultProps={{ background: "transparent" }}
    />
    <Composition
      id={`${id}-web`}
      component={component}
      durationInFrames={Math.round(seconds * WEB_FPS)}
      fps={WEB_FPS}
      width={width}
      height={height}
      defaultProps={{ background: "transparent" }}
    />
    <Composition
      id={`${id}-web-solid`}
      component={component}
      durationInFrames={Math.round(seconds * WEB_FPS)}
      fps={WEB_FPS}
      width={width}
      height={height}
      defaultProps={{ background: fallbackBackground }}
    />
  </>
);
