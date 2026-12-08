import { ScreenDef } from "../../engine/Screen";
import { CameraKey } from "../../engine/Stage";
import { Swipe, Tap } from "../../engine/Touch";

// Ondal: a partial loan repayment with a newly added debit card.
// Screens are 3x Figma exports of section 418:46563 ("ondal") in file
// "Mockups Jul 2026" (XXBfjOsG7bTiAnQDAlofvJ); the file is never edited.
// The passcode frame (418:44764) is exported whole for reference and its
// drawer (418:44558) on its own, so the drawer animates over its base
// (418:44184, the card list with the new card selected). The loading
// spinner (418:44144, at 128, 347) turns in place, cut from the loading screen.
// All coordinates are in points on the 375 x 812 screen.

export const SCREENS = {
  home: { src: "ondal/s01-home.png", w: 375, h: 812 }, // 418:44906
  money: { src: "ondal/s02-money.png", w: 375, h: 812 }, // 418:45336 (iOS sheet over Home)
  gbp: { src: "ondal/s03-gbp.png", w: 375, h: 812 }, // 418:45538
  loan: { src: "ondal/s04-loan.png", w: 375, h: 812 }, // 416:43045
  repay100: { src: "ondal/s05-repay-100.png", w: 375, h: 816 }, // 418:45751 (iOS sheet over My Loan)
  repay50: { src: "ondal/s06-repay-50.png", w: 375, h: 816 }, // 418:45754
  method: { src: "ondal/s07-method.png", w: 375, h: 812 }, // 418:43581
  cards: { src: "ondal/s08-cards.png", w: 375, h: 812 }, // 418:43545
  cardEmpty: { src: "ondal/s09-card-empty.png", w: 375, h: 812 }, // 418:43503
  cardFilled: { src: "ondal/s10-card-filled.png", w: 375, h: 812 }, // 418:46024
  cardsNew: { src: "ondal/s11-cards-new.png", w: 375, h: 812 }, // 418:44184
  pinDrawer: { src: "ondal/s12-pin-drawer.png", w: 375, h: 537 }, // 418:44558, at y 275 over a 20% black scrim
  loading: { src: "ondal/s13-loading.png", w: 375, h: 812 }, // 418:44140
  loanAfter: { src: "ondal/s14-loan-after.png", w: 375, h: 812 }, // 418:44346
  success: { src: "ondal/s14-success.png", w: 375, h: 812 }, // 421:46731 (reference: dialogue over My Loan)
  successDialog: { src: "ondal/s14-success-dialog.png", w: 375, h: 271 }, // 421:46922, at y 541 over a 20% black scrim
  homeAfter: { src: "ondal/s15-home-after.png", w: 375, h: 812 }, // 418:46127 (identical to 418:44906)
} satisfies Record<string, ScreenDef>;

export const END = 43.9; // seconds
export const DURATION = END;
export const FPS = 60;

// Key moments, in seconds. A tap presses at the given time; what it triggers
// starts 0.25 s later.
export const T = {
  // 01 Home
  moneyPress: 2.45,
  // 02 My Money (iOS sheet)
  sheetUp: [2.7, 3.2],
  // Entrances: on a push or a sheet, the content rises in one item after
  // another while the screen slides, settling as it lands.
  tilesIn: 2.72, // the balance tiles rise in, one after another
  gbpPress: 5.05,
  // 03 GBP wallet (the sheet grows into the full-screen wallet)
  toGbp: [5.3, 5.85],
  gbpIn: 5.3,
  loansTabPress: 7.5,
  tabToLoan: [7.75, 7.93],
  // 04 My Loan
  loanIn: 7.85,
  repayPress: 10.45,
  // 05 Repayment amount, 100 % (iOS sheet)
  repayUp: [10.7, 11.2],
  // 06 50 %: the signature interaction, camera still
  halfPress: 12.8,
  chipSwitch: [12.95, 13.2], // 100 % -> 50 %, and 256 -> 128 GBP crossfades with it (v2)
  continuePress: 15.3,
  // 07 Payment method (the sheet grows into the full-screen picker)
  toMethod: [15.55, 16.1],
  methodIn: 15.55,
  debitPress: 18.0,
  // 08 Select a card
  push78: [18.25, 18.75],
  cardsIn: 18.22,
  addCardPress: 19.85,
  // 09 Add card details, empty
  push89: [20.1, 20.6],
  fieldsIn: 20.08,
  // 10 Add card details, completed (fictional card from the design)
  numberPress: 21.15,
  numberGroups: [21.55, 21.8, 22.05, 22.3],
  expiryPress: 22.65,
  expiryParts: [23.0, 23.2],
  cvcPress: 23.45,
  cvcDigits: [23.8, 23.93, 24.06],
  formValid: 24.2, // Continue turns active
  addContinuePress: 24.75,
  // 11 Back on Select a card, the new card slides into the list
  pop1011: [25.0, 25.5],
  insertCard: [25.6, 26.15],
  selectNew: 26.3,
  cardsContinuePress: 27.15,
  // 12 Security passcode
  pinUp: [27.4, 27.85],
  pinKeys: [28.3, 28.65, 29.0, 29.35],
  // the fourth digit confirms on its own (no button in the design)
  pinDown: [29.75, 30.15],
  // 13 Processing payment
  loadingIn: [29.8, 30.15],
  loadingOut: [31.2, 31.5],
  // 13b Repayment successful (421:46731): the dialogue rises over My Loan
  successUp: [31.45, 31.93],
  iconPop: [31.75, 32.15],
  okPress: 33.4,
  successDown: [33.65, 34.0],
  // 14 My Loan, updated once the dialogue is dismissed
  balanceCount: [34.3, 35.4], // 256 -> 128 GBP
  instalments: [34.85, 35.75],
  homeTabPress: 37.0,
  tabToHome: [37.25, 37.43],
  // 15 Home, the repayment arrives in Activity
  insertRow: [38.15, 38.75],
  // then a stable hold on the final screen (camera back at 1 by 40.6)
} as const;

// ---------------------------------------------------------------------------
// Money. The designs agree on the core figures, so the video keeps them:
//
//   Total borrowed 200 GBP + interest 56 = 256 GBP total to repay
//   ("You currently owe £256" on the repayment screen)
//   50 % of 256 GBP = 128 GBP repayment ("Amount to pay: 128 GBP")
//   256 - 128 = 128 GBP total to repay afterwards (418:44346)
//
// Added or changed by the video (README "Ondal"):
//
// | Where                        | Design                       | Video                                   |
// | ---------------------------- | ---------------------------- | --------------------------------------- |
// | Home after (418:46127)       | same as the first Home       | + Loan repayment (72 pt row), -128.00 GBP, 14:20 • Monzo ****2456, top of Tuesday, Feb 13 |
// | My Loan after: Instalment 01 | 49.6 GBP                     | 0 GBP (covered by the repayment)        |
// | My Loan after: Instalment 02 | 206.4 GBP                    | 128 GBP (49.6 + 206.4 - 128)            |
//
// The GBP wallet (1,250.52) does not change: the repayment is paid with the
// newly added debit card, not from the wallet.
// ---------------------------------------------------------------------------
export const OWED_BEFORE = 256;
export const REPAY = 128; // 50 %
export const OWED_AFTER = OWED_BEFORE - REPAY;
export const INSTALMENT_1 = { before: 49.6, after: 0 };
export const INSTALMENT_2 = { before: 206.4, after: OWED_AFTER };
/** Whether the instalment rows follow the repayment (see README; Moises's call). */
export const UPDATE_INSTALMENTS = true;

export const PIN_DIGITS = ["2", "5", "8", "0"] as const;

// iOS number pad in the passcode drawer (viewport coordinates).
export const pinKey = (k: string) => {
  const col = [6, 128.7, 251.3];
  const row = [527, 580, 633, 686];
  const n = Number(k);
  const [c, r] = n === 0 ? [1, 3] : [(n - 1) % 3, Math.floor((n - 1) / 3)];
  return { x: col[c], y: row[r], w: 117.7, h: 46 };
};
const centre = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 + 2 });

export const TAPS: Tap[] = [
  { at: T.moneyPress, x: 230, y: 160 },
  { at: T.gbpPress, x: 200, y: 226 },
  { at: T.loansTabPress, x: 259, y: 738 },
  { at: T.repayPress, x: 187.5, y: 305 },
  { at: T.halfPress, x: 162, y: 305 },
  { at: T.continuePress, x: 187.5, y: 485 },
  { at: T.debitPress, x: 200, y: 290 },
  { at: T.addCardPress, x: 112, y: 448 },
  { at: T.numberPress, x: 200, y: 264 },
  { at: T.expiryPress, x: 110, y: 192 },
  { at: T.cvcPress, x: 280, y: 192 },
  { at: T.addContinuePress, x: 187.5, y: 738 },
  { at: T.cardsContinuePress, x: 187.5, y: 738 },
  ...PIN_DIGITS.map((k, i) => ({ at: T.pinKeys[i], dur: 0.1, ...centre(pinKey(k)) })),
  { at: T.okPress, x: 187.5, y: 738 },
  { at: T.homeTabPress, x: 44, y: 738 },
];

export const SWIPES: Swipe[] = [];

// Camera: zoom 1 = the whole phone. Two held moves in all, never during the
// 50 % interaction: (1) the card details while they fill in, (2) Activity
// while the repayment arrives, back out before the final hold.
const C = (t: number, zoom: number, fx = 187.5, fy = 406): CameraKey => ({ t, zoom, fx, fy });
export const CAMERA: CameraKey[] = [
  C(0, 1),
  C(20.7, 1, 187.5, 300),
  C(21.35, 1.16, 187.5, 300), // card details, held while the fields fill
  C(24.45, 1.16, 187.5, 300),
  C(25.1, 1, 187.5, 406),
  C(37.6, 1, 187.5, 560),
  C(38.25, 1.12, 187.5, 560), // Activity and the new row
  C(39.9, 1.12, 187.5, 560),
  C(40.6, 1, 187.5, 406), // balanced view for the final hold
  C(END, 1, 187.5, 406),
];
