import { loadFont } from "@remotion/google-fonts/Poppins";

// Ondal uses Poppins for all interface copy (Figma text styles "… w400/w500/w700").
export const { fontFamily: POPPINS } = loadFont("normal", { weights: ["400", "500", "700"], subsets: ["latin"] });

export const INK = "#374957"; // "Dark" / content-primary
export const SECONDARY = "rgba(0,0,0,0.6)"; // content-secondary
export const PURPLE = "#7000ff"; // buttons / cta-background-primary
export const CHIP_ON = "#dbccf0"; // selected chip fill
export const PIN_GREEN = "#aad947"; // passcode dot, filled
export const PIN_EMPTY = "#e6e6e6"; // passcode dot, empty (the design only shows the filled state)
export const SHEET_BLACK = "#000000"; // iOS modal sheet: status area
export const CARD_GREY = "#a6a6a6"; // the screen behind a sheet (white under 35% black, as designed)
export const SCRIM = 0.2; // the passcode drawer's dimming (white 255 -> 204 in the design)

/** Whole pounds, as the loan screens show them: 128 -> "128 GBP". */
export const gbpWhole = (n: number) => `${Math.round(n)} GBP`;
/** One decimal place where needed, as the instalment rows show them: 49.6 -> "49.6 GBP", 0 -> "0 GBP". */
export const gbpLoose = (n: number) => `${Math.round(n * 10) / 10} GBP`;
