import { loadFont } from "@remotion/google-fonts/Inter";

// Treezor uses Inter for interface copy and Lexend for headings and amounts.
// Only Inter is drawn in code (the corrected labels), so only Inter is loaded.
export const { fontFamily: INTER } = loadFont("normal", { weights: ["400", "500", "600"], subsets: ["latin"] });

export const INK = "#333333"; // content text (51, 51, 51)
export const BLACK = "#000000"; // list titles in the drawers
export const SCRIM = 0.3; // drawers and modals dim the page: white 255 -> 179
export const TRACK = "#d6d6d6"; // spending limit bar track
export const SURFACE = "#ffffff";
