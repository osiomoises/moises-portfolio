import { ScreenDef } from "../../engine/Screen";
import { CameraKey } from "../../engine/Stage";
import { Swipe, Tap } from "../../engine/Touch";

// Salad: a guided tour of one money app (accounts, card, insights, credit).
// Screens are 3x Figma exports of section 403:30945 ("salad") in file
// "Mockups Jul 2026" (XXBfjOsG7bTiAnQDAlofvJ); the file is never edited.
// All coordinates are in points on the 375 pt wide screen.

export const SCREENS = {
  // 375 x 995: shown in the 812 viewport with the tab bar pinned. The account
  // carousel overflows the frame, so it comes from its own export (carousel).
  home: { src: "salad/s01-home.png", w: 375, h: 995, footer: 106 }, // 403:30590
  // 1570 x 183 strip of seven account cards (403:30873). Cards beyond x 375 sit
  // on Figma's grey canvas in the export, so every card is drawn on its own
  // clean rounded frame in code and only the card's inside is taken from here.
  carousel: { src: "salad/carousel.png", w: 1570, h: 183 },
  monzo: { src: "salad/s02-monzo.png", w: 375, h: 812 }, // 403:28110
  monese: { src: "salad/s03-monese.png", w: 375, h: 812 }, // 403:28349
  card: { src: "salad/s04-card.png", w: 375, h: 812 }, // 403:26320
  insights: { src: "salad/s05-insights.png", w: 375, h: 1858, header: 44, footer: 106 }, // 403:28592
  // iOS sheets: black status area, the screen behind as a grey card, sheet from y 51.
  groceries: { src: "salad/s06-groceries.png", w: 375, h: 1055, header: 169 }, // 403:28917
  credit330: { src: "salad/s07-credit-330.png", w: 375, h: 1170, header: 44, footer: 106 }, // 403:29127
  usage: { src: "salad/s08-credit-usage.png", w: 375, h: 812 }, // 403:29527
  credit604: { src: "salad/s09-credit-604.png", w: 375, h: 1170, header: 44, footer: 106 }, // 403:29128
  help: { src: "salad/s10-help.png", w: 375, h: 975, header: 44, footer: 106 }, // 403:29618
  history: { src: "salad/s11-history.png", w: 375, h: 812 }, // 403:30222
} satisfies Record<string, ScreenDef>;

export const END = 48.45; // seconds
export const DURATION = END;
export const FPS = 60;

// Key moments, in seconds. A tap presses at the given time; what it triggers
// starts 0.25 s later.
export const T = {
  // 01 Home: aggregated balance, swipe through the connected accounts
  // one smooth, moderate glide through every card (a single swipe, then the
  // carousel coasts to "Connect account"), then back to Monzo, which settles
  // for a beat before it is tapped. No stop on the cards in between.
  swipes: [
    [0.9, 3.45],
    [3.75, 4.9],
  ],
  monzoPress: 5.35,
  pushMonzo: [5.6, 6.1],
  // 02 Monzo account
  monzoBackPress: 7.6,
  popMonzo: [7.85, 8.3],
  // 03 Home, carousel to Monese, Monese account
  swipeMonese: [8.55, 9.85], // a moderate glide across the cards, then a beat on Monese
  monesePress: 10.35,
  pushMonese: [10.6, 11.1],
  // 04 My Card (bottom navigation from the account screen)
  cardTabPress: 12.65,
  toCard: [12.9, 13.2],
  cardEnter: 12.95, // the card rises in, then its controls and the rest (0.62 s in all)
  // 05 Insights
  insightsTabPress: 14.85,
  toInsights: [15.1, 15.4],
  donut: [15.5, 16.8], // donut draws, total counts up
  catReveal: 15.8, // first category row; the next ones follow every 0.15 s
  insScroll1: [17.75, 18.45], // to the whole category list
  insScroll2: [19.05, 19.95], // to spending by account
  acctBars: 19.6, // first account bar; the next ones every 0.09 s
  insScroll3: [20.95, 21.75], // back to Groceries
  groceriesPress: 22.05,
  // 06 Groceries (sheet)
  groceriesUp: [22.3, 22.8],
  grocScroll: [23.35, 24.15],
  grocBackPress: 25.05,
  groceriesDown: [25.3, 25.75],
  // 07 Credit Building: score 330
  creditTabPress: 26.1,
  toCredit: [26.35, 26.65],
  gaugeSweep: [26.8, 27.7], // the gauge's bands draw left to right
  gaugeCount: [27.4, 28.2], // knob and number 0 -> 330
  gaugeLabel: [28, 28.3], // "Needs work"
  cbScroll1: [29.2, 30], // to the credit factors and the report date
  usagePress: 30.45,
  // 08 Credit usage (sheet)
  usageUp: [30.7, 31.2],
  usageFill: [31.25, 32.15], // 0% -> 32%, the knob slides into "moderate"
  usageBackPress: 33.25,
  usageDown: [33.5, 33.95],
  // 09 Months later: the report refreshes, score 330 -> 604
  dateChange: [34.35, 34.75], // "Last updated: 09 Dec 2025" -> "25 Feb 2026"
  cbScroll2: [35.25, 36.05], // up to the gauge with the factors still in view
  scoreCount: [36.15, 38.35], // slow, deliberate count
  flips: [36.45, 36.9, 37.35, 37.8], // electoral roll, credit usage, public records, payment history
  scoreLabel: [38.2, 38.5], // "Needs work" -> "Good"
  // 10 Help to improve
  cbScroll3: [38.95, 39.55], // back to the tabs
  helpPress: 39.8,
  toHelp: [40.05, 40.35],
  helpScroll1: [40.95, 41.75], // to the recommended reads
  helpScroll2: [42.15, 42.85], // back to the tabs
  historyPress: 43.1,
  toHistory: [43.35, 43.65],
  // 11 Score history
  chartDraw: [43.8, 45.2],
  tooltip: [44.65, 45],
  endRing: [45.1, 45.45],
  // then a 3 s hold on the final screen
} as const;

// ---------------------------------------------------------------------------
// Carousel (home). Card i's left edge is at 16 + 223 i in the strip; the strip
// can travel 1570 - 375 = 1195 pt.
// ---------------------------------------------------------------------------
export const CARD_STRIDE = 223;
export const CAROUSEL_MAX = 1195;
/** Offset after each swipe of scene 01, then the swipe to Monese in scene 03. */
export const CAROUSEL_STOPS = [0, CAROUSEL_MAX, CARD_STRIDE] as const; // to "Connect account", then back with Monzo first in view
export const MONESE_OFFSET = 5 * CARD_STRIDE; // Monese first in view

// Scroll positions (points).
export const SCROLL = {
  insCategories: 360,
  insAccounts: 1046, // the bottom: every account row above the tab bar
  insGroceries: 300,
  groceries: 243, // the bottom of the sheet
  cbFactors: 358, // the bottom: factors, report date
  cbScore: 196, // gauge and all five factors in view
  help: 140, // recommended reads
};

// ---------------------------------------------------------------------------
// Money. The design's figures are kept; only figures that contradict another
// screen (or the chart they label) are adjusted, in the video only.
//
// | Where                                  | Design                     | Video                                   |
// | -------------------------------------- | -------------------------- | --------------------------------------- |
// | Home: Amazon                           | -£240,40                   | -£240.40 (decimal point, as elsewhere)  |
// | Home: carousel indicator               | 5 dots, 1 and 2 filled     | 7 dots (one per card), one filled dot that slides with the card in view |
// | Insights: donut segments               | not proportional (Groceries ~50%) | proportional to the categories: 280, 240.50, 179.01, 160, 160 and £30.49 (orange, the rest of £1,050 behind "See all spending") |
// | Insights: category bars                | 85, 19, 15, 12, 12 pt      | share of £1,050 x 311 pt track          |
// | Insights: account bars                 | 174, 100, 100, 18, 13, 13 pt | share of the accounts' £947.16 (matches the 37/27/19/6/5/5 % labels) |
// | Insights: Salad ***345                 | "11 transaction"           | "11 transactions"                       |
// | Groceries: Sainsbury's, Fri Nov 09     | +£37.00                    | -£37.00 (the 7 purchases then add up to the £280 total) |
// | Credit Building 330: Credit usage row  | 6 % used                   | 32 % used (the Credit usage screen it opens) |
// | Credit Building 604: Last updated      | 09 Dec 2025                | 25 Feb 2026 (the end of the score history) |
// | Score history: y axis                  | 999 / 960 / 880 / 720 / 560 / 0 (a 999 scale) | 710 / 627 / 603 / 565 / 560 / 0 (same band limits on the 710 scale the screen uses) |
// | Score history: line                    | 785 -> 882 -> 925 on the 999 scale | 330 (Nov, Dec) -> 573 (01.01.2026) -> 604 (Feb) |
// | Score history: tooltip                 | 882                        | 573                                     |
// | Score history: Last updated            | 09 Dec 2025                | 25 Feb 2026                             |
//
// Open (unchanged): the six accounts' spending adds up to £947.16, not the
// £1,050 total; the home list leaves out Tuesday's Monzo and Monese
// transactions; Monese's first row is named "Transaction name"; weekdays do not
// match the dates; the gauge has five bands but only two designed labels.
// ---------------------------------------------------------------------------
export const TOTAL_SPENDING = 1050;
export const CATEGORIES = [
  { key: "groceries", amount: 280 },
  { key: "bills", amount: 240.5 },
  { key: "entertainment", amount: 179.01 },
  { key: "drinking", amount: 160 },
  { key: "transport", amount: 160 },
] as const;
export const OTHER_SPENDING = TOTAL_SPENDING - CATEGORIES.reduce((s, c) => s + c.amount, 0); // 30.49
export const ACCOUNTS = [355.13, 258.54, 184, 53.8, 49.19, 46.5]; // Salad, Monese, Monzo, NatWest, Revolut, Lloyds
export const ACCOUNTS_TOTAL = ACCOUNTS.reduce((s, v) => s + v, 0); // 947.16

export const SCORE_BEFORE = 330;
export const SCORE_AFTER = 604;
export const SCORE_JAN = 573; // the history chart's tooltip point (design: 882 on a 999 scale)
export const USAGE_PCT = 32;
export const DATE_BEFORE = "09 Dec 2025";
export const DATE_AFTER = "25 Feb 2026";

// ---------------------------------------------------------------------------
// Touches (viewport points)
// ---------------------------------------------------------------------------
const TAB_Y = 738;
export const TAB_X = { home: 44, card: 112, insights: 180, credit: 255.5, benefits: 331 };
export const CHIP = { summary: { x: 16, w: 87 }, help: { x: 111, w: 127 }, history: { x: 246, w: 111 }, y: 124, h: 35 };

export const TAPS: Tap[] = [
  { at: T.monzoPress, x: 116, y: 290 },
  { at: T.monzoBackPress, x: 32, y: 68 },
  { at: T.monesePress, x: 116, y: 290 },
  { at: T.cardTabPress, x: TAB_X.card, y: TAB_Y },
  { at: T.insightsTabPress, x: TAB_X.insights, y: TAB_Y },
  { at: T.groceriesPress, x: 200, y: 580 - SCROLL.insGroceries },
  { at: T.grocBackPress, x: 32, y: 97 },
  { at: T.creditTabPress, x: TAB_X.credit, y: TAB_Y },
  { at: T.usagePress, x: 200, y: 502 - SCROLL.cbFactors },
  { at: T.usageBackPress, x: 32, y: 97 },
  { at: T.helpPress, x: CHIP.help.x + CHIP.help.w / 2, y: CHIP.y + CHIP.h / 2 },
  { at: T.historyPress, x: CHIP.history.x + CHIP.history.w / 2, y: CHIP.y + CHIP.h / 2 },
];

const CAROUSEL_Y = 290;
const vSwipe = ([from, to]: readonly number[], down: boolean): Swipe =>
  down ? { from, to, x: 250, y0: 600, y1: 300 } : { from, to, x: 250, y0: 300, y1: 600 };
export const SWIPES: Swipe[] = [
  // the finger drags for the first part of the glide; the carousel coasts on to the end
  { from: T.swipes[0][0], to: T.swipes[0][0] + 1.3, x: 330, y0: CAROUSEL_Y, x1: 50, y1: CAROUSEL_Y },
  { from: T.swipes[1][0], to: T.swipes[1][0] + 0.75, x: 60, y0: CAROUSEL_Y, x1: 340, y1: CAROUSEL_Y },
  { from: T.swipeMonese[0], to: T.swipeMonese[0] + 0.8, x: 320, y0: CAROUSEL_Y, x1: 60, y1: CAROUSEL_Y },
  vSwipe(T.insScroll1, true),
  vSwipe(T.insScroll2, true),
  vSwipe(T.insScroll3, false),
  vSwipe(T.grocScroll, true),
  vSwipe(T.cbScroll1, true),
  vSwipe(T.cbScroll2, false),
  vSwipe(T.cbScroll3, false),
  vSwipe(T.helpScroll1, true),
  vSwipe(T.helpScroll2, false),
];

// Camera: zoom 1 = the whole phone. Two held moves in all, both on the
// signature visuals while they animate, never per tap and never while the
// viewer reads a list: (1) the Insights donut and first categories, (2) the
// credit score gauge revealing 330. The score change itself, the history
// chart and the final hold stay on the whole phone.
const C = (t: number, zoom: number, fx = 187.5, fy = 406): CameraKey => ({ t, zoom, fx, fy });
export const CAMERA: CameraKey[] = [
  C(0, 1),
  C(15.25, 1, 187.5, 430),
  C(15.85, 1.12, 187.5, 430), // donut, total, first categories
  C(17.1, 1.12, 187.5, 430),
  C(17.7, 1, 187.5, 406),
  C(26.55, 1, 187.5, 330),
  C(27.15, 1.12, 187.5, 330), // the gauge draws and settles on 330
  C(28.5, 1.12, 187.5, 330),
  C(29.1, 1, 187.5, 406),
  C(END, 1, 187.5, 406),
];
