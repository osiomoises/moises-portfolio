import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Cover, ScreenDef, ScreenImg, Sprite } from "../../engine/Screen";
import { Text } from "../../engine/Bits";
import { Cursor } from "../../engine/Cursor";
import { DESK_H, DESK_W, DesktopStage } from "../../engine/Desktop";
import { ease, seg } from "../../engine/time";
import { WalkthroughProps } from "../../engine/variants";
import { CAMERA, CLICKS, CURSOR_START, FORM_SCROLL, MOVES, ORDER_SCROLL, REPORT_ID, SCREENS as S, T } from "./timeline";
import { BLACK, INK, INTER, SCRIM, TRACK } from "./theme";
import { COMMENT_W, Micro } from "./micro";

// Same page colour as the other walkthroughs. Alpha renders pass "transparent".
const PAGE = "#faf9f7";

// Debug: draw every rebuilt text in red over the design (no covers), to check alignment.
const DEBUG_TEXT = false;
const dbg = (c: string) => (DEBUG_TEXT ? "rgba(255,0,0,0.75)" : c);
const dbgCover = (c: string) => (DEBUG_TEXT ? "transparent" : c);
const I: React.FC<Omit<React.ComponentProps<typeof Text>, "family">> = (p) => <Text family={INTER} {...p} color={dbg(p.color)} />;

type Rect = { x: number; y: number; w: number; h: number };
type Band = Rect & { scale?: number };
const W = DESK_W;
const H = DESK_H;
const DRAWER_X = 960; // full-height drawers: x 960..1440
const DRAWER_W = 480;
const SIDEBAR = 221; // the sidebar and its 1 pt divider

const band = (y0: number, y1: number, x0 = SIDEBAR, x1 = W): Band => ({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
/** Contiguous horizontal bands cut at the given y values (in the gaps between blocks). */
const bandsY = (ys: number[], x0 = SIDEBAR, x1 = W) => ys.slice(0, -1).map((y, i) => band(y, ys[i + 1], x0, x1));

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

const STEP = 0.06;
const DUR = 0.42;
const riseP = (t: number, at: number, i: number, step = STEP, dur = DUR) => ease.out(seg(t, at + i * step, at + i * step + dur));

/**
 * Content entrance: each band of `layer` fades in and rises `dy` points, one
 * after the other, over covers in the surface colour. `layer` is drawn in the
 * frame's own coordinates (the screen, or a drawer) and clipped to each band,
 * so corrected labels move with their band.
 */
const Rise: React.FC<{
  t: number;
  layer: React.ReactNode;
  bands: Band[];
  at: number;
  step?: number;
  dur?: number;
  dy?: number;
  frame?: { w: number; h: number };
  surface?: string;
}> = ({ t, layer, bands, at, step = STEP, dur = DUR, dy = 10, frame = { w: W, h: H }, surface = "#ffffff" }) => {
  const last = at + step * (bands.length - 1) + dur;
  if (t >= last) return null;
  return (
    <>
      {bands.map((b, i) => (
        <Cover key={`c${i}`} x={b.x} y={b.y} w={b.w} h={b.h} color={surface} />
      ))}
      {bands.map((b, i) => {
        const p = riseP(t, at, i, step, dur);
        if (p <= 0) return null;
        const s = b.scale !== undefined ? b.scale + (1 - b.scale) * p : 1;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: b.x,
              top: b.y,
              width: b.w,
              height: b.h,
              overflow: "hidden",
              opacity: p,
              transform: `translateY(${dy * (1 - p)}px) scale(${s})`,
              mixBlendMode: "multiply",
            }}
          >
            <div style={{ position: "absolute", left: -b.x, top: -b.y, width: frame.w, height: frame.h }}>{layer}</div>
          </div>
        );
      })}
    </>
  );
};

/** A full page: the export, its corrections, and (from `at`) its content entrance. */
const Page: React.FC<{ t: number; def: ScreenDef; at?: number; bands?: Band[]; patch?: React.ReactNode }> = ({ t, def, at, bands, patch }) => {
  const layer = (
    <>
      <ScreenImg def={def} />
      {patch}
    </>
  );
  return (
    <>
      {layer}
      {at !== undefined && bands && <Rise t={t} layer={layer} bands={bands} at={at} />}
    </>
  );
};

/** Page change: the old page fades out over the new one, whose content then rises in. */
const Change: React.FC<{ t: number; at: number; dur?: number; from: React.ReactNode; children: React.ReactNode }> = ({
  t,
  at,
  dur = 0.18,
  from,
  children,
}) => {
  if (t < at) return <>{from}</>;
  const o = 1 - ease.inOut(seg(t, at, at + dur));
  return (
    <>
      {children}
      {o > 0 && <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity: o }}>{from}</div>}
    </>
  );
};

const Scrim: React.FC<{ a: number }> = ({ a }) => (a > 0 ? <Cover x={0} y={0} w={W} h={H} color={`rgba(0,0,0,${SCRIM * a})`} /> : null);

/** A full-height drawer from the right edge (hard edge, no shadow, as designed). Children in drawer coordinates. */
const Drawer: React.FC<{ p: number; opacity?: number; children: React.ReactNode }> = ({ p, opacity = 1, children }) =>
  p > 0 && opacity > 0 ? (
    <div
      style={{
        position: "absolute",
        left: DRAWER_X + DRAWER_W * (1 - p),
        top: 0,
        width: DRAWER_W,
        height: H,
        overflow: "hidden",
        background: "#ffffff",
        isolation: "isolate",
        opacity,
      }}
    >
      {children}
    </div>
  ) : null;

/** The drawer as drawn in a full-screen export (x 960..1440), in drawer coordinates. */
const DrawerOf: React.FC<{ def: ScreenDef; style?: React.CSSProperties }> = ({ def, style }) => (
  <Sprite def={def} x={DRAWER_X} y={0} w={Math.min(DRAWER_W, def.w - DRAWER_X)} h={H} at={[0, 0]} style={style} />
);

/** Crossfade one area to another export (control state changes). */
const Swap: React.FC<{ to: ScreenDef; rect: Rect; p: number; at?: [number, number] }> = ({ to, rect, p, at }) =>
  p > 0 ? <Sprite def={to} {...rect} at={at} style={{ opacity: Math.min(1, p) }} /> : null;

/** Modal window cut from an export, scaling up a touch as it fades in. */
const Modal: React.FC<{ def: ScreenDef; rect: Rect; radius: number; p: number }> = ({ def, rect, radius, p }) =>
  p > 0 ? (
    <Sprite
      def={def}
      {...rect}
      style={{ opacity: p, transform: `scale(${0.965 + 0.035 * p})`, borderRadius: radius, transformOrigin: "50% 50%" }}
    />
  ) : null;

/** Two panels inside a drawer: `to` pushes in from the right (or from the left when `back`). */
const PanelPush: React.FC<{ p: number; back?: boolean; from: React.ReactNode; to: React.ReactNode }> = ({ p, back, from, to }) => {
  const d = back ? -1 : 1;
  return (
    <>
      <div style={{ position: "absolute", left: -d * DRAWER_W * p, top: 0, width: DRAWER_W, height: H, background: "#fff" }}>{from}</div>
      <div style={{ position: "absolute", left: d * DRAWER_W * (1 - p), top: 0, width: DRAWER_W, height: H, background: "#fff" }}>{to}</div>
    </>
  );
};

const Fade: React.FC<{ o: number; children: React.ReactNode }> = ({ o, children }) =>
  o > 0 ? <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", opacity: Math.min(1, o) }}>{children}</div> : null;

/* ------------------------------------------------------------------ */
/* 01  Accounts                                                        */
/* ------------------------------------------------------------------ */
const MAIN_BANDS = bandsY([20, 170, 240, 330, 385, H]);
const Accounts: React.FC = () => <ScreenImg def={S.accounts} />;
const MainAccount: React.FC<{ t: number }> = ({ t }) => <Page t={t} def={S.mainAccount} at={T.toMain + 0.05} bands={MAIN_BANDS} />;

/* ------------------------------------------------------------------ */
/* 02  Expenses                                                        */
/* ------------------------------------------------------------------ */
const EXP_BANDS = bandsY([40, 150, 260, 330, 392, 476, H]);
// rows inside the report list (its border stays put)
const EXP_ROWS = bandsY([496, 628, 760, H], 338, 1102);

const Expenses: React.FC<{ t: number; def: ScreenDef; at: number }> = ({ t, def, at }) => <Page t={t} def={def} at={at} bands={EXP_BANDS} />;
const ExpAll: React.FC<{ t: number }> = ({ t }) => <Page t={t} def={S.expAll} at={T.toAll + 0.04} bands={EXP_ROWS} />;

// Extracted values in the first form (d01), revealed one after another.
const EXTRACTED: Rect[] = [
  { x: 142, y: 110, w: 42, h: 45 }, // 25 (total paid)
  { x: 46, y: 207, w: 46, h: 28 }, // 23,81
  { x: 214, y: 207, w: 16, h: 28 }, // 5
  { x: 310, y: 207, w: 34, h: 28 }, // 1,19
  { x: 46, y: 359, w: 95, h: 28 }, // 18-03-2025
  { x: 86, y: 431, w: 90, h: 28 }, // UberEats
];
const Extract: React.FC<{ t: number }> = ({ t }) => {
  const at = (i: number) => T.extract + 0.15 * i;
  if (t >= at(EXTRACTED.length - 1) + 0.4) return null;
  return (
    <>
      {EXTRACTED.map((r, i) => {
        const p = ease.out(seg(t, at(i), at(i) + 0.4));
        return (
          <React.Fragment key={i}>
            <Cover {...r} color="#ffffff" />
            {p > 0 && <Sprite def={S.form1} {...r} style={{ opacity: p, transform: `translateY(${6 * (1 - p)}px)` }} />}
          </React.Fragment>
        );
      })}
    </>
  );
};

/** The corrected report value, and the merchant kept from the extraction (d05, d08, d09). */
const FormFixes: React.FC = () => (
  <>
    <Sprite def={S.form1} x={86} y={430} w={310} h={30} />
    <Cover x={86} y={503} w={310} h={28} color={dbgCover("#ffffff")} />
    <I x={88} y={505} size={16} weight={400} lineHeight={24} letterSpacing={0.024} color={INK}>
      {REPORT_ID} (Business Trip)
    </I>
  </>
);

/**
 * A 480 x 1158 expense form inside the 900 pt drawer: header (0..80) and
 * footer (last 96 pt) pinned, the content between scrolls. Children are in the
 * export's coordinates and scroll with the content.
 */
const FORM_HEADER = 80;
const FORM_FOOTER = 96;
const FormPanel: React.FC<{ def: ScreenDef; scroll?: number; children?: React.ReactNode }> = ({ def, scroll = 0, children }) => (
  <>
    <div style={{ position: "absolute", left: 0, top: FORM_HEADER, width: DRAWER_W, height: H - FORM_HEADER - FORM_FOOTER, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: -FORM_HEADER - scroll, width: def.w, height: def.h }}>
        <ScreenImg def={def} />
        {children}
      </div>
    </div>
    <Sprite def={def} x={0} y={0} w={DRAWER_W} h={FORM_HEADER + 1} />
    <Sprite def={def} x={0} y={def.h - FORM_FOOTER} w={DRAWER_W} h={FORM_FOOTER} at={[0, H - FORM_FOOTER]} />
  </>
);

/** Report picker (d03 -> d04): the radio and Confirm change, with the corrected report number. */
const ReportPicker: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ScreenImg def={S.report1} />
    <Fade o={ease.inOut(seg(t, T.businessTripClick + 0.05, T.businessTripClick + 0.25))}>
      <ScreenImg def={S.report2} />
    </Fade>
    <Cover x={102} y={311} w={60} h={18} color={dbgCover("#ffffff")} />
    <I x={104} y={312} size={12} weight={400} lineHeight={16} letterSpacing={0.06} color={BLACK}>
      {REPORT_ID}
    </I>
  </>
);

const CategoryPicker: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ScreenImg def={S.category1} />
    <Fade o={ease.inOut(seg(t, T.foodClick + 0.05, T.foodClick + 0.25))}>
      <ScreenImg def={S.category2} />
    </Fade>
  </>
);

const COMMENT = "Lunch at the airport";
const CommentTyping: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.commentType[0]) return null;
  const reveal = ease.inOut(seg(t, T.commentType[0], T.commentType[1]));
  return (
    <>
      <Cover x={46} y={861} w={260} h={32} color={dbgCover("#ffffff")} />
      <div style={{ position: "absolute", left: 46, top: 861, width: 2 + COMMENT_W * reveal, height: 32, overflow: "hidden" }}>
        <I x={2} y={4} size={16} weight={400} lineHeight={24} letterSpacing={0.024} color={INK}>
          {COMMENT}
        </I>
      </div>
    </>
  );
};

const COMMENT_CARD: Rect = { x: 16, y: 912, w: 452, h: 96 };
const PostedComment: React.FC<{ t: number }> = ({ t }) => {
  const p = ease.out(seg(t, T.commentPosted[0] + 0.1, T.commentPosted[1] + 0.2));
  if (p >= 1) return null;
  return (
    <>
      <Cover {...COMMENT_CARD} color="#ffffff" />
      {p > 0 && <Sprite def={S.form5} {...COMMENT_CARD} style={{ opacity: p, transform: `translateY(${10 * (1 - p)}px)` }} />}
    </>
  );
};

const Spinner: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Cover x={218} y={412} w={44} h={45} color="#ffffff" />
    <Sprite
      def={S.reading}
      x={DRAWER_X + 220}
      y={414}
      w={40}
      h={41}
      at={[220, 414]}
      style={{ transform: `rotate(${(t - T.readingIn[0]) * 330}deg)`, transformOrigin: "20px 20.5px", borderRadius: "50%" }}
    />
  </>
);

const NEW_EXPENSE_BANDS: Band[] = [
  { x: 0, y: 100, w: DRAWER_W, h: 76 },
  { x: 0, y: 176, w: DRAWER_W, h: 72 },
  { x: 0, y: 248, w: DRAWER_W, h: 76 },
];

/** What the expense drawer shows at time t (drawer coordinates). */
const ExpenseDrawerBody: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.readingIn[0]) {
    const layer = <DrawerOf def={S.newExpense} />;
    return (
      <>
        {layer}
        <Rise t={t} layer={layer} bands={NEW_EXPENSE_BANDS} at={T.drawerIn[0] + 0.2} frame={{ w: DRAWER_W, h: H }} />
      </>
    );
  }
  const reading = (
    <>
      <DrawerOf def={S.reading} />
      <Spinner t={t} />
    </>
  );
  const form1 = (
    <FormPanel def={S.form1}>
      <Extract t={t} />
    </FormPanel>
  );
  const form3 = (
    <FormPanel def={S.form3}>
      <FormFixes />
    </FormPanel>
  );
  const scroll = FORM_SCROLL * ease.inOut(seg(t, T.formScroll[0], T.formScroll[1]));
  const form4 = (
    <FormPanel def={S.form4} scroll={scroll}>
      <FormFixes />
      <CommentTyping t={t} />
    </FormPanel>
  );
  const form5 = (
    <FormPanel def={S.form5} scroll={FORM_SCROLL}>
      <FormFixes />
      <PostedComment t={t} />
    </FormPanel>
  );
  const push = (r: readonly number[]) => ease.ios(seg(t, r[0], r[1]));

  if (t < T.formIn[0]) return reading;
  if (t < T.formIn[1]) {
    return (
      <>
        {reading}
        <Fade o={ease.inOut(seg(t, T.formIn[0], T.formIn[1]))}>{form1}</Fade>
      </>
    );
  }
  if (t < T.toReportPicker[0]) return form1;
  if (t < T.toReportPicker[1]) return <PanelPush p={push(T.toReportPicker)} from={form1} to={<ReportPicker t={t} />} />;
  if (t < T.backFromReport[0]) return <ReportPicker t={t} />;
  if (t < T.backFromReport[1]) return <PanelPush back p={push(T.backFromReport)} from={<ReportPicker t={t} />} to={form3} />;
  if (t < T.toCategoryPicker[0]) return form3;
  if (t < T.toCategoryPicker[1]) return <PanelPush p={push(T.toCategoryPicker)} from={form3} to={<CategoryPicker t={t} />} />;
  if (t < T.backFromCategory[0]) return <CategoryPicker t={t} />;
  if (t < T.backFromCategory[1]) return <PanelPush back p={push(T.backFromCategory)} from={<CategoryPicker t={t} />} to={form4} />;
  if (t < T.commentPosted[0]) return form4;
  if (t < T.commentPosted[1]) {
    return (
      <>
        {form4}
        <Fade o={ease.inOut(seg(t, T.commentPosted[0], T.commentPosted[1]))}>{form5}</Fade>
      </>
    );
  }
  return form5;
};

const PICKER: Rect = { x: 230, y: 150, w: 980, h: 600 };

/** All Reports, with the expense drawer, the document window and the extraction. */
const ExpenseFlow: React.FC<{ t: number }> = ({ t }) => {
  const scrimIn = ease.out(seg(t, T.drawerIn[0], T.drawerIn[1]));
  const scrimOut = ease.inOut(seg(t, T.drawerOut[0], T.drawerOut[1]));
  let slide = 0;
  let opacity = 1;
  if (t < T.pickerIn[0]) slide = ease.ios(seg(t, T.drawerIn[0], T.drawerIn[1]));
  else if (t < T.readingIn[0]) {
    slide = 1;
    opacity = 1 - ease.inOut(seg(t, T.pickerIn[0], T.pickerIn[1]));
  } else if (t < T.drawerOut[0]) slide = ease.ios(seg(t, T.readingIn[0], T.readingIn[1]));
  else slide = 1 - ease.inOut(seg(t, T.drawerOut[0], T.drawerOut[1]));
  const picker = ease.out(seg(t, T.pickerIn[0], T.pickerIn[1])) * (1 - ease.inOut(seg(t, T.pickerOut[0], T.pickerOut[1])));
  return (
    <>
      <ExpAll t={t} />
      <Scrim a={scrimIn * (1 - scrimOut)} />
      <Drawer p={slide} opacity={opacity}>
        <ExpenseDrawerBody t={t} />
      </Drawer>
      <Modal def={S.picker} rect={PICKER} radius={13} p={picker} />
    </>
  );
};

const REPORT_BANDS: Band[] = [
  ...bandsY([56, 190, 316, 580, 720], 0, 520),
  ...bandsY([200, 330, 630, 820], 520, W),
];
const ReportFix: React.FC = () => (
  <>
    <Cover x={154} y={206} w={80} h={20} color={dbgCover("#ffffff")} />
    <I x={156} y={208} size={14} weight={500} lineHeight={16} letterSpacing={0.014} color={INK}>
      {REPORT_ID}
    </I>
  </>
);
const Report: React.FC<{ t: number }> = ({ t }) => <Page t={t} def={S.report} at={T.toReport + 0.05} bands={REPORT_BANDS} patch={<ReportFix />} />;

const SENT_BANDS = bandsY([290, 352, 432, 526, 606], 0, W);
const SentFix: React.FC = () => (
  <>
    <Cover x={538} y={443} w={366} h={23} color={dbgCover("#ffffff")} />
    <I x={538} y={442} w={366} align="center" size={16} weight={400} lineHeight={24} letterSpacing={0.024} color={INK}>
      Your report {REPORT_ID} (Business Trip) has
    </I>
  </>
);
const ReportSent: React.FC<{ t: number }> = ({ t }) => (
  <Page t={t} def={S.reportSent} at={T.toReportSent + 0.05} bands={SENT_BANDS} patch={<SentFix />} />
);

/* ------------------------------------------------------------------ */
/* 03  Procurement                                                     */
/* ------------------------------------------------------------------ */
const PURCHASE_BANDS = bandsY([40, 150, 218, 284, 364, H]);
const PurchasesFix: React.FC = () => (
  <>
    <Cover x={1010} y={449} w={82} h={22} color={dbgCover("#ffffff")} />
    <I x={988} y={450} w={100} align="right" size={14} weight={400} lineHeight={20} letterSpacing={0.014} color={INK}>
      €1.700,00
    </I>
  </>
);
const Purchases: React.FC<{ t: number }> = ({ t }) => (
  <Page t={t} def={S.purchases} at={T.toPurchases + 0.05} bands={PURCHASE_BANDS} patch={<PurchasesFix />} />
);

const REQUEST_BANDS: Band[] = [...bandsY([56, 226, 342, 640, 720], 0, 690), ...bandsY([206, 474, 616, 760], 690, W)];
const APPROVE_MODAL: Rect = { x: 510, y: 226, w: 420, h: 448 };
const Request: React.FC<{ t: number }> = ({ t }) => {
  const m = ease.out(seg(t, T.modalIn[0], T.modalIn[1])) * (1 - ease.inOut(seg(t, T.modalOut[0], T.modalOut[1])));
  return (
    <>
      <Page t={t} def={S.request} at={T.toRequest + 0.05} bands={REQUEST_BANDS} />
      <Scrim a={m} />
      <Modal def={S.approve} rect={APPROVE_MODAL} radius={11} p={m} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 04  Card ordering                                                   */
/* ------------------------------------------------------------------ */
const ORDER_BANDS: Band[] = [
  ...bandsY([56, 224, 362, 440, 556, 674, H], 0, 690),
  band(206, 360, 690, W), // shipping
  band(380, 482, 690, W), // standard limit
  band(488, 730, 690, W), // optional limits
  band(748, 850, 690, W), // restrictions
];
const USAGE_BANDS: Band[] = bandsY([206, 480, H], 690, W);

/** The order form (scrolls as one page; it is taller than the screen). */
const Order: React.FC<{ t: number }> = ({ t }) => {
  const scroll = ORDER_SCROLL * ease.inOut(seg(t, T.orderScroll[0], T.orderScroll[1]));
  const page = (def: ScreenDef, at?: number, bands?: Band[]) => (
    <div style={{ position: "absolute", left: 0, top: -scroll, width: W, height: def.h, background: "#fff" }}>
      <Page t={t} def={def} at={at} bands={bands} />
    </div>
  );
  const physical = page(S.orderPhysical, T.toOrder + 0.05, ORDER_BANDS);
  const recurrent = page(S.orderRecurrent, T.toVirtual[0] + 0.05, USAGE_BANDS);
  const oneTime = page(S.orderOneTime);
  // Card type has no designed menu: the value switches on click, and the
  // virtual card's usage options replace the shipping section.
  if (t < T.toVirtual[0]) return physical;
  if (t < T.toOneTime[0]) {
    return (
      <Change t={t} at={T.toVirtual[0]} dur={0.14} from={physical}>
        {recurrent}
      </Change>
    );
  }
  return (
    <Change t={t} at={T.toOneTime[0]} dur={0.2} from={recurrent}>
      {oneTime}
    </Change>
  );
};

const LINKED_LIST: Band[] = [{ x: 0, y: 150, w: DRAWER_W, h: 460 }];
const OrderFlow: React.FC<{ t: number }> = ({ t }) => {
  const slide =
    t < T.linkedOut[0] ? ease.ios(seg(t, T.linkedIn[0], T.linkedIn[1])) : 1 - ease.inOut(seg(t, T.linkedOut[0], T.linkedOut[1]));
  const office = ease.inOut(seg(t, T.officeClick + 0.05, T.officeClick + 0.25));
  const layer = <DrawerOf def={S.linked1} />;
  return (
    <>
      <Order t={t} />
      <Scrim a={slide} />
      <Drawer p={slide}>
        {layer}
        <Rise t={t} layer={layer} bands={LINKED_LIST} at={T.linkedIn[0] + 0.18} frame={{ w: DRAWER_W, h: H }} />
        <Fade o={office}>
          <DrawerOf def={S.linked2} />
        </Fade>
      </Drawer>
    </>
  );
};

const ISSUED_BANDS = bandsY([320, 382, 432, 492, 580], 0, W);
const CardIssued: React.FC<{ t: number }> = ({ t }) => <Page t={t} def={S.cardIssued} at={T.toIssued + 0.05} bands={ISSUED_BANDS} />;

/* ------------------------------------------------------------------ */
/* 05  Card management                                                 */
/* ------------------------------------------------------------------ */
const LIST_TOP = 300;
const ROW_PITCH = 184;
const CARDS_BANDS = bandsY([40, 150, 218, LIST_TOP, 492, 676, 860, H]);
const FIRST_ROW_BAND = 3; // index of the first card row in CARDS_BANDS
const BAR: Rect = { x: 667.5, y: 394, w: 311.5, h: 8 };

/** Spending limit bars fill from the left as the list arrives. */
const LimitBars: React.FC<{ t: number }> = ({ t }) => {
  if (t >= T.bars[1] + 0.2 || t < T.toCards) return null;
  const at = T.toCards + 0.05;
  return (
    <>
      {[0, 1, 2].map((k) => {
        const rp = riseP(t, at, FIRST_ROW_BAND + k);
        const p = ease.inOut(seg(t, T.bars[0] + 0.1 * k, T.bars[1] - 0.2 + 0.1 * k));
        if (rp <= 0 || p >= 1) return null;
        const y = BAR.y + ROW_PITCH * k;
        return (
          <div
            key={k}
            style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity: rp, transform: `translateY(${10 * (1 - rp)}px)` }}
          >
            <Cover x={BAR.x - 2} y={y - 2} w={BAR.w + 4} h={BAR.h + 4} color="#ffffff" />
            <Cover x={BAR.x} y={y} w={BAR.w} h={BAR.h} radius={4} color={TRACK} />
            {p > 0 && <Sprite def={S.cards} x={BAR.x} y={y} w={BAR.w * p} h={BAR.h} style={{ borderRadius: 4 }} />}
          </div>
        );
      })}
    </>
  );
};

/** Charlie Weitkamp's new card arrives at the top; the others move down a row. */
const CardsList: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.newCard[0]) {
    return (
      <>
        <Page t={t} def={S.cards} at={T.toCards + 0.05} bands={CARDS_BANDS} />
        <LimitBars t={t} />
      </>
    );
  }
  if (t >= T.newCard[1]) return <ScreenImg def={S.cardsNew} />;
  const ins = ease.ios(seg(t, T.newCard[0], T.newCard[1]));
  const listH = H - LIST_TOP;
  return (
    <>
      <ScreenImg def={S.cards} />
      <div style={{ position: "absolute", left: SIDEBAR, top: LIST_TOP, width: W - SIDEBAR, height: listH, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: -SIDEBAR, top: -LIST_TOP, width: W, height: H }}>
          <Cover x={SIDEBAR} y={LIST_TOP} w={W - SIDEBAR} h={listH} color="#ffffff" />
          <Sprite def={S.cards} x={SIDEBAR} y={LIST_TOP} w={W - SIDEBAR} h={listH} at={[SIDEBAR, LIST_TOP + ROW_PITCH * ins]} />
          <Sprite
            def={S.cardsNew}
            x={SIDEBAR}
            y={LIST_TOP}
            w={W - SIDEBAR}
            h={ROW_PITCH + 8}
            style={{ opacity: seg(ins, 0.35, 1), transform: `translateY(${-8 * (1 - ins)}px)` }}
          />
        </div>
      </div>
    </>
  );
};

/** The virtual card drawer as Charlie's one-time card (approved correction). */
const VirtualFix: React.FC = () => (
  <>
    <Cover x={80} y={316} w={320} h={24} color={dbgCover("#ffffff")} />
    <div
      style={{
        position: "absolute",
        left: 40,
        top: 317,
        width: 400,
        height: 20,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 8,
        fontFamily: INTER,
        color: dbg(INK),
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ fontSize: 12, fontWeight: 500, letterSpacing: 0.06, lineHeight: "16px" }}>Virtual (One-time)</span>
      <span style={{ fontSize: 14, fontWeight: 600, letterSpacing: 0.014, lineHeight: "20px" }}>***2536</span>
    </div>
    <Cover x={98} y={562} w={130} h={21} color={dbgCover("#ffffff")} />
    <I x={100} y={565.5} size={14} weight={500} lineHeight={16} letterSpacing={0.014} color={INK}>
      Charlie Weitkamp
    </I>
  </>
);

// card graphic, its labels, the actions, then the rows (drawer coordinates)
const CARD_DRAWER_BANDS: Band[] = [
  { x: 0, y: 96, w: DRAWER_W, h: 208, scale: 0.94 },
  { x: 0, y: 304, w: DRAWER_W, h: 64 },
  { x: 0, y: 396, w: DRAWER_W, h: 108 },
  { x: 0, y: 512, w: DRAWER_W, h: 88 },
  { x: 0, y: 600, w: DRAWER_W, h: 72 },
  { x: 0, y: 672, w: DRAWER_W, h: 72 },
  { x: 0, y: 744, w: DRAWER_W, h: 76 },
];
const CardDrawer: React.FC<{ t: number; def: ScreenDef; at: number; fix?: React.ReactNode }> = ({ t, def, at, fix }) => {
  const layer = (
    <>
      <DrawerOf def={def} />
      {fix}
    </>
  );
  return (
    <>
      {layer}
      <Rise t={t} layer={layer} bands={CARD_DRAWER_BANDS} at={at} step={0.07} dur={0.5} frame={{ w: DRAWER_W, h: H }} />
    </>
  );
};

const CardsFlow: React.FC<{ t: number }> = ({ t }) => {
  const vIn = ease.ios(seg(t, T.virtualIn[0], T.virtualIn[1]));
  const vOut = ease.inOut(seg(t, T.virtualOut[0], T.virtualOut[1]));
  const pIn = ease.ios(seg(t, T.physicalIn[0], T.physicalIn[1]));
  const virtual = vIn * (1 - vOut);
  return (
    <>
      <CardsList t={t} />
      <Scrim a={Math.max(t < T.physicalIn[0] ? virtual : 0, pIn)} />
      {t < T.virtualOut[1] && (
        <Drawer p={virtual}>
          <CardDrawer t={t} def={S.virtualCard} at={T.virtualIn[0] + 0.15} fix={<VirtualFix />} />
        </Drawer>
      )}
      <Drawer p={pIn}>
        <CardDrawer t={t} def={S.physicalCard} at={T.physicalIn[0] + 0.15} />
      </Drawer>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* The flow                                                            */
/* ------------------------------------------------------------------ */
const Flow: React.FC<{ t: number }> = ({ t }) => {
  // 01 Accounts -> Main Account
  if (t < T.toMain) return <Accounts />;
  if (t < T.toExpenses) {
    return (
      <Change t={t} at={T.toMain} from={<Accounts />}>
        <MainAccount t={t} />
      </Change>
    );
  }
  // 02 Expenses: dashboard, All Reports, the drawer, the report and its submission
  if (t < T.toAll) {
    return (
      <Change t={t} at={T.toExpenses} from={<MainAccount t={t} />}>
        <Expenses t={t} def={S.expSubmitted} at={T.toExpenses + 0.05} />
      </Change>
    );
  }
  if (t < T.toReport) {
    return (
      <Change t={t} at={T.toAll} from={<Expenses t={t} def={S.expSubmitted} at={T.toExpenses + 0.05} />}>
        <ExpenseFlow t={t} />
      </Change>
    );
  }
  if (t < T.toReportSent) {
    return (
      <Change t={t} at={T.toReport} dur={0.25} from={<ExpenseFlow t={t} />}>
        <Report t={t} />
      </Change>
    );
  }
  if (t < T.toExpAfter) {
    return (
      <Change t={t} at={T.toReportSent} from={<Report t={t} />}>
        <ReportSent t={t} />
      </Change>
    );
  }
  // 03 Procurement
  if (t < T.toPurchases) {
    return (
      <Change t={t} at={T.toExpAfter} from={<ReportSent t={t} />}>
        <Expenses t={t} def={S.expAfter} at={T.toExpAfter + 0.05} />
      </Change>
    );
  }
  if (t < T.toRequest) {
    return (
      <Change t={t} at={T.toPurchases} from={<Expenses t={t} def={S.expAfter} at={T.toExpAfter + 0.05} />}>
        <Purchases t={t} />
      </Change>
    );
  }
  if (t < T.toOrder) {
    return (
      <Change t={t} at={T.toRequest} from={<Purchases t={t} />}>
        <Request t={t} />
      </Change>
    );
  }
  // 04 Card ordering
  if (t < T.toIssued) {
    return (
      <Change t={t} at={T.toOrder} from={<Request t={t} />}>
        <OrderFlow t={t} />
      </Change>
    );
  }
  if (t < T.toCards) {
    return (
      <Change t={t} at={T.toIssued} dur={0.25} from={<OrderFlow t={t} />}>
        <CardIssued t={t} />
      </Change>
    );
  }
  // 05 Card management
  return (
    <Change t={t} at={T.toCards} from={<CardIssued t={t} />}>
      <CardsFlow t={t} />
    </Change>
  );
};

export const Treezor: React.FC<WalkthroughProps> = ({ background = PAGE }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  // 1440 x 900 pt at 1.8x on the 2880 x 1800 canvas (margins 144 / 90 px)
  const scale = (1.8 * width) / 2880;
  return (
    <DesktopStage t={t} width={width} height={height} scale={scale} background={background} camera={CAMERA}>
      <Flow t={t} />
      <Micro t={t} />
      <Cursor t={t} start={CURSOR_START} moves={MOVES} clicks={CLICKS} showAt={T.cursorIn} />
    </DesktopStage>
  );
};

