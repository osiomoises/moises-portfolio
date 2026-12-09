import React from "react";
import { WalkthroughVariants } from "./engine/variants";
import { Numu } from "./walkthroughs/numu/Numu";
import { DURATION, FPS } from "./walkthroughs/numu/timeline";
import { Tui } from "./walkthroughs/tui/Tui";
import { DURATION as TUI_DURATION, FPS as TUI_FPS } from "./walkthroughs/tui/timeline";
import { Nobo } from "./walkthroughs/nobo/Nobo";
import { DURATION as NOBO_DURATION, FPS as NOBO_FPS } from "./walkthroughs/nobo/timeline";
import { Salad } from "./walkthroughs/salad/Salad";
import { DURATION as SALAD_DURATION, FPS as SALAD_FPS } from "./walkthroughs/salad/timeline";
import { Ondal } from "./walkthroughs/ondal/Ondal";
import { DURATION as ONDAL_DURATION, FPS as ONDAL_FPS } from "./walkthroughs/ondal/timeline";
import { Treezor } from "./walkthroughs/treezor/Treezor";
import { DURATION as TREEZOR_DURATION, FPS as TREEZOR_FPS } from "./walkthroughs/treezor/timeline";

// One set of compositions per case study walkthrough. All share the 4:5 canvas.
// "numu" is the approved v3 master; the -alpha / -web variants are the same
// animation without its page background (see engine/variants.tsx).
export const Root: React.FC = () => (
  <>
    <WalkthroughVariants id="numu" component={Numu} seconds={DURATION} fps={FPS} width={1440} height={1800} fallbackBackground="#DCCBE3" />
    <WalkthroughVariants id="tui" component={Tui} seconds={TUI_DURATION} fps={TUI_FPS} width={1440} height={1800} fallbackBackground="#faf9f7" />
    <WalkthroughVariants id="nobo" component={Nobo} seconds={NOBO_DURATION} fps={NOBO_FPS} width={1440} height={1800} fallbackBackground="#faf9f7" />
    <WalkthroughVariants id="salad" component={Salad} seconds={SALAD_DURATION} fps={SALAD_FPS} width={1440} height={1800} fallbackBackground="#faf9f7" />
    <WalkthroughVariants id="ondal" component={Ondal} seconds={ONDAL_DURATION} fps={ONDAL_FPS} width={1440} height={1800} fallbackBackground="#faf9f7" />
    {/* desktop, 16:10 */}
    <WalkthroughVariants id="treezor" component={Treezor} seconds={TREEZOR_DURATION} fps={TREEZOR_FPS} width={2880} height={1800} fallbackBackground="#faf9f7" />
  </>
);
