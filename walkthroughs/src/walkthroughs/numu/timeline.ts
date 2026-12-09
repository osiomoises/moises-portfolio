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
// v4: the profile scrolls to its end before Start investing, and the theme
// list scrolls through every theme and back to Technology (both added; the
// rest of the story keeps its v3 rhythm, 5.95 s later).
export const INTRO = 5.6; // seconds of dashboard before the profile screen
export const END = 48.55; // story time of the last frame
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
  // 1 Investor profile: the gauge draws, then one scroll to the end of the
  // screen; the return chart draws as it comes into view, then a beat to read
  // Risk Level and the validity note above the pinned buttons
  gauge: [0.2, 1.15],
  profileScroll: [1.35, 2.55],
  profileChart: [1.7, 2.7],
  startPress: 3.9,
  push12: [4.15, 4.5],
  // 2 Theme: one even glide down through all nine themes, a beat on the last,
  // one glide back up to Technology; Continue stays pinned
  themeScrollDown: [5.2, 7.6],
  themeScrollUp: [8.2, 10.0],
  techPress: 10.5,
  themeContinuePress: 11.5,
  push23: [11.75, 12.1],
  // 3 Proposal
  scroll3a: [13.35, 14.25],
  growthChart: [14.25, 15.15],
  scroll3b: [15.55, 16.45],
  allocBar: [16.45, 17.05],
  proposalContinuePress: 17.9,
  push34: [18.15, 18.5],
  // 4 Goals
  scroll4: [19.65, 20.35],
  holidaysPress: 20.7,
  sheetUp: [20.95, 21.35],
  // 5 Customise
  iconPulse: [21.7, 22.2],
  savePress: 23.1,
  push56: [23.35, 23.7],
  // 6 Target amount
  targetKeys: [24.55, 24.87, 25.19, 25.51, 25.83],
  targetContinuePress: 27.2,
  push67: [27.45, 27.8],
  // 7 Initial amount
  initialKeys: [28.65, 28.97, 29.29],
  initialContinuePress: 30.6,
  sheetDown: [30.85, 31.35],
  // 8 Portfolio
  valueCount: [31.4, 32.6],
  progressFill: [31.6, 32.7],
  returnChart: [31.55, 32.65],
  scroll8a: [33.75, 34.75],
  txStagger: 34.2,
  scroll8b: [35.95, 36.95],
  donut: [36.3, 37.25],
  // Back to the top of the overview, then home to the dashboard
  scrollTop: [38.85, 40.25],
  backPress: 40.95,
  pop80: [41.2, 41.6],
  // 0 Wealth dashboard (ending): the new portfolio joins the others
  dashCount2: [41.8, 42.9],
  dashScroll2: [43.45, 44.35],
  insert: [44.5, 45.1],
  insertScroll: [44.5, 45.25],
  ring: [44.95, 45.75],
} as const;

export const SCROLL = {
  profileEnd: 273, // max: the validity note sits just above the pinned buttons
  themeEnd: 551, // max: the last theme (AI) above the pinned Continue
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
  { from: T.profileScroll[0], to: T.profileScroll[1], x: 205, y0: 560, y1: 300 },
  // the finger drags for the first part of each glide; the list coasts on
  { from: T.themeScrollDown[0], to: T.themeScrollDown[1], x: 250, y0: 640, y1: 300 },
  { from: T.themeScrollUp[0], to: T.themeScrollUp[1], x: 250, y0: 250, y1: 590 },
  { from: T.scroll3a[0], to: T.scroll3a[1], x: 205, y0: 620, y1: 300 },
  { from: T.scroll3b[0], to: T.scroll3b[1], x: 205, y0: 660, y1: 260 },
  { from: T.scroll4[0], to: T.scroll4[1], x: 205, y0: 600, y1: 470 },
  { from: T.scroll8a[0], to: T.scroll8a[1], x: 205, y0: 660, y1: 270 },
  { from: T.scroll8b[0], to: T.scroll8b[1], x: 205, y0: 620, y1: 330 },
  { from: T.scrollTop[0], to: T.scrollTop[1], x: 205, y0: 250, y1: 660 },
  { from: T.dashScroll2[0], to: T.dashScroll2[1], x: 205, y0: 600, y1: 260 },
];

// Camera: zoom 1 = whole screen. Focus points are in screen points.
// v4 follows the later walkthroughs: the phone stays whole and still, with two
// held moves in all: (1) the amount entry, one zoom held across the target and
// initial amounts while they are typed; (2) the total wealth on the dashboard
// as the new portfolio is added to it. Scrolls, charts and taps play on the
// whole phone.
const C = (t: number, zoom: number, fx = 187.5, fy = 406): CameraKey => ({ t, zoom, fx, fy });
export const CAMERA: CameraKey[] = [
  C(-INTRO, 1),
  C(T.push56[1] + 0.1, 1, 187.5, 460),
  C(T.push56[1] + 0.7, 1.2, 187.5, 460), // target amount and keypad
  C(T.initialKeys[2] + 0.66, 1.2, 187.5, 460), // held through the initial amount
  C(T.initialContinuePress - 0.1, 1, 187.5, 460),
  C(T.pop80[1], 1, 187.5, 200),
  C(T.pop80[1] + 0.45, 1.15, 187.5, 200), // total wealth grows by the new portfolio
  C(T.dashCount2[1] + 0.05, 1.15, 187.5, 200),
  C(T.dashCount2[1] + 0.55, 1, 187.5, 200),
  C(END, 1, 187.5, 200),
];
