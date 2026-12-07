import { loadFont } from "@remotion/google-fonts/Poppins";

// TUI Travel Money uses Poppins throughout (Figma text styles "2022 …").
export const { fontFamily: POPPINS } = loadFont("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });

export const DARK = "#374957"; // "Dark": amounts and labels
export const INK = "#222222"; // "Dark" #222: titles and body copy
export const DEEP_BLUE = "#1B115C"; // "Brand dark – TUI Deep blue"
export const BLUE = "#3567F6"; // "Primary – TUI Energy Blue Digital"

/** 1234.5 -> "1,234.50" (the app's own number format, as on every balance). */
export const money = (n: number, dp = 2) =>
  n.toLocaleString("en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp });
