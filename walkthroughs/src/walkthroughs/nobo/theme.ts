import { loadFont } from "@remotion/google-fonts/Exo";

// Nobo Finance uses Exo for all interface copy (Figma text styles "Exo …").
export const { fontFamily: EXO } = loadFont("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });

// Surfaces of the dark interface, as filled in Figma (sampled in the exports).
export const BG = "#000002"; // "Background": every screen
export const SURFACE = "#08090e"; // lists, cards, sheets, dialogue
export const SHEET_BLACK = "#000000"; // iOS modal sheet: status area and sheet edge
export const CARD_GREY = "#a6a6a6"; // the screen behind a sheet, as the design draws it (white under 35% black)
export const FIELD = "#262628"; // white 15% over BG: PIN fields, disabled buttons
export const GREEN = "#32cd32"; // success screen
export const INK = "#f8f8f8"; // text
export const MUTED = "#8e8e8e"; // secondary text
export const BLUE = "#007aff"; // button "contained"
export const PRESSING = "#3d5a80"; // button "contained / pressing" variant

/** 1234.5 -> "£1,234.50" (the app's own format on every GBP figure). */
export const gbp = (n: number) =>
  "£" + n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const dp2 = (n: number) => n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
