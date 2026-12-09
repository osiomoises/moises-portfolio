import React from "react";
import { Cover, ScreenDef, Sprite } from "../../engine/Screen";
import { cursorAt } from "../../engine/Cursor";
import { ease, seg } from "../../engine/time";
import { CLICKS, CURSOR_START, FORM_SCROLL, MOVES, SCREENS as S, T } from "./timeline";
import { INTER } from "./theme";

// Microinteractions: hover, pressed and focus states, none of which are drawn
// in Figma. They follow the interface's own language: dark buttons lighten on
// hover and press down to 98 %, light controls (navigation, chips, rows,
// cards) tint by a few percent in their own shape, fields take a dark focus
// border, radios a soft halo. Hover is read from the pointer itself, so it
// appears as the pointer enters an element and leaves with it (150 ms ramps).
// As in a browser, an element that appears under a still pointer is not
// hovered until the pointer moves. Each state lives only while its layer is
// interactive: nothing behind a scrim, drawer, modal or menu reacts.
// Geometry follows the Figma components (fields 56 pt high, radius 12).
// Everything is in screen points, over the flow and under the pointer.

type Rect = { x: number; y: number; w: number; h: number };
type Kind = "dark" | "light" | "field" | "radio" | "icon";
type Spot = {
  r: Rect;
  kind: Kind;
  /** when the element is on screen and settled [from, to]; fades out 0.15 s after */
  win: [number, number];
  radius?: number;
  /** dark buttons: the export and the button's position in it, to press it down */
  def?: ScreenDef;
  src?: [number, number];
  /** hover colour for buttons that are not dark (green Approve) */
  tint?: string;
  /** stronger tint for light controls on a tinted background */
  strength?: number;
  /** rows inside a rounded list: the list's shape, so tints keep its corners */
  clip?: { r: Rect; radius: number };
};

const HOVER_RAMP = 0.15;
const DRAWER = 960;
const inside = (r: Rect, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/** When the pointer first moves at or after `from` (Infinity if it stays still). */
const firstMove = (from: number) => {
  for (const m of MOVES) if (m.to > from) return Math.max(from, m.from);
  return Infinity;
};

/** 0..1, how long the pointer has been over r within the last 150 ms (only once it has moved since `since`). */
const hoverAt = (t: number, r: Rect, since: number) => {
  const live = firstMove(since);
  if (t < live) return 0;
  const n = 6;
  let hits = 0;
  for (let i = 0; i < n; i++) {
    const ts = t - (HOVER_RAMP * i) / (n - 1);
    if (ts < live) continue;
    const [x, y] = cursorAt(ts, CURSOR_START, MOVES);
    if (inside(r, x, y)) hits++;
  }
  return ease.inOut(hits / n);
};

/** 0..1 press: down in 60 ms up to the click, back up over 160 ms. */
const pressAt = (t: number, r: Rect) => {
  let p = 0;
  for (const c of CLICKS) {
    if (t < c - 0.06 || t > c + 0.24) continue;
    const [x, y] = cursorAt(c, CURSOR_START, MOVES);
    if (!inside(r, x, y)) continue;
    p = Math.max(p, t < c ? seg(t, c - 0.06, c) : 1 - ease.out(seg(t, c + 0.06, c + 0.24)));
  }
  return p;
};

const visible = (t: number, [a, b]: [number, number]) => (t < a ? 0 : t <= b ? 1 : 1 - seg(t, b, b + 0.15));

const SpotView: React.FC<{ t: number; s: Spot }> = ({ t, s }) => {
  const v = visible(t, s.win);
  if (v <= 0) return null;
  const h = hoverAt(t, s.r, s.win[0]);
  const p = pressAt(t, s.r);
  if (h <= 0 && p <= 0) return null;
  const { r } = s;
  const radius = s.radius ?? 8;
  const box: React.CSSProperties = { position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: radius, opacity: v };

  if (s.kind === "dark") {
    const overlay = s.tint ?? "rgba(255,255,255,0.09)";
    const scale = 1 - 0.02 * p;
    if (!s.def || !s.src) return <div style={{ ...box, background: overlay, opacity: v * h }} />;
    return (
      <div style={{ position: "absolute", left: 0, top: 0, width: 1440, height: 900, opacity: v }}>
        {p > 0 && <Cover x={r.x - 1} y={r.y - 1} w={r.w + 2} h={r.h + 2} color="#ffffff" />}
        <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, transform: `scale(${scale})`, borderRadius: radius, overflow: "hidden" }}>
          {p > 0 && <Sprite def={s.def} x={s.src[0]} y={s.src[1]} w={r.w} h={r.h} at={[0, 0]} />}
          <div style={{ position: "absolute", inset: 0, background: overlay, opacity: Math.max(h, p) }} />
        </div>
      </div>
    );
  }
  if (s.kind === "light") {
    const k = s.strength ?? 1;
    const a = k * (0.035 * h + 0.035 * p);
    const tint = <div style={{ ...box, background: `rgba(0,0,0,${a})` }} />;
    if (!s.clip) return tint;
    const c = s.clip;
    return (
      <div style={{ position: "absolute", left: c.r.x, top: c.r.y, width: c.r.w, height: c.r.h, borderRadius: c.radius, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: -c.r.x, top: -c.r.y, width: 1440, height: 900 }}>{tint}</div>
      </div>
    );
  }
  if (s.kind === "field") {
    // hover: a light grey fill inside the outline, which stays as designed;
    // focus is drawn separately (FieldFocus)
    return <div style={{ ...box, left: r.x + 1, top: r.y + 1, width: r.w - 2, height: r.h - 2, borderRadius: radius - 1, background: "rgba(55,73,87,0.05)", opacity: v * h }} />;
  }
  if (s.kind === "radio" || s.kind === "icon") {
    const a = 0.06 * h + 0.06 * p;
    return <div style={{ ...box, borderRadius: "50%", background: `rgba(0,0,0,${a})` }} />;
  }
  return null;
};

/* ------------------------------------------------------------------ */
/* Where they are                                                      */
/* ------------------------------------------------------------------ */
const R = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
const circle = (cx: number, cy: number, rad: number): Rect => R(cx - rad, cy - rad, 2 * rad, 2 * rad);
const rows = (x: number, y0: number, w: number, h: number, n: number, pitch = h) => Array.from({ length: n }, (_, k) => R(x, y0 + pitch * k, w, h));

// sidebar items (text top 172 for Accounts, 52 pt apart; Settings and Log out below the divider)
const NAV_Y: Record<string, number> = {
  notifications: 108,
  accounts: 160,
  admin: 212,
  expenses: 264,
  procurement: 316,
  team: 368,
  cards: 420,
  payments: 472,
  payees: 524,
  benefits: 576,
  settings: 656,
  logout: 708,
};
const nav = (selected: string, win: [number, number]): Spot[] =>
  Object.entries(NAV_Y)
    .filter(([k]) => k !== selected)
    .map(([, y]) => ({ r: R(16, y, 188, 40), kind: "light" as const, win, radius: 8 }));

const light = (rs: Rect[], win: [number, number], radius = 8): Spot[] => rs.map((r) => ({ r, kind: "light" as const, win, radius }));
const inList = (list: Rect, rs: Rect[], win: [number, number], radius = 11): Spot[] =>
  rs.map((r) => ({ r, kind: "light" as const, win, radius: 0, clip: { r: list, radius } }));

// Card type: Figma's "Input field dropdown" (311, 372, 368 x 56, radius 12). The
// design system has an expanded variant (the arrow turns up) but no option
// list, so the menu is drawn in the same language: a white panel 4 pt below,
// the field's width, radius 12, its outline colour, 48 pt options.
export const CARD_TYPE = R(311, 372, 368, 56);
export const MENU = R(311, 432, 368, 112);
const MENU_ROWS = rows(311, 440, 368, 48, 2);

const FOOTER_BTN = R(DRAWER + 16, 820, 448, 48); // Confirm / Add to report / Continue

export const SPOTS: Spot[] = [
  // 01 Accounts
  ...nav("accounts", [0, T.toExpenses]),
  ...light([R(336, 240, 245, 80)], [0, T.toMain], 12), // Main Account card
  ...light(rows(338, 418, 764, 76, 4), [T.toMain + 0.6, T.toExpenses]), // history rows
  // 02 Expenses
  ...nav("expenses", [T.toExpenses, T.drawerIn[0]]),
  ...light(rows(338, 526, 764, 90, 3, 128), [T.toExpenses + 0.6, T.toAll]), // report rows
  ...light([R(739, 348, 107, 32)], [T.toExpenses + 0.5, T.drawerIn[0]], 12), // All Reports chip
  { r: R(932, 88, 172, 48), kind: "dark", win: [T.toAll, T.drawerIn[0]], radius: 12, def: S.expAll, src: [932, 88] }, // New Expense
  ...light(rows(DRAWER + 32, 112, 416, 56, 3, 72), [T.drawerIn[1] + 0.3, T.pickerIn[0]], 12), // Create / Draft / Scan
  { r: R(1070, 695, 100, 29), kind: "dark", win: [T.pickerIn[1], T.pickerOut[0]], radius: 6, def: S.picker, src: [1070, 695] }, // Upload
  { r: R(DRAWER + 32, 481, 416, 56), kind: "field", radius: 12, win: [T.formIn[1], T.toReportPicker[0]] }, // Report
  { r: R(DRAWER + 32, 553, 416, 56), kind: "field", radius: 12, win: [T.formIn[1], T.toReportPicker[0]] }, // Category
  ...inList(R(DRAWER + 33, 265, 414, 539), rows(DRAWER + 33, 264, 414, 80, 7), [T.toReportPicker[1], T.backFromReport[0]]), // report rows
  { r: circle(DRAWER + 419, 304, 18), kind: "radio", win: [T.toReportPicker[1], T.backFromReport[0]] },
  { r: FOOTER_BTN, kind: "dark", win: [T.businessTripClick + 0.25, T.backFromReport[0]], radius: 12, def: S.report2, src: [16, 820] },
  { r: R(DRAWER + 32, 481, 416, 56), kind: "field", radius: 12, win: [T.backFromReport[1], T.toCategoryPicker[0]] },
  { r: R(DRAWER + 32, 553, 416, 56), kind: "field", radius: 12, win: [T.backFromReport[1], T.toCategoryPicker[0]] },
  ...inList(R(DRAWER + 33, 201, 414, 574), rows(DRAWER + 33, 200, 414, 72, 8), [T.toCategoryPicker[1], T.backFromCategory[0]]), // category rows
  { r: circle(DRAWER + 419, 308, 18), kind: "radio", win: [T.toCategoryPicker[1], T.backFromCategory[0]] },
  { r: FOOTER_BTN, kind: "dark", win: [T.foodClick + 0.25, T.backFromCategory[0]], radius: 12, def: S.category2, src: [16, 820] },
  { r: R(DRAWER + 32, 849 - FORM_SCROLL, 416, 56), kind: "field", radius: 12, win: [T.formScroll[1], T.drawerOut[0]] }, // comment
  { r: FOOTER_BTN, kind: "dark", win: [T.commentPosted[1], T.drawerOut[0]], radius: 12, def: S.form5, src: [16, S.form5.h - 80] },
  ...light([R(540, 372, 760, 64), R(540, 476, 760, 64), R(540, 548, 760, 64)], [T.toReport + 0.6, T.toReportSent]), // report expenses
  { r: R(136, 598, 368, 48), kind: "dark", win: [T.toReport + 0.5, T.toReportSent], radius: 12, def: S.report, src: [136, 598] }, // Submit report
  { r: R(549, 546, 343, 48), kind: "dark", win: [T.toReportSent + 0.4, T.toExpAfter], radius: 12, def: S.reportSent, src: [549, 546] }, // OK
  ...nav("expenses", [T.toExpAfter, T.toPurchases]),
  ...light([R(338, 526, 764, 88), R(338, 622, 764, 88), R(338, 760, 764, 88)], [T.toExpAfter + 0.6, T.toPurchases]),
  // 03 Procurement
  ...nav("procurement", [T.toPurchases, T.toRequest]),
  ...light([R(338, 418, 764, 82), R(338, 546, 764, 82), R(338, 674, 764, 82), R(338, 770, 764, 82)], [T.toPurchases + 0.5, T.toRequest]),
  { r: R(311, 658, 176, 48), kind: "dark", win: [T.toRequest + 0.5, T.modalIn[0]], radius: 12, def: S.request, src: [311, 658], tint: "rgba(0,0,0,0.06)" }, // Approve
  { r: R(542, 450, 356, 48), kind: "dark", win: [T.modalIn[1], T.modalOut[0]], radius: 12, def: S.approve, src: [542, 450] }, // Approve and issue card
  ...light([R(542, 514, 356, 48), R(542, 578, 356, 48)], [T.modalIn[1], T.modalOut[0]], 12),
  // 04 Card ordering
  { r: CARD_TYPE, kind: "field", radius: 12, win: [T.toOrder + 0.5, T.cardMenu[0]] }, // Card type (closed)
  { r: CARD_TYPE, kind: "field", radius: 12, win: [T.cardMenuClose[1], T.toOneTime[0]] },
  ...inList(MENU, MENU_ROWS, [T.cardMenu[1], T.virtualClick + 0.12], 12), // menu options
  ...inList(R(712, 249, 408, 213), rows(712, 249, 408, 71, 3), [T.toVirtual[1] + 0.2, T.orderScroll[0]]), // card usage options
  { r: circle(1093, 428, 18), kind: "radio", win: [T.toVirtual[1] + 0.2, T.orderScroll[0]] },
  { r: R(711, 616, 416, 56), kind: "field", radius: 12, win: [T.toOneTime[1], T.orderScroll[0]] }, // Maximum payment amount
  {
    r: R(311, 1004 - 200, 176, 48),
    kind: "dark",
    win: [T.orderScroll[1], T.linkedIn[0]],
    radius: 12,
    def: S.orderOneTime,
    src: [311, 1004],
    tint: "rgba(0,0,0,0.06)",
  }, // Approve (scrolled)
  ...inList(R(DRAWER + 32, 112, 416, 480), rows(DRAWER + 32, 112, 416, 80, 6), [T.linkedIn[1] + 0.3, T.linkedOut[0]]), // accounts
  { r: circle(DRAWER + 420, 552, 18), kind: "radio", win: [T.linkedIn[1] + 0.3, T.linkedOut[0]] },
  { r: FOOTER_BTN, kind: "dark", win: [T.officeClick + 0.25, T.linkedOut[0]], radius: 12, def: S.linked2, src: [DRAWER + 16, 820] }, // Continue
  { r: R(549, 518, 343, 48), kind: "dark", win: [T.toIssued + 0.4, T.toCards], radius: 12, def: S.cardIssued, src: [549, 518] }, // OK
  // 05 Card management
  ...nav("cards", [T.toCards, T.virtualIn[0]]),
  ...light([R(336, 316, 768, 168), R(336, 500, 768, 168), R(336, 684, 768, 168)], [T.bars[1], T.newCard[0]], 12),
  ...light([R(336, 316, 768, 168), R(336, 500, 768, 168), R(336, 684, 768, 168)], [T.newCard[1], T.virtualIn[0]], 12),
  ...light([R(336, 316, 768, 168), R(336, 500, 768, 168), R(336, 684, 768, 168)], [T.virtualOut[1], T.physicalIn[0]], 12),
  ...light([R(992, 524, 416, 72), R(992, 612, 416, 56), R(992, 684, 416, 56)], [T.virtualIn[1] + 0.5, T.virtualOut[0]], 12),
  { r: circle(1392, 48, 16), kind: "icon", win: [T.virtualIn[1], T.virtualOut[0]] }, // close
  ...light([R(992, 524, 416, 72), R(992, 612, 416, 56), R(992, 684, 416, 56), R(992, 756, 416, 56)], [T.physicalIn[1] + 0.5, 99], 12),
];

/* ------------------------------------------------------------------ */
/* Focus                                                               */
/* ------------------------------------------------------------------ */
const FOCUS = "#374957"; // the fields' own outline colour (55, 73, 87), at full strength
type Focus = { r: Rect; on: number; off: number };
const FOCUSES: Focus[] = [
  { r: R(DRAWER + 32, 481, 416, 56), on: T.reportFieldClick, off: T.toReportPicker[0] },
  { r: R(DRAWER + 32, 553, 416, 56), on: T.categoryFieldClick, off: T.toCategoryPicker[0] },
  { r: R(DRAWER + 32, 849 - FORM_SCROLL, 416, 56), on: T.commentClick, off: T.commentPosted[0] + 0.05 },
  { r: CARD_TYPE, on: T.cardTypeClick, off: T.oneTimeClick }, // stays focused until the next click
];

const FieldFocus: React.FC<{ t: number; f: Focus }> = ({ t, f }) => {
  const a = seg(t, f.on, f.on + 0.12) * (1 - seg(t, f.off, f.off + 0.15));
  if (a <= 0) return null;
  const { r } = f;
  return (
    <div
      style={{
        position: "absolute",
        left: r.x,
        top: r.y,
        width: r.w,
        height: r.h,
        borderRadius: 12,
        border: `1.5px solid ${FOCUS}`,
        boxSizing: "border-box",
        opacity: a,
      }}
    />
  );
};

// the comment's caret: blinks at the start, follows the text while it is typed
export const COMMENT_W = 152; // "Lunch at the airport", Inter 16
const Caret: React.FC<{ t: number }> = ({ t }) => {
  const on = T.commentClick + 0.08;
  const off = T.commentPosted[0];
  if (t < on || t >= off) return null;
  const typing = t >= T.commentType[0] && t <= T.commentType[1] + 0.3;
  const blink = typing || Math.floor((t - on) / 0.5) % 2 === 0;
  if (!blink) return null;
  const reveal = ease.inOut(seg(t, T.commentType[0], T.commentType[1]));
  const x = DRAWER + 48 + COMMENT_W * reveal + 0.5;
  const y = 865 - FORM_SCROLL + 3;
  return <Cover x={x} y={y} w={1.5} h={18} color={FOCUS} />;
};

/** The Card type menu: opens under the field, Virtual is chosen, it closes. */
const CHECK = "M5 12.5 L10 17 L19 7.5";
const CardTypeMenu: React.FC<{ t: number }> = ({ t }) => {
  const open = ease.out(seg(t, T.cardMenu[0], T.cardMenu[1]));
  const close = ease.inOut(seg(t, T.cardMenuClose[0], T.cardMenuClose[1]));
  const a = open * (1 - close);
  // the arrow turns up while the menu is open (the component's expanded variant)
  const turn = ease.inOut(seg(t, T.cardMenu[0], T.cardMenu[1])) * (1 - ease.inOut(seg(t, T.cardMenuClose[0], T.cardMenuClose[1])));
  const chosen = t >= T.virtualClick; // the tick moves to Virtual as it is clicked
  const row = (label: string, i: number, on: boolean) => (
    <div key={label} style={{ position: "absolute", left: 0, top: 8 + 48 * i, width: MENU.w, height: 48 }}>
      {on && <div style={{ position: "absolute", inset: 0, background: "rgba(55,73,87,0.06)" }} />}
      <div style={{ position: "absolute", left: 16, top: 12, fontFamily: INTER, fontSize: 16, lineHeight: "24px", letterSpacing: 0.024, color: "#333333" }}>{label}</div>
      {on && (
        <svg width={24} height={24} viewBox="0 0 24 24" style={{ position: "absolute", left: MENU.w - 16 - 24, top: 12 }}>
          <path d={CHECK} fill="none" stroke="#374957" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
  return (
    <>
      {turn > 0 && (
        <>
          <Cover x={CARD_TYPE.x + 326} y={CARD_TYPE.y + 14} w={28} h={28} color="#ffffff" />
          <Sprite def={S.orderPhysical} x={CARD_TYPE.x + 328} y={CARD_TYPE.y + 16} w={24} h={24} style={{ transform: `rotate(${180 * turn}deg)` }} />
        </>
      )}
      {a > 0 && (
        <div
          style={{
            position: "absolute",
            left: MENU.x,
            top: MENU.y,
            width: MENU.w,
            height: MENU.h,
            background: "#ffffff",
            border: "1px solid rgba(55,73,87,0.5)",
            boxSizing: "border-box",
            borderRadius: 12,
            boxShadow: "0 8px 24px rgba(26,25,22,0.10), 0 2px 6px rgba(26,25,22,0.06)",
            overflow: "hidden",
            opacity: a,
            transform: `translateY(${-6 * (1 - open)}px)`,
          }}
        >
          <div style={{ position: "absolute", left: -1, top: -1, width: MENU.w, height: MENU.h }}>
            {row("Physical", 0, !chosen)}
            {row("Virtual", 1, chosen)}
          </div>
        </div>
      )}
    </>
  );
};

export const Micro: React.FC<{ t: number }> = ({ t }) => (
  <>
    {SPOTS.filter((s) => !s.clip || s.clip.r !== MENU).map((s, i) => (
      <SpotView key={i} t={t} s={s} />
    ))}
    <CardTypeMenu t={t} />
    {SPOTS.filter((s) => s.clip && s.clip.r === MENU).map((s, i) => (
      <SpotView key={`m${i}`} t={t} s={s} />
    ))}
    {FOCUSES.map((f, i) => (
      <FieldFocus key={`f${i}`} t={t} f={f} />
    ))}
    <Caret t={t} />
  </>
);

