import { ScreenDef } from "../../engine/Screen";
import { CameraKey } from "../../engine/Stage";
import { Swipe, Tap } from "../../engine/Touch";

// Nobo Finance: sending crypto to a friend, then converting crypto.
// Screens are 3x Figma exports from file "Mockups Jul 2026" (XXBfjOsG7bTiAnQDAlofvJ),
// section 392:10144: "Sending cryto to a friend" and its subsection 422:47126
// ("Converto to Crypto"). The file is never edited.
// The composite frames (391:11595 and 422:47127 PIN, 392:10064 permission) are
// exported as their parts, so the drawer and the dialogue animate over their
// base screen. All coordinates are in points on the 375 x 812 screen.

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
  // 391:11598, at y 211 over a 30% black scrim. The conversion's drawer
  // (422:47130) renders identically, so both flows use this export.
  pin: { src: "nobo/s10-pin-drawer.png", w: 375, h: 601 },
  success: { src: "nobo/s11-success.png", w: 375, h: 812 }, // 391:11599
  cryptoAfter: { src: "nobo/s12-crypto-after.png", w: 375, h: 1592, header: 116, footer: 106 }, // 392:9630

  // Convert crypto (422:47126)
  from: { src: "nobo/c01-from.png", w: 375, h: 812 }, // 422:48652 (= the send flow's asset list, retitled)
  toFiat: { src: "nobo/c02-to-fiat.png", w: 375, h: 812 }, // 422:49911
  toCrypto: { src: "nobo/c03-to-crypto.png", w: 375, h: 812 }, // 422:50231
  toBtc: { src: "nobo/c04-to-btc.png", w: 375, h: 812 }, // 422:50525
  convAmount: { src: "nobo/c05-amount.png", w: 375, h: 812 }, // 422:47132
  convReview: { src: "nobo/c06-review.png", w: 375, h: 812 }, // 422:47133 (= 422:47128, the PIN frame's base)
  convSuccess: { src: "nobo/c07-success.png", w: 375, h: 812 }, // 422:47131
  coin: { src: "nobo/c08-coin.png", w: 375, h: 812 }, // 422:50934
  cryptoConverted: { src: "nobo/c09-crypto-after.png", w: 375, h: 1592, header: 116, footer: 106 }, // 422:52988
} satisfies Record<string, ScreenDef>;

/** The two coin logos of the "Confirm conversion" header (vector exports of its Coin Logo instances). */
export const COIN_SVG = { usdc: "nobo/coin-usdc.svg", btc: "nobo/coin-btc.svg" };

export const END = 57.0; // seconds
export const DURATION = END;
export const FPS = 60;

/** Review -> PIN -> success: the same steps in both transactions. */
export type TxnTimes = {
  reviewConfirmPress: number;
  pinUp: readonly [number, number];
  pinKeys: readonly number[];
  pinNextPress: number;
  greenIn: readonly [number, number];
  successUp: readonly [number, number];
  iconPop: readonly [number, number];
  successOkPress: number;
  successDown: readonly [number, number];
  greenOut: readonly [number, number];
};

// Key moments, in seconds. A tap presses at the given time; what it triggers
// starts 0.25 s later.
export const T = {
  // 01 Fiat banking dashboard
  cryptoTabPress: 1.5,
  tabSwitch: [1.7, 2.0],
  // 02 Crypto dashboard
  chartDraw: [2.1, 3.6],
  sendPress: 4.4,
  sheetUp: [4.65, 5.15],
  // 03 Select asset to send
  usdcPress: 5.8,
  assetConfirmPress: 6.55,
  push34: [6.8, 7.25],
  // 04 Send to: recipient method
  findPress: 8.0,
  dialogUp: [8.25, 8.7],
  // 05 Contacts permission
  okPress: 9.7,
  dialogDown: [9.95, 10.3],
  push56: [10.15, 10.65],
  // 06-07 Contacts, recipient selected
  adammaPress: 11.4,
  contactConfirmPress: 12.2,
  push78: [12.45, 12.95],
  // 08 Send crypto: amount entry
  keys: [13.6, 14.05, 14.5],
  nextPress: 15.3,
  push89: [15.55, 16.1],
  // 09 Review (1.6 s, no camera movement)
  reviewConfirmPress: 17.7,
  // 10 Security PIN
  pinUp: [17.95, 18.35],
  pinKeys: [18.75, 19.05, 19.35, 19.65],
  pinNextPress: 20.2,
  // 11 Transaction successful
  greenIn: [20.45, 20.8],
  successUp: [20.75, 21.2],
  iconPop: [21.1, 21.55],
  successOkPress: 22.5,
  successDown: [22.75, 23.15],
  greenOut: [23.05, 23.45],
  // 12 Back on the crypto dashboard
  balanceCount: [23.6, 24.3], // total crypto, at the top
  scrollDown: [24.5, 25.4], // to wallets + history, Convert still in view
  usdcCount: [25.5, 26.2], // the USDC wallet card
  insertRow: [25.65, 26.2], // the send arrives at the top of today's history
} as const;

export const C = {
  // 13 After 3 s of the settled dashboard (no camera move or scroll), Convert
  convertPress: 29.45,
  sheetUp: [29.7, 30.2],
  // 14 Convert from
  usdcPress: 30.85,
  fromConfirmPress: 31.6,
  pushTo: [31.85, 32.3],
  // 15-16 Convert to: fiat tab, then the Crypto tab
  cryptoChipPress: 33.05,
  chipSwitch: [33.3, 33.65],
  // 17 Bitcoin selected
  btcPress: 34.15,
  toConfirmPress: 34.9,
  pushAmount: [35.15, 35.65],
  // 18 Amount entry
  keys: [36.3, 36.75, 37.2],
  nextPress: 38,
  pushReview: [38.25, 38.8],
  // 19 Confirm conversion (1.7 s); the two coins slide together
  iconsIn: [38.5, 39.25],
  reviewConfirmPress: 40.5,
  // 20 Security PIN
  pinUp: [40.75, 41.15],
  pinKeys: [41.55, 41.85, 42.15, 42.45],
  pinNextPress: 43,
  // 21 Convert successful
  greenIn: [43.25, 43.6],
  successUp: [43.55, 44],
  iconPop: [43.9, 44.35],
  successOkPress: 45.2,
  successDown: [45.45, 45.85],
  greenOut: [45.75, 46.15], // reveals the Bitcoin screen
  // 22 Bitcoin asset screen
  coinChart: [46.2, 47.2],
  backPress: 47.8,
  popBack: [48.05, 48.5],
  // 23 Crypto dashboard, where it was left
  usdcCount: [48.7, 49.3], // USDC wallet, £2,350.00 -> £2,250.00
  walletInsert: [49.6, 50.2], // the new Bitcoin wallet slides in first
  nudge: [50.3, 51], // a short drag, so both of today's transactions fit
  insertRow: [51.1, 51.65], // the conversion arrives in today's history
  scrollUp: [52.5, 53.4],
  totalCount: [53.3, 54],
  // then a 3 s hold on the final screen
} as const;

// ---------------------------------------------------------------------------
// Money. The mockups use placeholder figures that disagree between screens.
// The video keeps the crypto dashboard (shown at the start) and the send
// review as the source of truth, and makes the others follow them. Only the
// rates and fees the designs show are used (README "Nobo Finance").
//
// Send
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
//
// Convert: £100.00 of USDC (fee included, as in the send) into Bitcoin at the
// list's price, £67,263.00. The £0.72 fee on the review is kept, so £99.28
// arrives as Bitcoin.
// | Where                              | Design            | Video                  |
// | ---------------------------------- | ----------------- | ---------------------- |
// | Convert from: available (4 rows)   | £2,500.00 …       | as the dashboard: USDT £2,800.00, USDC £2,350.00, DAI £2,100.00, ADA £8,400.00 |
// | Convert: USDC available            | £10,000.00        | £2,350.00              |
// | Convert: £100.00 in USDC           | ~126.45 USDC      | ~126.58 USDC (£0.79, as the send) |
// | Convert: Bitcoin received          | 0.001406 BTC      | 0.001476 BTC ((£100 - £0.72) / £67,263) |
// | Confirm conversion: Convert        | 126.45 USDC       | 126.58 USDC            |
// | Confirm conversion: Receive        | 0.001406 BTC      | 0.001476 BTC           |
// | Confirm conversion: Value, Fee     | £100.00, £0.72    | unchanged              |
// | Convert Successful message         | 126.45 USDC for 0.001406 BTC. | 126.58 USDC for 0.001476 BTC. |
// | Bitcoin screen: value              | £100.00           | £99.28                 |
// | Dashboard after: total crypto      | £15,750.00        | £15,649.28 (the fee is the only loss) |
// | Dashboard after: Bitcoin wallet    | £100.00           | £99.28                 |
// | Dashboard after: USDC wallet       | £2,450.00         | £2,250.00              |
// | History                            | (none)            | + Convert, Bitcoin (BTC), +£99.28 |
// ---------------------------------------------------------------------------
export const RATE_GBP = 0.79; // £ per USDC, "at £ 0.79" on the review and "Price: £0.79" in the list
export const SEND_GBP = 100; // "Total amount to send": what leaves the wallet, fee included
export const TOTAL_BEFORE = 15750;
export const TOTAL_AFTER = TOTAL_BEFORE - SEND_GBP; // 15,650.00
export const USDC_BEFORE = 2450;
export const USDC_AFTER = USDC_BEFORE - SEND_GBP; // 2,350.00
export const AVAILABLE = { USDT: 2800, USDC: USDC_BEFORE, DAI: 2100, ADA: TOTAL_BEFORE - 2800 - USDC_BEFORE - 2100 };
/** "~x USDC" under the amount: GBP typed / rate, to 2 decimals. */
export const usdcFor = (gbp: number) => Math.round((gbp / RATE_GBP) * 100) / 100;

export const BTC_PRICE = 67263; // "Price: £67,263.00" in the Convert to list
export const CONVERT_GBP = 100;
export const CONVERT_FEE = 0.72; // "Fee £0.72" on Confirm conversion
export const FEE_RATE = CONVERT_FEE / CONVERT_GBP; // 0.72 %, so the estimate follows the typed amount
export const BTC_GBP = CONVERT_GBP - CONVERT_FEE; // 99.28: the Bitcoin wallet afterwards
/** Bitcoin received for a typed GBP amount, to 6 decimals as the design shows it. */
export const btcFor = (gbp: number) => Math.round(((gbp * (1 - FEE_RATE)) / BTC_PRICE) * 1e6) / 1e6;
export const USDC_FINAL = USDC_AFTER - CONVERT_GBP; // 2,250.00
export const TOTAL_FINAL = TOTAL_AFTER - CONVERT_FEE; // 15,649.28
export const AVAILABLE_CONVERT = { ...AVAILABLE, USDC: USDC_AFTER };

/** Pounds typed after each key press: £0.00 (initial), £1.00, £10.00, £100.00. */
export const KEY_DIGITS = ["1", "0", "0"] as const;
export const PIN_DIGITS = ["2", "5", "8", "0"] as const;

// iOS number pad (viewport coordinates). The amount screens' keyboard and the
// PIN drawer's differ by a point or so; each gets its own grid. Both amount
// screens share the same keyboard.
const keyGrid = (col: number[], row: number[], w: number, h: number) => (k: string) => {
  const n = Number(k);
  const [c, r] = n === 0 ? [1, 3] : [(n - 1) % 3, Math.floor((n - 1) / 3)];
  return { x: col[c], y: row[r], w, h };
};
export const amountKey = keyGrid([6, 129, 252], [527, 580, 634, 688], 117, 46);
export const pinKey = keyGrid([6, 128.7, 251.3], [527, 580, 633, 686], 117.7, 46);
const centre = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 + 2 });

/** The dashboard stays scrolled here from the send's history to the end of the conversion. */
export const SCROLL_HISTORY = 430; // wallets, today's history and the action row all in view
export const SCROLL_HISTORY_2 = 520; // after the conversion: wallets and both of today's new rows

const txnTaps = (x: TxnTimes): Tap[] => [
  { at: x.reviewConfirmPress, x: 187.5, y: 738 },
  ...PIN_DIGITS.map((k, i) => ({ at: x.pinKeys[i], dur: 0.1, ...centre(pinKey(k)) })),
  { at: x.pinNextPress, x: 187.5, y: 481 },
  { at: x.successOkPress, x: 187.5, y: 682 },
];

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
  ...txnTaps(T),
  // Convert
  { at: C.convertPress, x: 331.5, y: 644 - SCROLL_HISTORY },
  { at: C.usdcPress, x: 331, y: 297.5 },
  { at: C.fromConfirmPress, x: 187.5, y: 739 },
  { at: C.cryptoChipPress, x: 166.5, y: 202.5 },
  { at: C.btcPress, x: 331, y: 578.5 },
  { at: C.toConfirmPress, x: 187.5, y: 739 },
  ...KEY_DIGITS.map((k, i) => ({ at: C.keys[i], dur: 0.1, ...centre(amountKey(k)) })),
  { at: C.nextPress, x: 187.5, y: 481 },
  ...txnTaps(C),
  { at: C.backPress, x: 32, y: 76 },
];

export const SWIPES: Swipe[] = [
  { from: T.scrollDown[0], to: T.scrollDown[1], x: 250, y0: 600, y1: 300 },
  { from: C.nudge[0], to: C.nudge[1], x: 250, y0: 560, y1: 470 },
  { from: C.scrollUp[0], to: C.scrollUp[1], x: 250, y0: 280, y1: 600 },
];

// Camera: zoom 1 = the whole phone. Three held moves in all, never one per tap:
// (1) the crypto dashboard while its chart draws, (2) the send's amount entry,
// held unchanged through its review, out as the PIN drawer rises, (3) the same
// framing for the conversion's amount entry and review.
const Ck = (t: number, zoom: number, fx = 187.5, fy = 406): CameraKey => ({ t, zoom, fx, fy });
export const CAMERA: CameraKey[] = [
  Ck(0, 1),
  Ck(2.0, 1, 187.5, 330),
  Ck(2.7, 1.12, 187.5, 330), // balance and chart
  Ck(3.6, 1.12, 187.5, 330),
  Ck(4.2, 1, 187.5, 406),
  Ck(12.9, 1, 187.5, 440),
  Ck(13.5, 1.2, 187.5, 440), // amount entry; one framing carries on through the review
  Ck(17.8, 1.2, 187.5, 440),
  Ck(18.5, 1, 187.5, 406), // out as the PIN drawer rises
  Ck(35.55, 1, 187.5, 440),
  Ck(36.15, 1.2, 187.5, 440), // the conversion's amount entry and review, same framing
  Ck(40.6, 1.2, 187.5, 440),
  Ck(41.3, 1, 187.5, 406),
  Ck(END, 1, 187.5, 406),
];
