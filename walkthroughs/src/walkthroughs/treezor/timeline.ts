import { ScreenDef } from "../../engine/Screen";
import { CursorMove, } from "../../engine/Cursor";
import { DeskCam, deskCam } from "../../engine/Desktop";

// Treezor: a B2B finance platform on desktop, in three connected workflows:
// accounts, expense reporting, and purchase approval -> card issuing -> cards.
// Screens are exports of section 433:123318 ("Treezor") in Figma file
// "Mockups Jul 2026" (XXBfjOsG7bTiAnQDAlofvJ); the file is never edited.
// Full screens are 1440 x 900 pt exported at 2x; the 480 pt expense drawers
// (separate frames in Figma) at 3x. All coordinates are screen points; drawer
// panels use their own 480 pt wide coordinates.

const d = (src: string, w: number, h: number) => ({ src: `treezor/${src}`, w, h });
export const SCREENS = {
  // 01 Accounts (433:110979)
  accounts: d("a01-accounts.png", 1440, 900), // 433:109901
  mainAccount: d("a02-main-account.png", 1446, 900), // 432:104795 (6 pt wider frame; the extra edge is off screen)
  // 02 Expenses (433:110978)
  expSubmitted: d("e01-expenses.png", 1440, 900), // 432:97586, filter "Submitted"
  expAll: d("e02-expenses.png", 1440, 900), // 433:110481, filter "All Reports"
  newExpense: d("e03-frame.png", 1440, 900), // 432:98078, drawer: Create a Report / manual Draft / Scan a Receipt
  picker: d("e04-frame.png", 1440, 900), // 432:98967, document selection window
  reading: d("e05-frame.png", 1440, 900), // 432:99373, drawer: Reading data…
  form1: d("d01-new-expense.png", 480, 1158), // 432:100108, extracted data (merchant UberEats)
  form2: d("d02-new-expense.png", 480, 1158), // 432:100425 (same, merchant "[Merchant name]"; not used)
  report1: d("d03-select-report.png", 480, 900), // 432:100754
  report2: d("d04-select-report.png", 480, 900), // 432:100755, (Business Trip) selected
  form3: d("d05-new-expense.png", 480, 1158), // 432:101100, report chosen
  category1: d("d06-select-category.png", 480, 900), // 432:101257
  category2: d("d07-select-category.png", 480, 900), // 432:101258, Food & Restaurants selected
  form4: d("d08-new-expense.png", 480, 1158), // 432:101616, category chosen, "Add to report" active
  form5: d("d09-new-expense.png", 480, 1172), // 432:101796, comment posted
  report: d("e06-report.png", 1440, 900), // 432:100572, Report (Business Trip)
  reportSent: d("e07-success.png", 1440, 900), // 433:111105
  expAfter: d("e08-expenses-after.png", 1440, 900), // 433:107403
  // 03 Procurement (433:111763)
  purchases: d("p01-procurement.png", 1439, 900), // 425:86075
  request: d("p02-purchase-request.png", 1440, 900), // 433:110980
  approve: d("p03-approve-modal.png", 1440, 900), // 425:85783
  // 04 Card ordering (433:116247)
  orderPhysical: d("o01-physical.png", 1440, 1318), // 433:114916
  orderRecurrent: d("o02-virtual-recurrent.png", 1440, 1311), // 433:115129
  orderOneTime: d("o03-virtual-onetime.png", 1440, 1328), // 433:115378
  linked1: d("o04-linked-to.png", 1439, 900), // 427:87065
  linked2: d("o05-frame.png", 1439, 900), // 433:115843, Office selected
  cardIssued: d("o06-success.png", 1440, 900), // 427:87655
  // 05 Card management (433:123317)
  cards: d("c01-cards.png", 1440, 900), // 433:120340
  cardsNew: d("c02-cards.png", 1440, 900), // 433:119733 (identical to 433:122132)
  virtualCard: d("c03-cards.png", 1440, 900), // 433:119123, virtual card drawer
  physicalCard: d("c05-cards.png", 1440, 900), // 433:121106, physical card drawer
} satisfies Record<string, ScreenDef>;

export const END = 77.3; // v3: +1.3 s for the Card type menu
export const DURATION = END;
export const FPS = 60;

// Key moments in seconds. A click lands at the given time; what it triggers
// starts about 0.2 s later.
export const T = {
  // 01 Accounts
  cursorIn: 0.45,
  mainClick: 2.15,
  toMain: 2.35,
  expensesNavClick: 5.85,
  // 02 Expenses
  toExpenses: 6.05,
  allReportsClick: 8.85,
  toAll: 9.0,
  newExpenseClick: 10.55,
  drawerIn: [10.75, 11.25],
  scanClick: 12.4,
  pickerIn: [12.6, 12.95],
  uploadClick: 14.75,
  pickerOut: [14.95, 15.2],
  readingIn: [15.0, 15.45],
  formIn: [17.1, 17.45], // reading -> extracted form
  extract: 17.45, // values appear one after another
  reportFieldClick: 20.05,
  toReportPicker: [20.25, 20.63],
  businessTripClick: 21.5,
  reportConfirmClick: 22.75,
  backFromReport: [22.95, 23.33],
  categoryFieldClick: 24.35,
  toCategoryPicker: [24.55, 24.93],
  foodClick: 25.8,
  categoryConfirmClick: 27.05,
  backFromCategory: [27.25, 27.63],
  formScroll: [27.85, 28.5],
  commentClick: 29.0,
  commentType: [29.2, 29.65],
  commentSend: 29.95, // Enter
  commentPosted: [30.05, 30.45],
  addToReportClick: 31.55,
  drawerOut: [31.75, 32.15],
  toReport: 32.0,
  submitClick: 35.05,
  toReportSent: 35.25,
  okClick: 37.1,
  toExpAfter: 37.3,
  // 03 Procurement
  procurementNavClick: 40.5,
  toPurchases: 40.7,
  atlassianClick: 42.55,
  toRequest: 42.75,
  approveClick: 45.35,
  modalIn: [45.55, 45.9],
  issueCardClick: 46.85,
  modalOut: [47.05, 47.25],
  toOrder: 47.2,
  // 04 Card ordering
  cardTypeClick: 49.75,
  cardMenu: [49.8, 49.95], // the Card type menu opens
  virtualClick: 51.05,
  cardMenuClose: [51.17, 51.32],
  toVirtual: [51.2, 51.55],
  oneTimeClick: 53.95,
  toOneTime: [54.1, 54.4],
  orderScroll: [55.8, 56.6],
  orderApproveClick: 57.35,
  linkedIn: [57.55, 58.0],
  officeClick: 59.05,
  continueClick: 60.25,
  linkedOut: [60.45, 60.8],
  toIssued: 60.5,
  issuedOkClick: 63.15,
  // 05 Card management
  toCards: 63.35,
  bars: [63.75, 64.75],
  newCard: [65.3, 65.95],
  charlieClick: 67.05,
  virtualIn: [67.25, 67.7],
  closeClick: 70.75,
  virtualOut: [70.95, 71.3],
  lauraClick: 72.15,
  physicalIn: [72.35, 72.8],
  // final hold: 75.6 -> END
} as const;

export const ORDER_SCROLL = 200; // the order form scrolls to its Approve button
export const FORM_SCROLL = 230; // the expense form scrolls to its comment

// ---------------------------------------------------------------------------
// Corrections (video only; Moises approved them on 2026-12-09):
//   merchant stays "UberEats" after extraction (later forms say "[Merchant name]")
//   the Business Trip report is REP-2023001 everywhere (picker REP-2048, form and
//     success REP-2023520, report page REP-2023; the final dashboard already says REP-2023001)
//   the virtual card drawer reads "Virtual (One-time)" for Charlie Weitkamp
//     (design: "Virtual (Temporary)", cardholder Laura Belmont)
//   the Atlassian purchase reads €1.700,00 in the list (design €1.700,50; the request says €1.700)
// ---------------------------------------------------------------------------
export const REPORT_ID = "REP-2023001";

// Pointer. Clicks are listed separately so the press lines up exactly.
const mv = (from: number, to: number, x: number, y: number): CursorMove => ({ from, to, x, y });
export const CURSOR_START: [number, number] = [1120, 700];
export const MOVES: CursorMove[] = [
  mv(0.9, 1.85, 470, 282), // Main Account card
  mv(3.1, 3.9, 760, 608), // drifts over the history
  mv(4.95, 5.6, 92, 284), // sidebar: Expenses
  mv(6.6, 7.4, 640, 575), // rests on the list while the dashboard settles
  mv(8.0, 8.6, 756, 363), // All Reports
  mv(9.65, 10.3, 1012, 112), // New Expense
  mv(10.62, 11.0, 905, 150), // out of the way while the drawer opens
  mv(11.55, 12.15, 1150, 284), // Scan a Receipt
  mv(13.15, 13.75, 560, 409), // over receipt.jpeg
  mv(14.05, 14.55, 1116, 709), // Upload
  mv(15.6, 16.4, 880, 600), // waits beside the drawer while it reads
  mv(19.2, 19.8, 1150, 510), // Report field
  mv(20.8, 21.3, 1150, 304), // (Business Trip)
  mv(21.95, 22.5, 1200, 846), // Confirm
  mv(23.6, 24.1, 1150, 580), // Category field
  mv(25.1, 25.6, 1150, 308), // Food & Restaurants
  mv(26.25, 26.8, 1200, 846), // Confirm
  mv(28.35, 28.8, 1120, 647), // comment field (after the scroll)
  mv(30.75, 31.3, 1200, 846), // Add to report
  mv(32.6, 33.4, 700, 520), // over the report
  mv(34.1, 34.8, 330, 621), // Submit report
  mv(36.35, 36.9, 720, 569), // OK
  mv(38.2, 38.9, 760, 640), // rests on the updated list
  mv(39.7, 40.3, 100, 336), // sidebar: Procurement
  mv(41.75, 42.35, 560, 452), // Atlassian request
  mv(43.5, 44.3, 860, 360), // over the details
  mv(44.55, 45.1, 400, 682), // Approve
  mv(46.05, 46.6, 720, 473), // Approve and issue card
  mv(48.0, 48.8, 700, 520), // over the order form
  mv(49.05, 49.55, 560, 399), // Card type
  mv(50.3, 50.85, 470, 512), // Virtual, in the open menu
  mv(52.2, 52.9, 900, 330), // over Card usage
  mv(53.25, 53.75, 1093, 428), // One-time use
  mv(54.9, 55.6, 900, 640), // over Maximum amount
  mv(56.65, 57.15, 400, 828), // Approve (scrolled)
  mv(58.25, 58.8, 1200, 551), // Office
  mv(59.55, 60.05, 1200, 846), // Continue
  mv(61.5, 62.3, 860, 640), // waits on the confirmation
  mv(62.4, 62.9, 720, 541), // OK
  mv(63.9, 64.7, 1180, 640), // away from the list while it loads
  mv(66.25, 66.8, 720, 399), // Charlie Weitkamp's new card
  mv(68.3, 69.1, 1160, 700), // over the drawer
  mv(69.9, 70.5, 1391, 47), // close
  mv(71.3, 71.9, 720, 583), // Laura Belmont's card
  mv(73.3, 74.0, 1250, 820), // settles low on the drawer for the hold
];
export const CLICKS = [
  T.mainClick,
  T.expensesNavClick,
  T.allReportsClick,
  T.newExpenseClick,
  T.scanClick,
  T.uploadClick,
  T.reportFieldClick,
  T.businessTripClick,
  T.reportConfirmClick,
  T.categoryFieldClick,
  T.foodClick,
  T.categoryConfirmClick,
  T.commentClick,
  T.addToReportClick,
  T.submitClick,
  T.okClick,
  T.procurementNavClick,
  T.atlassianClick,
  T.approveClick,
  T.issueCardClick,
  T.cardTypeClick,
  T.virtualClick,
  T.oneTimeClick,
  T.orderApproveClick,
  T.officeClick,
  T.continueClick,
  T.issuedOkClick,
  T.charlieClick,
  T.closeClick,
  T.lauraClick,
];

// Camera: the whole interface whenever a product area opens. Two held moves:
// the expense drawer (from its opening to "Add to report"), and the card
// drawers, out again before the final hold.
const DRAWER_VIEW = { zoom: 1.1, cx: 720, cy: 450 }; // a gentle push-in: the screen fills the frame
const C = deskCam;
export const CAMERA: DeskCam[] = [
  C(0),
  C(10.8),
  C(11.7, DRAWER_VIEW.zoom, DRAWER_VIEW.cx, DRAWER_VIEW.cy),
  C(31.7, DRAWER_VIEW.zoom, DRAWER_VIEW.cx, DRAWER_VIEW.cy),
  C(32.6),
  C(67.25),
  C(68.1, DRAWER_VIEW.zoom, DRAWER_VIEW.cx, DRAWER_VIEW.cy),
  C(73.4, DRAWER_VIEW.zoom, DRAWER_VIEW.cx, DRAWER_VIEW.cy),
  C(74.3),
  C(END),
];
