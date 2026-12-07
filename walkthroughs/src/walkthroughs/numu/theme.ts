import { loadFont } from "@remotion/google-fonts/Ubuntu";

export const { fontFamily: UBUNTU } = loadFont("normal", { weights: ["400", "500", "700"], subsets: ["latin", "latin-ext"] });

export const GREEN = "#548235";
export const INK = "#1d1d1d";
export const euro = (n: number) => "€" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
