import { ScreenDef } from "../../engine/Screen";
import { CameraKey } from "../../engine/Stage";
import { Swipe, Tap } from "../../engine/Touch";
import { OPEN, OPEN_SWIPES, OPEN_TAPS } from "./Cards";

// TUI Travel Money: converting money between currency wallets.
// Screens are 3x Figma exports of section 40002017:67186 ("TUI flow") in
// file "Tui Travel Money - Version 02" (MEJySnWbXfxOs2Wg5kDCEw).
// All coordinates are in points on the 375 x 812 screen.

export const SCREENS = {
  // 375 x 1556 frame; the export also holds the carousel cards that overflow
  // to the right (1452 wide) and the end of the history (1651 tall).
  home: { src: "tui/s01-home.png", w: 1452, h: 1651 }, // 40002015:52498
  list: { src: "tui/s02-list.png", w: 375, h: 812 }, // 40002017:53033
  gbp: { src: "tui/s03-gbp.png", w: 375, h: 812 }, // 40002017:53793
  select: { src: "tui/s04-select.png", w: 375, h: 812 }, // 40002017:54011
  convert: { src: "tui/s05-convert.png", w: 376, h: 812 }, // 40002019:67187
  amount: { src: "tui/s06-amount.png", w: 376, h: 812 }, // 40002019:67354
  review: { src: "tui/s07-review.png", w: 375, h: 812 }, // 40002017:54544
  pin: { src: "tui/s08-pin.png", w: 375, h: 812 }, // 40002017:54569
  pinFilled: { src: "tui/s09-pin-filled.png", w: 375, h: 812 }, // 40002017:54981
  success: { src: "tui/s10-success.png", w: 375, h: 812 }, // 40002017:66194
  eur: { src: "tui/s11-eur.png", w: 375, h: 812 }, // 40002017:66752
} satisfies Record<string, ScreenDef>;

// The conversion flow (times in T are relative to its start)...
export const FLOW_END = 38.0; // seconds
// ...follows the card management opening (Cards.tsx), OPEN seconds long.
export const END = OPEN + FLOW_END;
export const DURATION = END;
export const FPS = 60;

// Key moments, in seconds. A tap presses at the given time; the transition
// that follows starts 0.25 s later.
export const T = {
  // 01 Home: currency cards
  carousel: [
    [1.6, 2.4], // GBP -> EUR
    [2.6, 3.4], // EUR -> USD
    [3.6, 4.4], // USD -> MXN
  ],
  fling: [4.75, 5.65], // MXN -> back to GBP in one flick
  togglePress: 6.0,
  // 02 Home: list view
  morph: [6.2, 6.85],
  gbpTilePress: 7.75,
  push23: [8.0, 8.45],
  // 03 GBP wallet
  convertPress: 10.1,
  sheetUp: [10.35, 10.85],
  // 04 Convert to: currency drawer
  eurPress: 11.7,
  confirmPress: 12.7,
  push45: [12.95, 13.35],
  // 05-06 Convert: amount entry
  keys: [14.9, 15.55, 16.2],
  reviewPress: 17.6,
  // 07 Review: the sheet becomes the full-screen review
  push67: [17.85, 18.4],
  continuePress: 21.3,
  // 08-09 Security passcode
  pinUp: [21.55, 21.95],
  pinKeys: [22.8, 23.15, 23.5, 23.85],
  pinConfirmPress: 25.1,
  // 10 Transfer successful
  pinDown: [25.35, 25.7],
  push9w: [25.45, 25.95],
  dialogUp: [26.1, 26.5],
  okPress: 29.1,
  // 11 EUR wallet
  dialogDown: [29.35, 29.75],
  balanceCount: [30.3, 31.3],
  insertRow: [31.7, 32.25],
  // 12 Back to the overview, where the flow started
  backPress: 34.4,
  popHome: [34.65, 35.15],
} as const;

// ---------------------------------------------------------------------------
// Money. The design's figures were made consistent (see README "Financial
// consistency"): the rate shown on every screen, 1 GBP = 1.1425 EUR, drives
// the conversion, and the EUR wallet receives exactly what was converted.
// ---------------------------------------------------------------------------
export const RATE = 1.1425;
export const GBP_AMOUNT = 150;
export const EUR_AMOUNT = Math.round(GBP_AMOUNT * RATE * 100) / 100; // 171.38 (design: 171,36)
export const EUR_BEFORE = 4836.32;
export const EUR_AFTER = Math.round((EUR_BEFORE + EUR_AMOUNT) * 100) / 100; // 5,007.70
export const GBP_AFTER = Math.round((2850.72 - GBP_AMOUNT) * 100) / 100; // 2,700.72

// Home "Total balance (GBP)": the design's 5,250.00 is a placeholder. It is
// rebuilt as the sum of the four wallets in GBP. EUR uses the app's own rate;
// USD and MXN have no rate anywhere in the design, so typical rates are
// assumed. A conversion moves value at the same rate, so the total holds.
export const WALLETS = { GBP: 2850.72, EUR: EUR_BEFORE, USD: 5236.7, MXN: 10313.67 };
export const ASSUMED_GBP_RATES = { USD: 1.27, MXN: 25.5 }; // 1 GBP = …
const r2 = (n: number) => Math.round(n * 100) / 100;
const totalGbp = (gbp: number, eur: number) =>
  r2(gbp + r2(eur / RATE) + r2(WALLETS.USD / ASSUMED_GBP_RATES.USD) + r2(WALLETS.MXN / ASSUMED_GBP_RATES.MXN));
export const TOTAL_GBP = totalGbp(WALLETS.GBP, WALLETS.EUR);
/** After the conversion (back on the overview). */
export const TOTAL_GBP_AFTER = totalGbp(GBP_AFTER, EUR_AFTER);

/** GBP typed so far after each key press: "" (initial), "1", "15", "150". */
export const KEY_DIGITS = ["1", "5", "0"] as const;
export const PIN_DIGITS = ["2", "5", "8", "0"] as const;

// iOS number pad (viewport coordinates), the same keyboard on every screen.
const COL = [6, 129, 252];
const ROW = [527, 580, 634, 688];
export const keyRect = (k: string) => {
  const n = Number(k);
  const [c, r] = n === 0 ? [1, 3] : [(n - 1) % 3, Math.floor((n - 1) / 3)];
  return { x: COL[c], y: ROW[r], w: 117, h: 46 };
};
const keyCentre = (k: string) => {
  const r = keyRect(k);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 + 2 };
};

const FLOW_TAPS: Tap[] = [
  { at: T.togglePress, x: 80, y: 214 },
  { at: T.gbpTilePress, x: 196, y: 288 },
  { at: T.convertPress, x: 143.5, y: 346 },
  { at: T.eurPress, x: 200, y: 350, dur: 0.18 },
  { at: T.confirmPress, x: 187.5, y: 738 },
  ...KEY_DIGITS.map((k, i) => ({ at: T.keys[i], dur: 0.1, ...keyCentre(k) })),
  { at: T.reviewPress, x: 187.5, y: 481 },
  { at: T.continuePress, x: 187.5, y: 674 },
  ...PIN_DIGITS.map((k, i) => ({ at: T.pinKeys[i], dur: 0.1, ...keyCentre(k) })),
  { at: T.pinConfirmPress, x: 187.5, y: 481 },
  { at: T.okPress, x: 187.5, y: 682 },
  { at: T.backPress, x: 32, y: 71 },
];

const FLOW_SWIPES: Swipe[] = [
  ...T.carousel.map(([from, to]) => ({ from, to, x: 300, x1: 92, y0: 352, y1: 356 })),
  { from: T.fling[0], to: T.fling[1], x: 70, x1: 318, y0: 356, y1: 350 },
];

// Camera: zoom 1 = whole screen. Focus points are in screen points.
// Three gentle moves in all, each held across the interactions it frames,
// never zooming in and out around a single tap.
const C = (t: number, zoom: number, fx = 187.5, fy = 406): CameraKey => ({ t, zoom, fx, fy });
const FLOW_CAMERA: CameraKey[] = [
  C(0, 1),
  C(1.3, 1, 187.5, 365),
  C(1.9, 1.12, 187.5, 365), // currency cards, held through the swipes
  C(5.9, 1.12, 187.5, 365),
  C(6.7, 1, 187.5, 406), // back to the whole screen for the list, wallet and drawer
  C(13.4, 1, 187.5, 300),
  C(14.0, 1.15, 187.5, 300), // amount entry; one framing carries on through Review
  C(21.5, 1.15, 187.5, 300), // (amount, from, to, rate and guarantee all in view)
  C(22.2, 1, 187.5, 406), // out as the passcode sheet rises
  C(29.8, 1, 187.5, 380),
  C(30.5, 1.12, 187.5, 380), // EUR balance updates
  C(31.6, 1.12, 187.5, 380),
  C(32.4, 1.12, 187.5, 470), // a slow drift down to the new transaction
  C(33.4, 1.12, 187.5, 470),
  C(34.1, 1, 187.5, 406), // whole screen again for the way back to the overview
  C(FLOW_END, 1, 187.5, 406),
];

// The whole video: the opening keeps the camera still on the card carousel,
// then the conversion flow runs unchanged, OPEN seconds later.
export const TAPS: Tap[] = [...OPEN_TAPS, ...FLOW_TAPS.map((x) => ({ ...x, at: x.at + OPEN }))];
export const SWIPES: Swipe[] = [...OPEN_SWIPES, ...FLOW_SWIPES.map((x) => ({ ...x, from: x.from + OPEN, to: x.to + OPEN }))];
export const CAMERA: CameraKey[] = [C(0, 1), ...FLOW_CAMERA.map((k) => ({ ...k, t: k.t + OPEN }))];
