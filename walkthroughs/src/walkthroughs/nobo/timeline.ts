import { ScreenDef } from "../../engine/Screen";
import { CameraKey } from "../../engine/Stage";
import { Swipe, Tap } from "../../engine/Touch";

// Nobo Finance: sending crypto to a friend.
// Screens are 3x Figma exports of section 392:10144 ("Sending cryto to a friend")
// in file "Mockups Jul 2026" (XXBfjOsG7bTiAnQDAlofvJ); the file is never edited.
// The two composite frames (391:11595 PIN, 392:10064 permission) are exported
// as their parts, so the drawer and the dialogue animate over their base screen.
// All coordinates are in points on the 375 x 812 screen.

export const SCREENS = {
  fiat: { src: "nobo/s01-fiat.png", w: 375, h: 812 }, // 391:15904
  // 375 x 1592: shown in the 375 x 812 viewport, header (status bar, avatar,
  // search) and bottom navigation pinned, everything between scrolls.
  crypto: { src: "nobo/s02-crypto.png", w: 375, h: 1592, header: 116, footer: 106 }, // 391:11601
  asset: { src: "nobo/s03-asset.png", w: 375, h: 812 }, // 391:11591
  method: { src: "nobo/s04-method.png", w: 375, h: 812 }, // 392:9949 (= 392:10065, the permission frame's base)
  dialogue: { src: "nobo/s05-dialogue.png", w: 375, h: 478 }, // 392:10029, at y 334 over a 30% black scrim
  contacts: { src: "nobo/s06-contacts.png", w: 375, h: 812 }, // 391:11582
  contactPicked: { src: "nobo/s07-contact-selected.png", w: 375, h: 812 }, // 391:11583
  amount: { src: "nobo/s08-amount.png", w: 375, h: 812 }, // 391:11593
  review: { src: "nobo/s09-review.png", w: 375, h: 812 }, // 391:11600 (= 391:11596, the PIN frame's base)
  pin: { src: "nobo/s10-pin-drawer.png", w: 375, h: 601 }, // 391:11598, at y 211 over a 30% black scrim
  success: { src: "nobo/s11-success.png", w: 375, h: 812 }, // 391:11599
  cryptoAfter: { src: "nobo/s12-crypto-after.png", w: 375, h: 1592, header: 116, footer: 106 }, // 392:9630
} satisfies Record<string, ScreenDef>;

export const END = 42.1; // seconds
export const DURATION = END;
export const FPS = 60;

// Key moments, in seconds. A tap presses at the given time; what it triggers
// starts 0.25 s later.
export const T = {
  // 01 Fiat banking dashboard
  cryptoTabPress: 2.3,
  tabSwitch: [2.5, 2.8],
  // 02 Crypto dashboard
  chartDraw: [3.0, 4.7],
  sendPress: 6.3,
  sheetUp: [6.55, 7.05],
  // 03 Select asset to send
  usdcPress: 7.9,
  assetConfirmPress: 9.0,
  push34: [9.25, 9.7],
  // 04 Send to: recipient method
  findPress: 10.9,
  dialogUp: [11.15, 11.6],
  // 05 Contacts permission
  okPress: 13.4,
  dialogDown: [13.65, 14.0],
  push56: [13.85, 14.35],
  // 06-07 Contacts, recipient selected
  adammaPress: 15.6,
  contactConfirmPress: 16.8,
  push78: [17.05, 17.55],
  // 08 Send crypto: amount entry
  keys: [18.6, 19.25, 19.9],
  nextPress: 21.3,
  push89: [21.55, 22.1],
  // 09 Review (read without any camera movement)
  reviewConfirmPress: 25.4,
  // 10 Security PIN
  pinUp: [25.65, 26.05],
  pinKeys: [26.7, 27.05, 27.4, 27.75],
  pinNextPress: 28.6,
  // 11 Transaction successful
  greenIn: [28.85, 29.2],
  successUp: [29.15, 29.6],
  iconPop: [29.5, 29.95],
  successOkPress: 31.9,
  successDown: [32.15, 32.55],
  greenOut: [32.45, 32.85],
  // 12 Back on the crypto dashboard
  balanceCount: [33.1, 34.0], // total crypto, at the top
  scrollDown: [34.4, 35.4],
  usdcCount: [35.55, 36.35], // the USDC wallet card
  insertRow: [35.9, 36.45], // the send arrives at the top of today's history
  scrollUp: [38.0, 39.1],
  // then a 3 s hold on the final screen
} as const;

// ---------------------------------------------------------------------------
// Money. The mockups use placeholder figures that disagree between screens.
// The video keeps the crypto dashboard (shown at the start and at the end) and
// the review as the source of truth, and makes the others follow them. Only
// the rate and the fee the designs show are used (README "Nobo Finance").
//
// | Where                              | Design            | Video                  |
// | ---------------------------------- | ----------------- | ---------------------- |
// | Select asset: USDT available       | £2,500.00         | £2,800.00 (wallet card)|
// | Select asset: USDC available       | £10,250.24        | £2,450.00 (wallet card)|
// | Select asset: DAI available        | £1,750.00         | £2,100.00 (wallet card)|
// | Select asset: ADA available        | £2,500.00         | £8,400.00 (rest of the £15,750.00 total) |
// | Send crypto: USDC available        | £10,000.00        | £2,450.00              |
// | Send crypto: £100.00 in USDC       | ~126.45 USDC      | ~126.58 USDC (£100 / £0.79, the review's rate) |
// | Review, success message            | USDC 126.58 …     | unchanged              |
// | Dashboard after: total crypto      | £15,750.00        | £15,650.00             |
// | Dashboard after: USDC wallet       | £2,450.00         | £2,350.00              |
// | History                            | (none)            | + Send, USD Coin (USDC), -£100.00 |
// ---------------------------------------------------------------------------
export const RATE_GBP = 0.79; // £ per USDC, "at £ 0.79" on the review
export const SEND_GBP = 100; // "Total amount to send": what leaves the wallet, fee included
export const TOTAL_BEFORE = 15750;
export const TOTAL_AFTER = TOTAL_BEFORE - SEND_GBP; // 15,650.00
export const USDC_BEFORE = 2450;
export const USDC_AFTER = USDC_BEFORE - SEND_GBP; // 2,350.00
export const AVAILABLE = { USDT: 2800, USDC: USDC_BEFORE, DAI: 2100, ADA: TOTAL_BEFORE - 2800 - USDC_BEFORE - 2100 };
/** "~x USDC" under the amount: GBP typed / rate, to 2 decimals. */
export const usdcFor = (gbp: number) => Math.round((gbp / RATE_GBP) * 100) / 100;

/** Pounds typed after each key press: £0.00 (initial), £1.00, £10.00, £100.00. */
export const KEY_DIGITS = ["1", "0", "0"] as const;
export const PIN_DIGITS = ["2", "5", "8", "0"] as const;

// iOS number pad (viewport coordinates). The send screen's keyboard and the PIN
// drawer's differ by a point or so; each gets its own grid.
const keyGrid = (col: number[], row: number[], w: number, h: number) => (k: string) => {
  const n = Number(k);
  const [c, r] = n === 0 ? [1, 3] : [(n - 1) % 3, Math.floor((n - 1) / 3)];
  return { x: col[c], y: row[r], w, h };
};
export const amountKey = keyGrid([6, 129, 252], [527, 580, 634, 688], 117, 46);
export const pinKey = keyGrid([6, 128.7, 251.3], [527, 580, 633, 686], 117.7, 46);
const centre = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 + 2 });

export const TAPS: Tap[] = [
  { at: T.cryptoTabPress, x: 116, y: 736 },
  { at: T.sendPress, x: 139.5, y: 644 },
  { at: T.usdcPress, x: 331, y: 297.5 },
  { at: T.assetConfirmPress, x: 187.5, y: 739 },
  { at: T.findPress, x: 200, y: 328, dur: 0.18 },
  { at: T.okPress, x: 187.5, y: 618 },
  { at: T.adammaPress, x: 331, y: 414.5 },
  { at: T.contactConfirmPress, x: 187.5, y: 739 },
  ...KEY_DIGITS.map((k, i) => ({ at: T.keys[i], dur: 0.1, ...centre(amountKey(k)) })),
  { at: T.nextPress, x: 187.5, y: 481 },
  { at: T.reviewConfirmPress, x: 187.5, y: 738 },
  ...PIN_DIGITS.map((k, i) => ({ at: T.pinKeys[i], dur: 0.1, ...centre(pinKey(k)) })),
  { at: T.pinNextPress, x: 187.5, y: 481 },
  { at: T.successOkPress, x: 187.5, y: 682 },
];

export const SWIPES: Swipe[] = [
  { from: T.scrollDown[0], to: T.scrollDown[1], x: 250, y0: 620, y1: 300 },
  { from: T.scrollUp[0], to: T.scrollUp[1], x: 250, y0: 280, y1: 640 },
];

// Camera: zoom 1 = the whole phone. Three held moves in all, never one per tap,
// and never during the review: (1) the crypto dashboard while its chart draws,
// (2) amount entry, held unchanged through the review, out as the PIN drawer
// rises, (3) the history while the new transaction arrives.
const C = (t: number, zoom: number, fx = 187.5, fy = 406): CameraKey => ({ t, zoom, fx, fy });
export const CAMERA: CameraKey[] = [
  C(0, 1),
  C(2.9, 1, 187.5, 330),
  C(3.6, 1.12, 187.5, 330), // balance and chart
  C(5.4, 1.12, 187.5, 330),
  C(6.1, 1, 187.5, 406),
  C(17.6, 1, 187.5, 440),
  C(18.3, 1.2, 187.5, 440), // amount entry; one framing carries on through the review
  C(25.5, 1.2, 187.5, 440),
  C(26.2, 1, 187.5, 406), // out as the PIN drawer rises
  C(35.2, 1, 187.5, 380),
  C(35.8, 1.12, 187.5, 380), // the USDC wallet and the new transaction, one framing
  C(37.4, 1.12, 187.5, 380),
  C(38.1, 1, 187.5, 406), // balanced view for the way back up and the final hold
  C(END, 1, 187.5, 406),
];
