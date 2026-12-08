import React from "react";
import { Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { Band, Cover, ScreenDef, ScreenImg, ScreenView, Sprite, VIEW_H, VIEW_W } from "../../engine/Screen";
import { Donut, Text } from "../../engine/Bits";
import { ProgressBar, SemiGauge } from "../../engine/Charts";
import { Push, Stage } from "../../engine/Stage";
import { TouchIndicator } from "../../engine/Touch";
import { ease, lerp, pop, pressAmount, seg } from "../../engine/time";
import { WalkthroughProps } from "../../engine/variants";
import {
  ACCOUNTS,
  ACCOUNTS_TOTAL,
  CAMERA,
  CARD_STRIDE,
  CAROUSEL_MAX,
  CAROUSEL_STOPS,
  CATEGORIES,
  CHIP,
  DATE_AFTER,
  MONESE_OFFSET,
  OTHER_SPENDING,
  SCORE_AFTER,
  SCORE_BEFORE,
  SCORE_JAN,
  SCREENS as S,
  SCROLL,
  SWIPES,
  T,
  TAPS,
  TOTAL_SPENDING,
  USAGE_PCT,
} from "./timeline";
import {
  CARD,
  CARD_GREY,
  CAT,
  CHART_DOTTED,
  CHART_GREEN,
  DOT_OFF,
  GAUGE_BANDS,
  INDIGO,
  INK,
  MUTED,
  ROBOTO,
  RUBIK,
  SHEET_BLACK,
  TRACK,
  USAGE,
} from "./theme";

// Same page colour as TUI and Nobo. Alpha renders pass "transparent".
const PAGE = "#faf9f7";

// Debug: draw every rebuilt text in red over the design (no covers), to check alignment.
const DEBUG_TEXT = false;
const dbg = (c: string) => (DEBUG_TEXT ? "rgba(255,0,0,0.75)" : c);
const W = DEBUG_TEXT ? "transparent" : "#ffffff"; // covers sit on white surfaces
type TextProps = Omit<React.ComponentProps<typeof Text>, "family">;
const R: React.FC<TextProps> = (p) => <Text family={RUBIK} {...p} color={dbg(p.color)} />;
const RB: React.FC<TextProps> = (p) => <Text family={ROBOTO} {...p} color={dbg(p.color)} />;

type Rect = { x: number; y: number; w: number; h: number };
type Range = readonly [number, number] | readonly number[];
const pushP = (t: number, [a, b]: Range) => ease.ios(seg(t, a, b));
const gbp0 = (n: number) => "£" + Math.round(n).toLocaleString("en-GB");

/** A value that follows a sequence of scrolls: [range, target] after a start value. */
const follow = (t: number, start: number, steps: [Range, number][], fn = ease.scroll) => {
  let v = start;
  for (const [[a, b], to] of steps) {
    if (t < a) break;
    v = lerp(v, to, fn(seg(t, a, b)));
  }
  return v;
};

/** The new screen fades in over the old one (tab switches). */
const Fade: React.FC<{ p: number; children: React.ReactNode }> = ({ p, children }) => (
  <div style={{ position: "absolute", inset: 0, opacity: p }}>{children}</div>
);

/** A round control dims while pressed (only the control: a circle of its size). */
const RoundPress: React.FC<{ x: number; y: number; d: number; amount: number; strength?: number }> = ({ x, y, d, amount, strength = 0.14 }) =>
  amount > 0 ? <Cover x={x} y={y} w={d} h={d} radius={d / 2} color={`rgba(0,0,0,${strength * amount})`} /> : null;

/** A light tint over a tapped card, row or chip, in its own shape. */
const Tint: React.FC<{ rect: Rect; amount: number; radius?: number; strength?: number }> = ({ rect, amount, radius = 0, strength = 0.05 }) =>
  amount > 0 ? <Cover {...rect} radius={radius} color={`rgba(0,0,0,${strength * amount})`} /> : null;

/**
 * A value changing in place: the old content fades out, then the new one fades
 * in, over an opaque cover in the surface colour. `f` 0..1.
 */
const Flip: React.FC<{ rect: Rect; f: number; from: React.ReactNode; to: React.ReactNode; rise?: number }> = ({ rect, f, from, to, rise = 3 }) => (
  <>
    <Cover {...rect} color={W} />
    {f < 0.5 ? (
      <div style={{ position: "absolute", inset: 0, opacity: 1 - ease.inOut(f * 2) }}>{from}</div>
    ) : (
      <div style={{ position: "absolute", inset: 0, opacity: ease.inOut(f * 2 - 1), transform: `translateY(${rise * (1 - ease.out(f * 2 - 1))}px)` }}>{to}</div>
    )}
  </>
);

/* ------------------------------------------------------------------ */
/* 01, 03  Home                                                        */
/* ------------------------------------------------------------------ */
const CARDS_TOP = 203; // card tops in the home frame
const MONZO = 1;
const MONESE = 5;
const CARD_COUNT = 7; // six accounts and "Connect account"
const DOTS_X = 187.5 - (16 * (CARD_COUNT - 1) + 8) / 2; // centred, 8 pt dots 16 pt apart as designed

/** The carousel's glide: eases in under the finger, keeps an even, moderate pace, then settles softly. */
const glide = Easing.bezier(0.42, 0.1, 0.28, 1);

/** Horizontal position of the carousel (0 = first card at the left margin). */
const carouselOffset = (t: number) => {
  let off: number = CAROUSEL_STOPS[0];
  T.swipes.forEach(([a, b], i) => {
    if (t >= a) off = lerp(CAROUSEL_STOPS[i], CAROUSEL_STOPS[i + 1], glide(seg(t, a, b)));
  });
  if (t >= T.swipeMonese[0]) off = lerp(CARD_STRIDE, MONESE_OFFSET, glide(seg(t, T.swipeMonese[0], T.swipeMonese[1])));
  return off;
};

/**
 * The card the indicator marks: the first card in view, 0..5 as the strip moves
 * one stride per card; over the last 80 pt of travel it hands over to
 * "Connect account" (6), which only comes fully into view at the end.
 */
const LAST_START = 5 * CARD_STRIDE;
const activeCard = (off: number) => (off <= LAST_START ? off / CARD_STRIDE : 5 + (off - LAST_START) / (CAROUSEL_MAX - LAST_START));

/** One account card on its own clean rounded frame; only its inside comes from the strip export. */
const AccountCard: React.FC<{ i: number; left: number; press: number }> = ({ i, left, press }) => {
  const h = i === 6 ? 149 : 151; // "Connect account" is 2 pt shorter in the design
  return (
    <div style={{ position: "absolute", left, top: CARDS_TOP, width: 200, height: h, borderRadius: 12, background: CARD, overflow: "hidden" }}>
      <Sprite def={S.carousel} x={16 + CARD_STRIDE * i + 4} y={20} w={192} h={h - 8} at={[4, 4]} />
      {press > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${0.06 * press})` }} />}
    </div>
  );
};

const Home: React.FC<{ t: number }> = ({ t }) => {
  const off = carouselOffset(t);
  const active = activeCard(off);
  return (
    <ScreenView
      def={S.home}
      content={
        <>
          {/* the carousel band, rebuilt */}
          <Cover x={0} y={195} w={VIEW_W} h={168} color={W} />
          {Array.from({ length: CARD_COUNT }, (_, i) => {
            const left = 16 + CARD_STRIDE * i - off;
            if (left > VIEW_W || left < -210) return null;
            const press = i === MONZO ? pressAmount(t, T.monzoPress) : i === MONESE ? pressAmount(t, T.monesePress) : 0;
            return <AccountCard key={i} i={i} left={left} press={press} />;
          })}
          {/* indicator: one dot per card (7; the design shows 5), the filled dot slides with the card in view */}
          <Cover x={120} y={372} w={135} h={16} color={W} />
          {Array.from({ length: CARD_COUNT }, (_, k) => (
            <Cover key={k} x={DOTS_X + 16 * k} y={376} w={8} h={8} radius={4} color={DOT_OFF} />
          ))}
          <Cover x={DOTS_X + 16 * active} y={376} w={8} h={8} radius={4} color={INK} />
          {/* Amazon: decimal point as on every other amount (design: -£240,40) */}
          <Cover x={276} y={497} w={68} h={17} color={W} />
          <R x={143} y={496} w={200} align="right" size={14} weight={400} lineHeight={19} letterSpacing={0.014} color={INK}>
            -£240.40
          </R>
        </>
      }
    />
  );
};

/* ------------------------------------------------------------------ */
/* 04  My Card                                                         */
/* ------------------------------------------------------------------ */
// The screen's content bands (403:26320), top to bottom; the status bar, the
// "My Card" header (to y 124) and the tab bar (from y 706) stay put.
const CARD_BANDS = [
  { y: 124, h: 216, rise: 16 }, // the virtual card
  { y: 340, h: 59, rise: 10 }, // Virtual ***2235, monthly credit limit
  { y: 399, h: 113, rise: 10 }, // Block, Lock, Details, See PIN
  { y: 512, h: 194, rise: 10 }, // Add to Apple Wallet, About this card, How does it work
];

/**
 * My Card with a short entrance: the card fades and rises into place, then the
 * controls and the rest follow, staggered. The screen is plain white, so each
 * band is drawn with multiply over a white cover: its white is invisible and
 * bands may overlap while they move without showing any box.
 */
const MyCard: React.FC<{ t: number }> = ({ t }) => {
  const start = T.cardEnter;
  if (t >= start + CARD_ENTER_END) return <ScreenImg def={S.card} />;
  return (
    <div style={{ position: "absolute", inset: 0, isolation: "isolate" }}>
      <ScreenImg def={S.card} />
      <Cover x={0} y={124} w={VIEW_W} h={582} color="#ffffff" />
      {CARD_BANDS.map((b, i) => {
        const delay = i === 0 ? 0 : 0.06 + 0.06 * i;
        const dur = i === 0 ? 0.45 : 0.38;
        const p = ease.out(seg(t, start + delay, start + delay + dur));
        if (p <= 0) return null;
        return (
          <Sprite
            key={i}
            def={S.card}
            x={0}
            y={b.y}
            w={VIEW_W}
            h={b.h}
            at={[0, b.y + b.rise * (1 - p)]}
            style={{ opacity: p, mixBlendMode: "multiply" }}
          />
        );
      })}
    </div>
  );
};
const CARD_ENTER_END = 0.06 + 0.06 * 3 + 0.38; // 0.62 s

/* ------------------------------------------------------------------ */
/* 02, 03  Account screens                                             */
/* ------------------------------------------------------------------ */
const Account: React.FC<{ def: ScreenDef; back?: number }> = ({ def, back = 0 }) => (
  <>
    <ScreenImg def={def} />
    <RoundPress x={16} y={52} d={32} amount={back} strength={0.16} />
  </>
);

/* ------------------------------------------------------------------ */
/* 05  Insights                                                        */
/* ------------------------------------------------------------------ */
const DONUT = { cx: 187.5, cy: 417, r: 85, width: 28 };
const CAT_TOP = 534; // first category row
const ROW = 95; // row pitch in both lists
const BAR_W = 311;
const ACCT_BAR_TOP = 1220;

const insightsScroll = (t: number) =>
  follow(t, 0, [
    [T.insScroll1, SCROLL.insCategories],
    [T.insScroll2, SCROLL.insAccounts],
    [T.insScroll3, SCROLL.insGroceries],
  ]);

/** When each category bar starts to grow: the first two with their rows, the rest as they scroll into view. */
const catBarStart = (i: number) => (i < 2 ? T.catReveal + 0.15 * i + 0.25 : T.insScroll1[0] + 0.45 + 0.1 * (i - 2));

const Insights: React.FC<{ t: number }> = ({ t }) => {
  const d = ease.inOut(seg(t, T.donut[0], T.donut[1]));
  const parts = [...CATEGORIES.map((c) => ({ value: c.amount, color: CAT[c.key] })), { value: OTHER_SPENDING, color: CAT.other }];
  return (
    <ScreenView
      def={S.insights}
      scroll={insightsScroll(t)}
      content={
        <>
          {/* donut: drawn in code, segments proportional to the categories (design: illustrative) */}
          <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={VIEW_W} height={600}>
            <circle cx={DONUT.cx} cy={DONUT.cy} r={DONUT.r} stroke={W} strokeWidth={36} fill="none" />
          </svg>
          {/* clockwise from just left of 6 o'clock, in the design's order */}
          <Donut cx={DONUT.cx} cy={DONUT.cy} r={DONUT.r} width={DONUT.width} parts={parts} p={d} gap={2} startDeg={103} />
          <Cover x={124} y={421} w={128} h={28} color={W} />
          <R x={87.5} y={419} w={200} align="center" size={24} weight={700} lineHeight={32} color={INK}>
            {gbp0(TOTAL_SPENDING * d)}
          </R>
          {/* categories: each row rises in, its bar grows to its share of the total */}
          <Cover x={17} y={CAT_TOP - 4} w={341} h={ROW * 5 + 8} color={W} />
          {CATEGORIES.map((c, i) => {
            const y = CAT_TOP + ROW * i;
            const rp = ease.out(seg(t, T.catReveal + 0.15 * i, T.catReveal + 0.15 * i + 0.4));
            const bp = ease.out(seg(t, catBarStart(i), catBarStart(i) + 0.7));
            if (rp <= 0) return null;
            return (
              <div key={c.key} style={{ position: "absolute", left: 17, top: y + 8 * (1 - rp), width: 341, height: ROW, opacity: rp, overflow: "hidden" }}>
                <Sprite def={S.insights} x={17} y={y} w={341} h={ROW} at={[0, 0]} />
                <Cover x={13} y={64} w={316} h={16} color={W} />
                <ProgressBar x={15} y={66} w={BAR_W} h={12} fill={(c.amount / TOTAL_SPENDING) * BAR_W * bp} color={CAT[c.key]} track={TRACK} />
              </div>
            );
          })}
          <Tint rect={{ x: 17, y: CAT_TOP, w: 341, h: ROW }} amount={pressAmount(t, T.groceriesPress)} />
          {/* spending by account: bars grow as the list comes into view */}
          {ACCOUNTS.map((v, j) => {
            const y = ACCT_BAR_TOP + ROW * j;
            const ap = ease.out(seg(t, T.acctBars + 0.09 * j, T.acctBars + 0.09 * j + 0.7));
            return (
              <React.Fragment key={j}>
                <Cover x={30} y={y - 2} w={316} h={16} color={W} />
                <ProgressBar x={32} y={y} w={BAR_W} h={12} fill={(v / ACCOUNTS_TOTAL) * BAR_W * ap} color={INDIGO} track={TRACK} />
              </React.Fragment>
            );
          })}
          {/* Salad ***345: plural (design: "11 transaction") */}
          <Cover x={87} y={1195} w={84} h={16} color={W} />
          <R x={88} y={1195} size={12} weight={400} lineHeight={16} letterSpacing={0.06} color={MUTED}>
            11 transactions
          </R>
        </>
      }
    />
  );
};

/* ------------------------------------------------------------------ */
/* 06, 08  iOS sheets (Groceries, Credit usage)                        */
/* ------------------------------------------------------------------ */
const SHEET_TOP = 51; // the sheet's edge in the design
const CARD_TOP = 41; // the screen behind the sheet, drawn as a grey card

/** The sheet, its top edge at `top`; children are in screen coordinates. */
const Sheet: React.FC<{ top: number; children: React.ReactNode }> = ({ top, children }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top,
      width: VIEW_W,
      height: VIEW_H - top,
      borderTopLeftRadius: 10,
      borderTopRightRadius: 10,
      overflow: "hidden",
      background: "#fff",
    }}
  >
    <div style={{ position: "absolute", left: 0, top: -top, width: VIEW_W, height: VIEW_H }}>{children}</div>
  </div>
);

/** The screen behind the sheet steps back into the grey card at the top, as the design draws it. */
const BehindSheet: React.FC<{ p: number; children: React.ReactNode }> = ({ p, children }) => {
  const scale = 1 - (32 / 375) * p; // 375 -> 343 pt
  return (
    <div style={{ position: "absolute", inset: 0, background: SHEET_BLACK }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "50% 0",
          transform: `translateY(${CARD_TOP * p}px) scale(${scale})`,
          borderRadius: (10 * p) / scale,
          overflow: "hidden",
        }}
      >
        {children}
        {/* iOS drops the status bar from the screen behind (the sheet's own shows above) */}
        <Cover x={0} y={0} w={VIEW_W} h={44} color="#ffffff" style={{ opacity: ease.out(Math.min(1, p * 2)) }} />
        <Cover x={0} y={0} w={VIEW_W} h={VIEW_H} color={CARD_GREY} style={{ opacity: p }} />
      </div>
    </div>
  );
};

const SheetOver: React.FC<{ shown: number; behind: React.ReactNode; children: React.ReactNode }> = ({ shown, behind, children }) => (
  <>
    <BehindSheet p={shown}>{behind}</BehindSheet>
    <Sheet top={SHEET_TOP + (VIEW_H - SHEET_TOP) * (1 - shown)}>{children}</Sheet>
  </>
);

const Groceries: React.FC<{ t: number }> = ({ t }) => (
  <ScreenView
    def={S.groceries}
    scroll={follow(t, 0, [[T.grocScroll, SCROLL.groceries]])}
    content={
      <>
        {/* Sainsbury's, Fri Nov 09: a purchase, so the seven add up to £280 (design: +£37.00) */}
        <Cover x={280} y={929} w={64} h={18} color={W} />
        <R x={143} y={928} w={200} align="right" size={14} weight={400} lineHeight={19} letterSpacing={0.014} color={INK}>
          -£37.00
        </R>
      </>
    }
    header={<RoundPress x={16} y={81} d={32} amount={pressAmount(t, T.grocBackPress)} strength={0.1} />}
  />
);

/* ------------------------------------------------------------------ */
/* 07, 09  Credit Building: summary                                    */
/* ------------------------------------------------------------------ */
const GAUGE = { cx: 188.5, cy: 372, r: 120, width: 20 };
const KNOB_330 = 20.64; // degrees from the left end, as placed in 403:29127
const KNOB_604 = 123.7; // as placed in 403:29128

const creditScroll = (t: number) =>
  follow(t, 0, [
    [T.cbScroll1, SCROLL.cbFactors],
    [T.cbScroll2, SCROLL.cbScore],
    [T.cbScroll3, 0],
  ]);

/** Score, knob angle and how far each label shows, at time t. */
const scoreAt = (t: number) => {
  if (t < T.scoreCount[0]) {
    const c = ease.out(seg(t, T.gaugeCount[0], T.gaugeCount[1]));
    return { score: t < T.gaugeCount[0] ? null : Math.round(SCORE_BEFORE * c), knob: KNOB_330 * c, knobIn: seg(t, T.gaugeCount[0], T.gaugeCount[0] + 0.15) };
  }
  // months later: slow, deliberate; number and knob move together
  const e = ease.inOut(seg(t, T.scoreCount[0], T.scoreCount[1]));
  return { score: Math.round(lerp(SCORE_BEFORE, SCORE_AFTER, e)), knob: lerp(KNOB_330, KNOB_604, e), knobIn: 1 };
};

const FACTOR = { usage: 507, publicRecords: 685, payment: 774, electoral: 863 }; // status line tops
const statusRect = (y: number): Rect => ({ x: 88, y: y - 1, w: 170, h: 18 });

const CreditSummary: React.FC<{ t: number }> = ({ t }) => {
  const sweep = ease.inOut(seg(t, T.gaugeSweep[0], T.gaugeSweep[1]));
  const { score, knob, knobIn } = scoreAt(t);
  const labelIn = ease.out(seg(t, T.gaugeLabel[0], T.gaugeLabel[1]));
  const swap = seg(t, T.scoreLabel[0], T.scoreLabel[1]);
  const flip = (i: number) => seg(t, T.flips[i], T.flips[i] + 0.4);
  const sprite = (def: ScreenDef, y: number) => <Sprite def={def} {...statusRect(y)} />;
  const landed = seg(t, T.scoreCount[1] - 0.05, T.scoreCount[1] + 0.3);
  return (
    <ScreenView
      def={S.credit330}
      scroll={creditScroll(t)}
      content={
        <>
          {/* the gauge, number and label, drawn in code */}
          <Cover x={40} y={238} w={297} h={146} color={W} />
          <SemiGauge
            {...GAUGE}
            bands={GAUGE_BANDS}
            sweep={sweep}
            knob={score === null ? null : knob}
            knobOpacity={knobIn}
            knobScale={1 + 0.12 * Math.sin(Math.PI * landed)}
          />
          {score !== null && (
            <R x={128.67} y={305.86} w={119.65} align="center" size={24} weight={700} lineHeight={32} color={INK}>
              {score}
            </R>
          )}
          {labelIn > 0 && swap < 1 && (
            <R x={88.5} y={345.86 + 4 * (1 - labelIn)} w={200} align="center" size={24} weight={600} lineHeight={32} color={INK} style={{ opacity: labelIn * (1 - ease.inOut(Math.min(1, swap * 2))) }}>
              Needs work
            </R>
          )}
          {swap > 0.5 && (
            <R
              x={88.5}
              y={345.86}
              w={200}
              align="center"
              size={24}
              weight={600}
              lineHeight={32}
              color={INK}
              style={{ opacity: ease.inOut(swap * 2 - 1), transform: `scale(${0.94 + 0.06 * pop(swap * 2 - 1, 0.08)})` }}
            >
              Good
            </R>
          )}
          {/* credit factors change one by one as the score climbs (statuses from 403:29128) */}
          <Flip rect={statusRect(FACTOR.electoral)} f={flip(0)} from={sprite(S.credit330, FACTOR.electoral)} to={sprite(S.credit604, FACTOR.electoral)} />
          <Flip
            rect={statusRect(FACTOR.usage)}
            f={flip(1)}
            from={
              // the Credit usage screen's 32% (design row: "6 % used")
              <R x={89} y={FACTOR.usage} size={12} weight={400} lineHeight={16} letterSpacing={0.06} color={MUTED}>
                {USAGE_PCT} % used
              </R>
            }
            to={sprite(S.credit604, FACTOR.usage)}
          />
          <Flip rect={statusRect(FACTOR.publicRecords)} f={flip(2)} from={sprite(S.credit330, FACTOR.publicRecords)} to={sprite(S.credit604, FACTOR.publicRecords)} />
          <Flip rect={statusRect(FACTOR.payment)} f={flip(3)} from={sprite(S.credit330, FACTOR.payment)} to={sprite(S.credit604, FACTOR.payment)} />
          {/* the report refreshes: a later date (design: 09 Dec 2025 on both screens) */}
          <Flip
            rect={{ x: 60, y: 974, w: 257, h: 18 }}
            f={seg(t, T.dateChange[0], T.dateChange[1])}
            from={<Sprite def={S.credit330} x={60} y={974} w={257} h={18} />}
            to={
              <R x={17} y={975} w={343} align="center" size={12} weight={400} lineHeight={16} letterSpacing={0.06} color={MUTED}>
                Last updated: {DATE_AFTER}
              </R>
            }
          />
          <Tint rect={{ x: 17, y: 466, w: 343, h: 73 }} radius={12} amount={pressAmount(t, T.usagePress)} />
          <Tint rect={{ x: CHIP.help.x, y: CHIP.y, w: CHIP.help.w, h: CHIP.h }} radius={16} amount={pressAmount(t, T.helpPress)} strength={0.07} />
        </>
      }
    />
  );
};

/* ------------------------------------------------------------------ */
/* 08  Credit usage                                                    */
/* ------------------------------------------------------------------ */
const USAGE_BAR = { x: 16, y: 269, seg: 57.17, h: 8 };
const USAGE_KNOB_X = 102; // centre, as placed in the design

const CreditUsage: React.FC<{ t: number }> = ({ t }) => {
  const u = ease.inOut(seg(t, T.usageFill[0], T.usageFill[1]));
  const kx = lerp(USAGE_BAR.x, USAGE_KNOB_X, u);
  const zone = kx < USAGE_BAR.x + USAGE_BAR.seg ? USAGE.low : kx < USAGE_BAR.x + 2 * USAGE_BAR.seg ? USAGE.moderate : USAGE.high;
  const b = USAGE_BAR;
  return (
    <>
      <ScreenImg def={S.usage} />
      <Cover x={15} y={189} w={92} h={32} color={W} />
      <R x={16} y={185} size={33} weight={700} lineHeight={39} letterSpacing={0.0825} color={INK}>
        {Math.round(USAGE_PCT * u)}%
      </R>
      <Cover x={0} y={259} w={210} h={28} color={W} />
      <Cover x={b.x} y={b.y} w={b.seg} h={b.h} color={USAGE.low} style={{ borderTopLeftRadius: 4, borderBottomLeftRadius: 4 }} />
      <Cover x={b.x + b.seg} y={b.y} w={b.seg} h={b.h} color={USAGE.moderate} />
      <Cover x={b.x + 2 * b.seg} y={b.y} w={b.seg} h={b.h} color={USAGE.high} style={{ borderTopRightRadius: 4, borderBottomRightRadius: 4 }} />
      <div style={{ position: "absolute", left: kx - 10, top: b.y + b.h / 2 - 10, width: 20, height: 20, borderRadius: 10, boxSizing: "border-box", border: `4px solid ${zone}`, background: "#fff" }} />
      <RoundPress x={16} y={81} d={32} amount={pressAmount(t, T.usageBackPress)} strength={0.1} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 10  Help to improve                                                 */
/* ------------------------------------------------------------------ */
const Help: React.FC<{ t: number }> = ({ t }) => (
  <ScreenView
    def={S.help}
    scroll={follow(t, 0, [
      [T.helpScroll1, SCROLL.help],
      [T.helpScroll2, 0],
    ])}
    content={<Tint rect={{ x: CHIP.history.x, y: CHIP.y, w: CHIP.history.w, h: CHIP.h }} radius={16} amount={pressAmount(t, T.historyPress)} strength={0.07} />}
  />
);

/* ------------------------------------------------------------------ */
/* 11  Score history                                                   */
/* ------------------------------------------------------------------ */
// The design's axis marks the band limits of a 999 scale (999/960/880/720/560/0)
// while the screen reads 604 / 710; the video uses the same limits on the 710
// scale, one row per band, and plots the scores on it.
const AXIS = [710, 627, 603, 565, 560, 0];
const AXIS_ROW = (k: number) => 365 + 32 * k; // label centres
const scoreY = (v: number) => {
  for (let k = 0; k < AXIS.length - 1; k++) {
    const hi = AXIS[k];
    const lo = AXIS[k + 1];
    if (v <= hi && v >= lo) return lerp(AXIS_ROW(k + 1), AXIS_ROW(k), (v - lo) / (hi - lo));
  }
  return AXIS_ROW(AXIS.length - 1);
};
const GRID_X = [105.75, 178.5, 251.25, 324]; // Nov, Dec, Jan, Feb
const PT = {
  nov: [GRID_X[0], scoreY(SCORE_BEFORE)],
  dec: [GRID_X[1], scoreY(SCORE_BEFORE)],
  jan: [GRID_X[2], scoreY(SCORE_JAN)],
  feb: [GRID_X[3], scoreY(SCORE_AFTER)],
} as const;

const History: React.FC<{ t: number }> = ({ t }) => {
  const p = ease.inOut(seg(t, T.chartDraw[0], T.chartDraw[1]));
  const reveal = lerp(GRID_X[0] - 2, GRID_X[3] + 2, p);
  const tip = seg(t, T.tooltip[0], T.tooltip[1]);
  const ring = seg(t, T.endRing[0], T.endRing[1]);
  const [jx, jy] = PT.jan;
  const [fx, fy] = PT.feb;
  return (
    <>
      <ScreenImg def={S.history} />
      {/* y axis on the 710 scale */}
      <Cover x={32} y={356} w={26} h={178} color={W} />
      {AXIS.map((v, k) => (
        <RB key={v} x={33} y={AXIS_ROW(k) - 8} size={10} weight={400} lineHeight={16} letterSpacing={0.4} color={INK}>
          {v}
        </RB>
      ))}
      {/* plot area, redrawn: grid, line, tooltip */}
      <Cover x={58} y={344} w={288} h={192} color={W} />
      <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={VIEW_W} height={600}>
        {GRID_X.map((x) => (
          <line key={x} x1={x} y1={357} x2={x} y2={533} stroke="rgba(0,0,0,0.6)" strokeWidth={1} strokeDasharray="5 5" strokeDashoffset={2.5} />
        ))}
        <defs>
          <clipPath id="history-reveal">
            <rect x={0} y={340} width={reveal} height={200} />
          </clipPath>
        </defs>
        <g clipPath="url(#history-reveal)">
          <line x1={PT.nov[0]} y1={PT.nov[1]} x2={PT.dec[0]} y2={PT.dec[1]} stroke={CHART_DOTTED} strokeWidth={1} strokeDasharray="2 2" />
          <polyline points={[PT.dec, PT.jan, PT.feb].map((q) => q.join(",")).join(" ")} stroke={CHART_GREEN} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        </g>
        {ring > 0 && (
          <circle cx={fx} cy={fy} r={7.5} fill="#fff" stroke={CHART_GREEN} strokeWidth={3} transform={`translate(${fx} ${fy}) scale(${pop(ring, 0.2)}) translate(${-fx} ${-fy})`} />
        )}
      </svg>
      {/* the tapped point's tooltip ("balance on tap"), on January */}
      {tip > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: seg(tip, 0, 0.4) }}>
          <div style={{ position: "absolute", left: jx - 8, top: jy - 8, width: 16, height: 16, borderRadius: 8, boxSizing: "border-box", border: `1px solid ${INK}`, background: "#fff", transform: `scale(${pop(tip, 0.2)})` }}>
            <div style={{ position: "absolute", left: 3, top: 3, width: 8, height: 8, borderRadius: 4, background: INK }} />
          </div>
          <div
            style={{
              position: "absolute",
              left: jx - 44,
              top: jy - 72,
              width: 88,
              height: 48,
              borderRadius: 8,
              background: "#fff",
              boxShadow: "0 4px 4px rgba(0,0,0,0.05)",
              transform: `translateY(${4 * (1 - ease.out(tip))}px)`,
            }}
          >
            <RB x={8} y={8} size={10} weight={400} lineHeight={16} letterSpacing={0.4} color={INK}>
              {SCORE_JAN}
            </RB>
            <RB x={8} y={24} size={10} weight={400} lineHeight={16} letterSpacing={0.4} color={INK}>
              01.01.2026
            </RB>
          </div>
        </div>
      )}
      <Cover x={60} y={620} w={257} h={18} color={W} />
      <R x={17} y={621} w={343} align="center" size={12} weight={400} lineHeight={16} letterSpacing={0.06} color={MUTED}>
        Last updated: {DATE_AFTER}
      </R>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* The flow                                                            */
/* ------------------------------------------------------------------ */
const Flow: React.FC<{ t: number }> = ({ t }) => {
  const home = <Home t={t} />;
  // 01 -> 02 -> 01: Monzo
  if (t < T.pushMonzo[0]) return home;
  if (t < T.pushMonzo[1]) return <Push p={pushP(t, T.pushMonzo)} from={home} to={<Account def={S.monzo} />} />;
  const monzo = <Account def={S.monzo} back={pressAmount(t, T.monzoBackPress)} />;
  if (t < T.popMonzo[0]) return monzo;
  if (t < T.popMonzo[1]) return <Push p={1 - pushP(t, T.popMonzo)} from={home} to={monzo} />;
  // 03: carousel to Monese
  if (t < T.pushMonese[0]) return home;
  const monese = <Account def={S.monese} />;
  if (t < T.pushMonese[1]) return <Push p={pushP(t, T.pushMonese)} from={home} to={monese} />;
  // 04: My Card from the tab bar
  if (t < T.toCard[0]) return monese;
  const card = <MyCard t={t} />;
  if (t < T.toCard[1])
    return (
      <>
        {monese}
        <Fade p={ease.out(seg(t, T.toCard[0], T.toCard[1]))}>{card}</Fade>
      </>
    );
  // 05: Insights
  if (t < T.toInsights[0]) return card;
  const insights = <Insights t={t} />;
  if (t < T.toInsights[1])
    return (
      <>
        {card}
        <Fade p={ease.out(seg(t, T.toInsights[0], T.toInsights[1]))}>{insights}</Fade>
      </>
    );
  // 06: Groceries sheet
  if (t < T.groceriesUp[0]) return insights;
  if (t < T.groceriesDown[1]) {
    const shown = pushP(t, T.groceriesUp) * (1 - pushP(t, T.groceriesDown));
    return (
      <SheetOver shown={shown} behind={insights}>
        <Groceries t={t} />
      </SheetOver>
    );
  }
  // 07: Credit Building
  if (t < T.toCredit[0]) return insights;
  const credit = <CreditSummary t={t} />;
  if (t < T.toCredit[1])
    return (
      <>
        {insights}
        <Fade p={ease.out(seg(t, T.toCredit[0], T.toCredit[1]))}>{credit}</Fade>
      </>
    );
  // 08: Credit usage sheet
  if (t < T.usageUp[0]) return credit;
  if (t < T.usageDown[1]) {
    const shown = pushP(t, T.usageUp) * (1 - pushP(t, T.usageDown));
    return (
      <SheetOver shown={shown} behind={credit}>
        <CreditUsage t={t} />
      </SheetOver>
    );
  }
  // 09: months later, back on the summary
  if (t < T.toHelp[0]) return credit;
  // 10: Help to improve
  const help = <Help t={t} />;
  if (t < T.toHelp[1])
    return (
      <>
        {credit}
        <Fade p={ease.out(seg(t, T.toHelp[0], T.toHelp[1]))}>{help}</Fade>
      </>
    );
  if (t < T.toHistory[0]) return help;
  // 11: Score history
  const history = <History t={t} />;
  if (t < T.toHistory[1])
    return (
      <>
        {help}
        <Fade p={ease.out(seg(t, T.toHistory[0], T.toHistory[1]))}>{history}</Fade>
      </>
    );
  return history;
};

/** How far a sheet's black status bar has replaced the screen's own, 0..1. */
const sheetness = (t: number) => {
  if (t >= T.groceriesUp[0] && t < T.groceriesDown[1]) return pushP(t, T.groceriesUp) * (1 - pushP(t, T.groceriesDown));
  if (t >= T.usageUp[0] && t < T.usageDown[1]) return pushP(t, T.usageUp) * (1 - pushP(t, T.usageDown));
  return 0;
};

const SheetStatusBar: React.FC<{ t: number }> = ({ t }) => {
  const d = sheetness(t);
  return d > 0 ? <Band def={S.groceries} y0={0} y1={CARD_TOP} top={0} style={{ opacity: d }} /> : null;
};

export const Salad: React.FC<WalkthroughProps> = ({ background = PAGE }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  return (
    <Stage t={t} width={width} height={height} scale={2} background={background} camera={CAMERA}>
      <Flow t={t} />
      <SheetStatusBar t={t} />
      <TouchIndicator t={t} taps={TAPS} swipes={SWIPES} />
    </Stage>
  );
};
