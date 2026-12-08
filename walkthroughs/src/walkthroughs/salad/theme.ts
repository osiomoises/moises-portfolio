import { loadFont as loadRubik } from "@remotion/google-fonts/Rubik";
import { loadFont as loadRoboto } from "@remotion/google-fonts/Roboto";

// Salad uses Rubik for interface copy and Roboto for captions (tab bar, chart
// axes, chart tooltip), as in the Figma text layers.
export const { fontFamily: RUBIK } = loadRubik("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });
export const { fontFamily: ROBOTO } = loadRoboto("normal", { weights: ["400"], subsets: ["latin"] });

// Colours as filled in Figma (checked against the exports).
export const INK = "#011c01"; // text
export const MUTED = "rgba(0,0,0,0.6)"; // secondary text (black 60%)
export const CARD = "#f5f3f5"; // carousel account cards
export const TRACK = "rgba(0,0,0,0.03)"; // progress bar track
export const INDIGO = "#4237af"; // brand indigo: bars, links
export const DOT_OFF = "rgba(55,73,87,0.5)"; // carousel indicator, inactive
export const SHEET_BLACK = "#000000"; // iOS sheet: status area
export const CARD_GREY = "#a6a6a6"; // the screen behind a sheet, as the design draws it

// Spending categories (donut segments and their bars), in the donut's clockwise order.
export const CAT = {
  groceries: "#4237af",
  bills: "#9d9dfc",
  entertainment: "#2a7a5e",
  drinking: "#8e2e80",
  transport: "#c0392b",
  other: "#f4a024",
};

// Credit score gauge: five bands, left to right (Figma vectors 16678:13719-13723).
export const GAUGE_BANDS = ["#9d9dfc", "#4237af", "#184539", "#2e7a2d", "#4eb749"];

// Credit usage indicator (403:29527): low / moderate / high.
export const USAGE = { low: "#36947a", moderate: "#d77d13", high: "#b72831" };

// Score history chart.
export const CHART_GREEN = "#4eb749";
export const CHART_DOTTED = "rgba(55,73,87,0.5)";
