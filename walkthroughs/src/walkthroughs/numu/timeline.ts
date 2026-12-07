import { ScreenDef } from "../../engine/Screen";
import { CameraKey } from "../../engine/Stage";
import { Swipe, Tap } from "../../engine/Touch";

// Numu Wealth: guided creation of a goal-based portfolio.
// Screens are 3x Figma exports of section 375:46275 (file "Mockups Jul 2026").
// All coordinates are in points on the 375 x 812 screen.

export const SCREENS = {
  dashboard: { src: "numu/s0.png", w: 375, h: 1188, header: 44, footer: 106 }, // 382:14638, file "Mockups Jul 2026" (XXBfjOsG7bTiAnQDAlofvJ)
  profile: { src: "numu/s1.png", w: 375, h: 1085, header: 92, footer: 178 }, // 375:25604
  theme: { src: "numu/s2.png", w: 375, h: 1363, header: 132, footer: 114 }, // 232:13172
  proposal: { src: "numu/s3.png", w: 375, h: 1698, header: 92, footer: 34 }, // 375:46277
  goals: { src: "numu/s4.png", w: 375, h: 1053, header: 132, footer: 34 }, // 375:46605
  customise: { src: "numu/s5.png", w: 375, h: 812 }, // 375:46470
  target: { src: "numu/s6.png", w: 376, h: 812 }, // 375:46711
  initial: { src: "numu/s7.png", w: 376, h: 812 }, // 375:46826
  portfolio: { src: "numu/s8.png", w: 375, h: 1788, header: 92, footer: 34 }, // 375:46941
} satisfies Record<string, ScreenDef>;

// Story time: 0 is the moment the investor profile screen has fully arrived.
// The dashboard opening runs before it, in negative time.
export const INTRO = 5.6; // seconds of dashboard before the profile screen
export const END = 42.6; // story time of the last frame
export const DURATION = INTRO + END; // seconds
export const FPS = 60;

// Key moments, in seconds. Each tap presses 0.25 s before the transition
// that follows it and lifts 0.1 s before it starts.
export const T = {
  // 0 Wealth dashboard (opening)
  dashChart: [-5.35, -4.3],
  dashScroll: [-3.5, -2.6],
  addPress: -0.6,
  push01: [-0.35, 0],
  // 1 Investor profile
  gauge: [0.2, 1.15],
  profileChart: [0.6, 1.5],
  startPress: 2.55,
  push12: [2.8, 3.15],
  // 2 Theme
  techPress: 4.55,
  themeContinuePress: 5.55,
  push23: [5.8, 6.15],
  // 3 Proposal
  scroll3a: [7.4, 8.3],
  growthChart: [8.3, 9.2],
  scroll3b: [9.6, 10.5],
  allocBar: [10.5, 11.1],
  proposalContinuePress: 11.95,
  push34: [12.2, 12.55],
  // 4 Goals
  scroll4: [13.7, 14.4],
  holidaysPress: 14.75,
  sheetUp: [15.0, 15.4],
  // 5 Customise
  iconPulse: [15.75, 16.25],
  savePress: 17.15,
  push56: [17.4, 17.75],
  // 6 Target amount
  targetKeys: [18.6, 18.92, 19.24, 19.56, 19.88],
  targetContinuePress: 21.25,
  push67: [21.5, 21.85],
  // 7 Initial amount
  initialKeys: [22.7, 23.02, 23.34],
  initialContinuePress: 24.65,
  sheetDown: [24.9, 25.4],
  // 8 Portfolio
  valueCount: [25.45, 26.65],
  progressFill: [25.65, 26.75],
  returnChart: [25.6, 26.7],
  scroll8a: [27.8, 28.8],
  txStagger: 28.25,
  scroll8b: [30.0, 31.0],
  donut: [30.35, 31.3],
  // Back to the top of the overview, then home to the dashboard
  scrollTop: [32.9, 34.3],
  backPress: 35.0,
  pop80: [35.25, 35.65],
  // 0 Wealth dashboard (ending): the new portfolio joins the others
  dashCount2: [35.85, 36.95],
  dashScroll2: [37.5, 38.4],
  insert: [38.55, 39.15],
  insertScroll: [38.55, 39.3],
  ring: [39.0, 39.8],
} as const;

export const SCROLL = {
  proposalChart: 320,
  proposalEnd: 886, // max
  goals: 140,
  portfolioTx: 750,
  portfolioEnd: 976, // max
  dashboard: 376, // max with three portfolios
  dashboardEnd: 489, // max with four
};

// Wealth figures. The opening total is the sum of the three existing
// portfolios; the all-time return keeps the design's +100 %. At the end the
// Holidays portfolio adds its value (€9,750.00) and return (€500.24).
export const WEALTH = {
  before: 10250.24 + 5520.25 + 2120.3, // 17,890.79
  changeBefore: (10250.24 + 5520.25 + 2120.3) / 2, // +100 %
  holidays: 9750,
  holidaysChange: 500.24,
};

// Keypad keys on screens 6 and 7 (viewport = image coordinates).
export const KEYS = {
  "1": { x: 6, y: 527, w: 117, h: 46 },
  "6": { x: 252, y: 580, w: 117, h: 46 },
  "0": { x: 129, y: 688, w: 117, h: 46 },
};
const keyCentre = (k: keyof typeof KEYS) => ({ x: KEYS[k].x + KEYS[k].w / 2, y: KEYS[k].y + KEYS[k].h / 2 + 2 });

export const TARGET_DIGITS = ["1", "0", "0", "0", "0"] as const;
export const TARGET_STEPS = ["€0", "€1", "€10", "€100", "€1,000", "€10,000"];
export const INITIAL_DIGITS = ["6", "0", "0"] as const;
export const INITIAL_STEPS = ["€0", "€6", "€60", "€600"];

export const TAPS: Tap[] = [
  { at: T.addPress, x: 98, y: 642 - SCROLL.dashboard },
  { at: T.startPress, x: 190, y: 674 },
  { at: T.techPress, x: 205, y: 380 },
  { at: T.themeContinuePress, x: 192, y: 738 },
  { at: T.proposalContinuePress, x: 190, y: 1624 - SCROLL.proposalEnd },
  { at: T.holidaysPress, x: 180, y: 860 - SCROLL.goals },
  { at: T.savePress, x: 188, y: 738 },
  ...TARGET_DIGITS.map((k, i) => ({ at: T.targetKeys[i], dur: 0.1, ...keyCentre(k) })),
  { at: T.targetContinuePress, x: 190, y: 481 },
  ...INITIAL_DIGITS.map((k, i) => ({ at: T.initialKeys[i], dur: 0.1, ...keyCentre(k) })),
  { at: T.initialContinuePress, x: 190, y: 481 },
  { at: T.backPress, x: 33, y: 68 },
];

export const SWIPES: Swipe[] = [
  { from: T.dashScroll[0], to: T.dashScroll[1], x: 205, y0: 600, y1: 260 },
  { from: T.scroll3a[0], to: T.scroll3a[1], x: 205, y0: 620, y1: 300 },
  { from: T.scroll3b[0], to: T.scroll3b[1], x: 205, y0: 660, y1: 260 },
  { from: T.scroll4[0], to: T.scroll4[1], x: 205, y0: 600, y1: 470 },
  { from: T.scroll8a[0], to: T.scroll8a[1], x: 205, y0: 660, y1: 270 },
  { from: T.scroll8b[0], to: T.scroll8b[1], x: 205, y0: 620, y1: 330 },
  { from: T.scrollTop[0], to: T.scrollTop[1], x: 205, y0: 250, y1: 660 },
  { from: T.dashScroll2[0], to: T.dashScroll2[1], x: 205, y0: 600, y1: 260 },
];

// Camera: zoom 1 = whole screen. Focus points are in screen points.
const C = (t: number, zoom: number, fx = 187.5, fy = 406): CameraKey => ({ t, zoom, fx, fy });
export const CAMERA: CameraKey[] = [
  C(-INTRO, 1.12, 187.5, 250), // opening: ease out from the total wealth
  C(-4.0, 1, 187.5, 250),
  C(-2.3, 1, 98, 642 - SCROLL.dashboard),
  C(-1.7, 1.3, 98, 642 - SCROLL.dashboard), // Add Portfolio button
  C(-0.45, 1.3, 98, 642 - SCROLL.dashboard),
  C(0.2, 1, 187.5, 300),
  C(0.9, 1.2, 187.5, 300), // investor profile result card
  C(1.4, 1.2, 187.5, 300),
  C(2.0, 1, 187.5, 300),
  C(4.35, 1, 200, 378),
  C(4.95, 1.3, 200, 378), // Technology tile
  C(5.0, 1.3, 200, 378),
  C(5.5, 1, 200, 378),
  C(8.2, 1, 187.5, 350),
  C(8.8, 1.25, 187.5, 350), // growth chart
  C(9.5, 1.25, 187.5, 350),
  C(10.1, 1, 187.5, 350),
  C(15.5, 1, 187.5, 356),
  C(16.1, 1.3, 187.5, 356), // name field and icon grid
  C(16.75, 1.3, 187.5, 356),
  C(17.25, 1, 187.5, 356),
  C(17.85, 1, 187.5, 460),
  C(18.45, 1.25, 187.5, 460), // target amount and keypad
  C(20.1, 1.25, 187.5, 460),
  C(20.7, 1, 187.5, 460),
  C(21.95, 1, 187.5, 460),
  C(22.55, 1.25, 187.5, 460), // initial amount and keypad
  C(23.6, 1.25, 187.5, 460),
  C(24.2, 1, 187.5, 460),
  C(25.6, 1, 187.5, 230),
  C(26.2, 1.25, 187.5, 230), // portfolio header, value and progress
  C(27.0, 1.25, 187.5, 230),
  C(27.6, 1, 187.5, 230),
  C(T.pop80[1], 1, 187.5, 200),
  C(36.1, 1.2, 187.5, 200), // total wealth grows by the new portfolio
  C(37.0, 1.2, 187.5, 200),
  C(37.5, 1, 187.5, 200),
  C(END, 1, 187.5, 200),
];
