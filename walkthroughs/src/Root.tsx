import React from "react";
import { WalkthroughVariants } from "./engine/variants";
import { Numu } from "./walkthroughs/numu/Numu";
import { DURATION, FPS } from "./walkthroughs/numu/timeline";

// One set of compositions per case study walkthrough. All share the 4:5 canvas.
// "numu" is the approved v3 master; the -alpha / -web variants are the same
// animation without its page background (see engine/variants.tsx).
export const Root: React.FC = () => (
  <>
    <WalkthroughVariants id="numu" component={Numu} seconds={DURATION} fps={FPS} width={1440} height={1800} fallbackBackground="#DCCBE3" />
  </>
);
