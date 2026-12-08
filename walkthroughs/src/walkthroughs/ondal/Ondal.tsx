import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Band, Cover, ScreenDef, ScreenImg, Sprite, VIEW_H, VIEW_W } from "../../engine/Screen";
import { Text } from "../../engine/Bits";
import { KeyPress } from "../../engine/Controls";
import { Push, Stage } from "../../engine/Stage";
import { TouchIndicator } from "../../engine/Touch";
import { ease, lerp, pop, pressAmount, seg } from "../../engine/time";
import { WalkthroughProps } from "../../engine/variants";
import {
  CAMERA,
  INSTALMENT_1,
  INSTALMENT_2,
  OWED_AFTER,
  OWED_BEFORE,
  PIN_DIGITS,
  pinKey,
  REPAY,
  SCREENS as S,
  SWIPES,
  T,
  TAPS,
  UPDATE_INSTALMENTS,
} from "./timeline";
import { CARD_GREY, gbpLoose, gbpWhole, INK, PIN_EMPTY, PIN_GREEN, POPPINS, SCRIM, SECONDARY, SHEET_BLACK } from "./theme";

// Same page colour as TUI, Nobo and Salad. Alpha renders pass "transparent".
const PAGE = "#faf9f7";

// Debug: draw every rebuilt text in red over the design (no covers), to check alignment.
const DEBUG_TEXT = false;
const dbg = (c: string) => (DEBUG_TEXT ? "rgba(255,0,0,0.75)" : c);
const dbgCover = (c: string) => (DEBUG_TEXT ? "transparent" : c);
const P: React.FC<Omit<React.ComponentProps<typeof Text>, "family">> = (p) => <Text family={POPPINS} {...p} color={dbg(p.color)} />;

type Rect = { x: number; y: number; w: number; h: number };
const pushP = (t: number, [a, b]: readonly number[]) => ease.ios(seg(t, a, b));
const W = VIEW_W;

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

/** A pressed control darkens in its own shape (no box around it). */
const Dim: React.FC<{ rect: Rect; amount: number; radius?: number; strength?: number }> = ({ rect, amount, radius = 8, strength = 0.14 }) =>
  amount > 0 ? <Cover {...rect} radius={radius} color={`rgba(0,0,0,${strength * amount})`} /> : null;

/**
 * Content entrance: each band fades in and rises `dy` points, one after the
 * other. The bands are drawn with multiply over a cover in the surface colour,
 * so overlapping white margins never hide a neighbour. `clip` keeps a pinned
 * bar (the tab bar) on top while bands move.
 */
const Rise: React.FC<{
  t: number;
  def: ScreenDef;
  bands: Rect[];
  at: number;
  step?: number;
  dur?: number;
  dy?: number;
  clip?: Rect;
  surface?: string;
}> = ({ t, def, bands, at, step = 0.06, dur = 0.42, dy = 10, clip = { x: 0, y: 0, w: W, h: VIEW_H }, surface = "#ffffff" }) => {
  const last = at + step * (bands.length - 1) + dur;
  if (t >= last) return null;
  return (
    <div style={{ position: "absolute", left: clip.x, top: clip.y, width: clip.w, height: clip.h, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -clip.x, top: -clip.y, width: W, height: VIEW_H }}>
        {bands.map((b, i) => (
          <Cover key={`c${i}`} {...b} color={surface} />
        ))}
        {bands.map((b, i) => {
          const p = ease.out(seg(t, at + i * step, at + i * step + dur));
          if (p <= 0) return null;
          return (
            <Sprite
              key={i}
              def={def}
              {...b}
              style={{ opacity: p, transform: `translateY(${dy * (1 - p)}px)`, mixBlendMode: "multiply" }}
            />
          );
        })}
      </div>
    </div>
  );
};

/** Crossfade one area from one export to another (state changes of a control). */
const Swap: React.FC<{ to: ScreenDef; rect: Rect; p: number; style?: React.CSSProperties }> = ({ to, rect, p, style }) =>
  p > 0 ? <Sprite def={to} {...rect} style={{ opacity: Math.min(1, p), ...style }} /> : null;

const Scrim: React.FC<{ a: number }> = ({ a }) => (a > 0 ? <Cover x={0} y={0} w={W} h={VIEW_H} color={`rgba(0,0,0,${SCRIM * a})`} /> : null);

/**
 * A bottom drawer exported on its own. Figma anti-aliases its top corners
 * against the scrim, so the corners are drawn here in the drawer's colour and
 * the export is used only inside them. Children are in the drawer's coordinates.
 */
const Drawer: React.FC<{ def: ScreenDef; y: number; radius: number; children?: React.ReactNode }> = ({ def, y, radius, children }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: y,
      width: W,
      height: def.h,
      borderTopLeftRadius: radius,
      borderTopRightRadius: radius,
      overflow: "hidden",
      background: "#ffffff",
    }}
  >
    <Sprite def={def} x={radius} y={0} w={W - 2 * radius} h={radius} />
    <Sprite def={def} x={0} y={radius} w={W} h={def.h - radius} />
    {children}
  </div>
);

/* ------------------------------------------------------------------ */
/* iOS modal sheet (My Money, Loan repayment)                          */
/* ------------------------------------------------------------------ */
const SHEET_TOP = 51; // the sheet's edge in the design
const CARD_TOP = 41; // the screen behind the sheet, drawn as a grey card

/** The sheet, its top edge at `top`; children are in screen coordinates. */
const Sheet: React.FC<{ top: number; radius?: number; children: React.ReactNode }> = ({ top, radius = 10, children }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top,
      width: W,
      height: VIEW_H - top,
      borderTopLeftRadius: radius,
      borderTopRightRadius: radius,
      overflow: "hidden",
      background: "#ffffff",
    }}
  >
    <div style={{ position: "absolute", left: 0, top: -top, width: W, height: VIEW_H }}>{children}</div>
  </div>
);

/** The screen behind the sheet steps back into the grey card at the top, as designed. */
const BehindSheet: React.FC<{ p: number; children: React.ReactNode }> = ({ p, children }) => {
  const scale = 1 - (32 / 375) * p; // 375 -> 343 pt, the design's background card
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
          background: "#ffffff",
        }}
      >
        {children}
        <Cover x={0} y={0} w={W} h={VIEW_H} color={CARD_GREY} style={{ opacity: p }} />
      </div>
    </div>
  );
};

/** The sheet's own content: the export below its edge, on white. */
const SheetContent: React.FC<{ def: ScreenDef; children?: React.ReactNode }> = ({ def, children }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: W, height: VIEW_H, background: "#ffffff" }}>
    <Band def={def} y0={SHEET_TOP} y1={def.h} top={SHEET_TOP}>
      {children}
    </Band>
  </div>
);

/** Sheet over a screen (rising with p), or growing into a full screen that pushes in (q). */
const SheetFlow: React.FC<{ p: number; q: number; behind: React.ReactNode; sheet: React.ReactNode; next: React.ReactNode }> = ({ p, q, behind, sheet, next }) => (
  <>
    <BehindSheet p={p}>{behind}</BehindSheet>
    <Sheet top={SHEET_TOP * (1 - q) + (VIEW_H - SHEET_TOP) * (1 - p)} radius={10 * (1 - q)}>
      {q > 0 ? <Push p={q} from={sheet} to={next} /> : sheet}
    </Sheet>
  </>
);

/* ------------------------------------------------------------------ */
/* 01  Home                                                            */
/* ------------------------------------------------------------------ */
const Home: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ScreenImg def={S.home} />
    {/* Money: the purple circle darkens while pressed */}
    <Dim rect={{ x: 206, y: 136, w: 48, h: 48 }} radius={24} amount={pressAmount(t, T.moneyPress)} strength={0.12} />
  </>
);

/* ------------------------------------------------------------------ */
/* 02  My Money                                                        */
/* ------------------------------------------------------------------ */
const TILE = (i: number): Rect => ({ x: 0, y: 182 + 96 * i, w: W, h: 88 });
const MoneyBody: React.FC<{ t: number }> = ({ t }) => (
  <SheetContent def={S.money}>
    <Rise
      t={t}
      def={S.money}
      bands={[0, 1, 2, 3, 4].map(TILE).concat([{ x: 0, y: 662, w: W, h: 36 }])}
      at={T.tilesIn}
      clip={{ x: 0, y: 0, w: W, h: 698 }}
    />
    <Dim rect={{ x: 16, y: 185, w: 343, h: 80 }} radius={8} amount={pressAmount(t, T.gbpPress)} strength={0.05} />
  </SheetContent>
);

/* ------------------------------------------------------------------ */
/* 03  GBP wallet                                                      */
/* ------------------------------------------------------------------ */
const TABBAR_TOP = 706;
const Gbp: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ScreenImg def={S.gbp} />
    <Rise
      t={t}
      def={S.gbp}
      bands={[
        { x: 0, y: 112, w: W, h: 148 }, // flag, name, balance
        { x: 0, y: 282, w: W, h: 100 }, // actions
        { x: 0, y: 396, w: W, h: TABBAR_TOP - 396 }, // history, one block so its border stays whole
      ]}
      at={T.gbpIn}
      step={0.07}
      clip={{ x: 0, y: 0, w: W, h: TABBAR_TOP }}
    />
  </>
);

/* ------------------------------------------------------------------ */
/* 04, 14  My Loan                                                     */
/* ------------------------------------------------------------------ */
// The summary card's inside (its border and shadow stay put while rows rise)
const LOAN_BANDS: Rect[] = [196, 278, 356, 417, 478, 539, 598, 677].map((y, i, a) => ({
  x: 18,
  y,
  w: 339,
  h: (i < a.length - 1 ? a[i + 1] : TABBAR_TOP) - y,
}));
const REPAY_BTN: Rect = { x: 32, y: 280, w: 311, h: 48 };

const LoanFigures: React.FC<{ owed?: number; inst1?: number; inst2?: number }> = ({ owed, inst1, inst2 }) => (
  <>
    {owed !== undefined && (
      <>
        <Cover x={30} y={204} w={200} h={36} color={dbgCover("#ffffff")} />
        <P x={32} y={199.4} size={33} weight={700} lineHeight={50} letterSpacing={0.0825} color={INK}>
          {gbpWhole(owed)}
        </P>
      </>
    )}
    {inst1 !== undefined && (
      <>
        <Cover x={70} y={621} w={110} h={18} color={dbgCover("#ffffff")} />
        <P x={72} y={619.6} size={14} weight={500} lineHeight={21} letterSpacing={0.014} color={INK}>
          {gbpLoose(inst1)}
        </P>
      </>
    )}
    {inst2 !== undefined && (
      <>
        <Cover x={70} y={682} w={110} h={18} color={dbgCover("#ffffff")} />
        <P x={72} y={680.6} size={14} weight={500} lineHeight={21} letterSpacing={0.014} color={INK}>
          {gbpLoose(inst2)}
        </P>
      </>
    )}
  </>
);

const Loan: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ScreenImg def={S.loan} />
    <Rise t={t} def={S.loan} bands={LOAN_BANDS} at={T.loanIn} step={0.05} clip={{ x: 0, y: 0, w: W, h: TABBAR_TOP }} />
    <Dim rect={REPAY_BTN} amount={pressAmount(t, T.repayPress)} />
  </>
);

const LoanAfter: React.FC<{ t: number }> = ({ t }) => {
  const c = ease.inOut(seg(t, T.balanceCount[0], T.balanceCount[1]));
  const ci = ease.inOut(seg(t, T.instalments[0], T.instalments[1]));
  return (
    <>
      <ScreenImg def={S.loanAfter} />
      <LoanFigures
        owed={lerp(OWED_BEFORE, OWED_AFTER, c)}
        inst1={UPDATE_INSTALMENTS ? lerp(INSTALMENT_1.before, INSTALMENT_1.after, ci) : undefined}
        inst2={UPDATE_INSTALMENTS ? lerp(INSTALMENT_2.before, INSTALMENT_2.after, ci) : undefined}
      />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 05-06  Loan repayment amount (sheet)                                */
/* ------------------------------------------------------------------ */
const CHIPS: Rect = { x: 64, y: 282, w: 192, h: 46 }; // 100 %, 50 %, 25 %
const CHIP_50: Rect = { x: 133, y: 284, w: 58, h: 42 };
const CONTINUE_SHEET: Rect = { x: 16, y: 461, w: 343, h: 48 };

const AMOUNT: Rect = { x: 60, y: 176, w: 255, h: 46 }; // "256 GBP" / "128 GBP"

const RepayBody: React.FC<{ t: number }> = ({ t }) => {
  const sw = ease.inOut(seg(t, T.chipSwitch[0], T.chipSwitch[1]));
  const chipPop = seg(t, T.chipSwitch[0], T.chipSwitch[0] + 0.32);
  return (
    <SheetContent def={S.repay100}>
      {sw > 0 && (
        <>
          {/* the chip selection and the amount change together: a short crossfade
              between the two designed states, no intermediate figures */}
          <Swap to={S.repay50} rect={CHIPS} p={sw} />
          {chipPop < 1 && (
            <>
              <Cover {...CHIP_50} color="#ffffff" style={{ opacity: sw }} />
              <Sprite def={S.repay50} {...CHIP_50} style={{ opacity: sw, transform: `scale(${0.94 + 0.06 * pop(chipPop, 0.25)})` }} />
            </>
          )}
          {sw < 1 ? (
            <>
              <Cover {...AMOUNT} color="#ffffff" />
              {/* the old figure leaves a little ahead of the new one, so the two barely overlap */}
              <Sprite def={S.repay100} {...AMOUNT} style={{ opacity: 1 - seg(sw, 0, 0.6) }} />
              <Sprite def={S.repay50} {...AMOUNT} style={{ opacity: seg(sw, 0.3, 1) }} />
            </>
          ) : (
            <Sprite def={S.repay50} {...AMOUNT} />
          )}
        </>
      )}
      <Dim rect={CONTINUE_SHEET} amount={pressAmount(t, T.continuePress)} />
    </SheetContent>
  );
};

/* ------------------------------------------------------------------ */
/* 07  Payment method                                                  */
/* ------------------------------------------------------------------ */
const Method: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ScreenImg def={S.method} />
    <Rise
      t={t}
      def={S.method}
      bands={[
        { x: 0, y: 160, w: W, h: 52 }, // amount to pay
        { x: 0, y: 241, w: W, h: 100 },
        { x: 0, y: 350, w: W, h: 84 },
        { x: 0, y: 443, w: W, h: 84 },
        { x: 0, y: 536, w: W, h: 84 },
        { x: 0, y: 629, w: W, h: 101 },
      ]}
      at={T.methodIn}
      step={0.05}
    />
    <Dim rect={{ x: 16, y: 244, w: 343, h: 92 }} radius={8} amount={pressAmount(t, T.debitPress)} strength={0.05} />
  </>
);

/* ------------------------------------------------------------------ */
/* 08, 11  Select a card                                               */
/* ------------------------------------------------------------------ */
const CARD_PITCH = 88; // 72 pt row + 16 pt gap
const CONTINUE: Rect = { x: 15, y: 713, w: 345, h: 50 };
const CONTINUE_BTN: Rect = { x: 16, y: 714, w: 343, h: 48 };
const ADD_LINK: Rect = { x: 24, y: 432, w: 180, h: 32 };

const Cards: React.FC<{ t: number }> = ({ t }) => {
  const press = pressAmount(t, T.addCardPress, 0.18);
  return (
    <>
      <ScreenImg def={S.cards} />
      <Rise
        t={t}
        def={S.cards}
        bands={[
          { x: 0, y: 160, w: W, h: 82 },
          { x: 0, y: 248, w: W, h: 82 },
          { x: 0, y: 336, w: W, h: 82 },
          { x: 0, y: 424, w: W, h: 44 },
        ]}
        at={T.cardsIn}
        step={0.06}
      />
      {/* a text button fades while pressed */}
      {press > 0 && (
        <>
          <Cover {...ADD_LINK} color="#ffffff" />
          <Sprite def={S.cards} {...ADD_LINK} style={{ opacity: 1 - 0.55 * press }} />
        </>
      )}
    </>
  );
};

/** A radio turning on: the selected control pops in over the empty one. */
const RadioOn: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const r: Rect = { x: 317, y: 186, w: 28, h: 28 }; // the new card's radio (418:44184)
  if (t >= at + 0.32) return null;
  if (t < at) return <Sprite def={S.cards} {...r} />; // empty, as on the other cards
  const p = seg(t, at, at + 0.32);
  return (
    <>
      <Sprite def={S.cards} {...r} />
      <Sprite def={S.cardsNew} {...r} style={{ transform: `scale(${0.6 + 0.4 * pop(p, 0.18)})`, opacity: seg(p, 0, 0.25), borderRadius: 14 }} />
    </>
  );
};

const CardsWithNew: React.FC<{ t: number }> = ({ t }) => {
  const ins = ease.ios(seg(t, T.insertCard[0], T.insertCard[1]));
  const enabled = seg(t, T.selectNew + 0.1, T.selectNew + 0.32);
  return (
    <>
      <ScreenImg def={S.cards} />
      {/* the saved cards and the add link move down one row; the new card fades in on top */}
      <Cover x={0} y={160} w={W} h={400} color="#ffffff" />
      <Sprite def={S.cards} x={0} y={160} w={W} h={310} at={[0, 160 + CARD_PITCH * ins]} />
      {ins > 0 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: VIEW_H, opacity: seg(ins, 0.3, 1) }}>
          <Sprite
            def={S.cardsNew}
            x={0}
            y={158}
            w={W}
            h={88}
            style={{ transform: `translateY(${-6 * (1 - ins)}px) scale(${0.98 + 0.02 * ins})`, transformOrigin: "50% 50%" }}
          >
            {/* drawn in the sprite's own coordinates */}
            <div style={{ position: "absolute", left: 0, top: -158, width: W, height: VIEW_H }}>
              <RadioOn t={t} at={T.selectNew} />
            </div>
          </Sprite>
        </div>
      )}
      {/* Continue becomes active once a card is selected (418:44184's button) */}
      <Swap to={S.cardsNew} rect={CONTINUE} p={enabled} />
      <Dim rect={CONTINUE_BTN} amount={pressAmount(t, T.cardsContinuePress)} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 09-10  Add card details                                             */
/* ------------------------------------------------------------------ */
type Field = {
  /** inner text area to rebuild (white inside the field's border) */
  area: Rect;
  placeholder: Rect; // in the empty export
  label: Rect; // in the filled export
  value: Rect; // in the filled export
  /** where the value is revealed to (x), one entry per typing step */
  stops: number[];
  steps: readonly number[];
  focus: number;
  caretY: number;
};
const FIELDS: Field[] = [
  // Card number (filled first, it is the main field)
  {
    area: { x: 70, y: 238, w: 286, h: 52 },
    placeholder: { x: 70, y: 252, w: 120, h: 24 },
    label: { x: 70, y: 242, w: 100, h: 18 },
    value: { x: 70, y: 260, w: 190, h: 26 },
    stops: [112.5, 157.5, 200.5, 244.5],
    steps: T.numberGroups,
    focus: T.numberPress,
    caretY: 263,
  },
  // Expiration
  {
    area: { x: 70, y: 166, w: 106, h: 52 },
    placeholder: { x: 70, y: 180, w: 90, h: 26 },
    label: { x: 70, y: 170, w: 70, h: 20 },
    value: { x: 70, y: 188, w: 60, h: 26 },
    stops: [91.5, 118.5],
    steps: T.expiryParts,
    focus: T.expiryPress,
    caretY: 191,
  },
  // CVC
  {
    area: { x: 249, y: 166, w: 106, h: 52 },
    placeholder: { x: 249, y: 180, w: 50, h: 26 },
    label: { x: 249, y: 170, w: 40, h: 20 },
    value: { x: 249, y: 188, w: 40, h: 26 },
    stops: [261.5, 266.3, 277],
    steps: T.cvcDigits,
    focus: T.cvcPress,
    caretY: 191,
  },
];
const FLOAT = 12; // the placeholder rises this far to become the label
const CARET = "#7000ff";

const FieldFill: React.FC<{ t: number; f: Field; next: number }> = ({ t, f, next }) => {
  if (t < f.focus) return null;
  const fl = ease.inOut(seg(t, f.focus + 0.05, f.focus + 0.3));
  let n = 0;
  f.steps.forEach((s) => {
    if (t >= s) n++;
  });
  const shownTo = n === 0 ? f.value.x + 2 : f.stops[n - 1];
  const since = n > 0 ? t - f.steps[n - 1] : 1;
  const focused = t < next;
  // caret blinks at 1 Hz while the field is focused, steady right after a keystroke
  const blink = since < 0.45 || Math.floor((t - f.focus) * 2) % 2 === 0;
  return (
    <>
      <Cover {...f.area} color={dbgCover("#ffffff")} />
      {fl < 1 && (
        <Sprite
          def={S.cardEmpty}
          {...f.placeholder}
          style={{ opacity: 1 - fl, transform: `translateY(${-FLOAT * fl}px) scale(${1 - 0.25 * fl})`, transformOrigin: "0 50%" }}
        />
      )}
      {fl > 0 && (
        <Sprite
          def={S.cardFilled}
          {...f.label}
          style={{ opacity: fl, transform: `translateY(${FLOAT * 0.6 * (1 - fl)}px) scale(${1 + 0.15 * (1 - fl)})`, transformOrigin: "0 50%" }}
        />
      )}
      {n > 0 && (
        <Sprite def={S.cardFilled} x={f.value.x} y={f.value.y} w={shownTo - f.value.x} h={f.value.h}>
          {/* the newest characters settle in */}
        </Sprite>
      )}
      {focused && fl > 0.6 && blink && <Cover x={shownTo + 1.5} y={f.caretY} w={1.5} h={20} radius={1} color={CARET} />}
    </>
  );
};

const CardForm: React.FC<{ t: number }> = ({ t }) => {
  const valid = seg(t, T.formValid, T.formValid + 0.24);
  const nextFocus = [T.expiryPress, T.cvcPress, T.formValid];
  return (
    <>
      <ScreenImg def={S.cardEmpty} />
      <Rise
        t={t}
        def={S.cardEmpty}
        bands={[
          { x: 0, y: 160, w: W, h: 64 },
          { x: 0, y: 232, w: W, h: 64 },
          { x: 0, y: 304, w: W, h: 170 },
        ]}
        at={T.fieldsIn}
        step={0.06}
      />
      {FIELDS.map((f, i) => (
        <FieldFill key={i} t={t} f={f} next={nextFocus[i]} />
      ))}
      <Swap to={S.cardFilled} rect={CONTINUE} p={valid} />
      <Dim rect={CONTINUE_BTN} amount={pressAmount(t, T.addContinuePress)} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 12  Security passcode                                               */
/* ------------------------------------------------------------------ */
const PIN_TOP = 275;
const DOT_Y = 194; // in the drawer
const PinDrawer: React.FC<{ t: number; y: number }> = ({ t, y }) => (
  <Drawer def={S.pinDrawer} y={y} radius={10}>
    {PIN_DIGITS.map((k, i) => {
      // each dot is empty until its key is pressed, then fills
      const x = 123.5 + 36 * i;
      const at = T.pinKeys[i] + 0.04;
      const s = seg(t, at, at + 0.22);
      if (s >= 1) return null;
      return (
        <React.Fragment key={i}>
          <Cover x={x - 1} y={DOT_Y - 1} w={22} h={22} color="#ffffff" />
          <Cover x={x} y={DOT_Y} w={20} h={20} radius={10} color={PIN_EMPTY} />
          {t >= at && <Cover x={x} y={DOT_Y} w={20} h={20} radius={10} color={PIN_GREEN} style={{ transform: `scale(${0.4 + 0.6 * pop(s, 0.2)})` }} />}
        </React.Fragment>
      );
    })}
    {PIN_DIGITS.map((k, i) => {
      const r = pinKey(k);
      return <KeyPress key={i} rect={{ ...r, y: r.y - PIN_TOP }} amount={pressAmount(t, T.pinKeys[i], 0.1)} />;
    })}
  </Drawer>
);

const Passcode: React.FC<{ t: number }> = ({ t }) => {
  const up = ease.ios(seg(t, T.pinUp[0], T.pinUp[1]));
  const down = ease.inOut(seg(t, T.pinDown[0], T.pinDown[1]));
  const shown = up * (1 - down);
  return (
    <>
      <Scrim a={shown} />
      {shown > 0 && <PinDrawer t={t} y={PIN_TOP + (VIEW_H - PIN_TOP) * (1 - shown)} />}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 13  Processing payment                                              */
/* ------------------------------------------------------------------ */
const Loading: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ScreenImg def={S.loading} />
    {/* the design's spinner turns in place (cut from the screen, as a circle, on its white background) */}
    <Cover x={127} y={346} w={121} h={121} color="#ffffff" />
    <Sprite
      def={S.loading}
      x={128}
      y={347}
      w={119}
      h={119}
      style={{ transform: `rotate(${(t - T.loadingIn[0]) * 330}deg)`, borderRadius: "50%" }}
    />
  </>
);

/* ------------------------------------------------------------------ */
/* 13b  Repayment successful                                           */
/* ------------------------------------------------------------------ */
const SUCCESS_TOP = 541;
const SUCCESS_RADIUS = 10; // as the passcode drawer (the export's corners are anti-aliased on the scrim)
const OK_BTN: Rect = { x: 16, y: 173, w: 343, h: 48 }; // in the dialogue
const ICON: Rect = { x: 14, y: 30, w: 44, h: 44 }; // the check badge, in the dialogue

const SuccessDialog: React.FC<{ t: number }> = ({ t }) => {
  const up = ease.ios(seg(t, T.successUp[0], T.successUp[1]));
  const down = ease.inOut(seg(t, T.successDown[0], T.successDown[1]));
  const shown = up * (1 - down);
  if (shown <= 0) return null;
  const ip = seg(t, T.iconPop[0], T.iconPop[1]);
  return (
    <>
      <Scrim a={shown} />
      <Drawer def={S.successDialog} y={SUCCESS_TOP + (VIEW_H - SUCCESS_TOP) * (1 - shown)} radius={SUCCESS_RADIUS}>
        {ip < 1 && (
          <>
            <Cover {...ICON} color="#ffffff" />
            {t >= T.iconPop[0] && (
              <Sprite def={S.successDialog} {...ICON} style={{ transform: `scale(${0.5 + 0.5 * pop(ip, 0.16)})`, opacity: seg(ip, 0, 0.3), borderRadius: 22 }} />
            )}
          </>
        )}
        <Dim rect={OK_BTN} amount={pressAmount(t, T.okPress)} />
      </Drawer>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 15  Home, with the repayment in Activity                            */
/* ------------------------------------------------------------------ */
const LIST_X0 = 17.5; // inside the Activity list's 1 pt border
const LIST_X1 = 357.5;
const ROW_TOP = 538; // first row under "Tuesday, Feb 13" (2 pt in, below the header's descenders)
const ROW_H = 72; // the list's row pitch (72 pt, as between James Green and Loan repayment)
const SRC_ROW = 610; // the existing "Loan repayment" row, from the same 2 pt in
const JAMES_ROW = 536;

/** The new row: the "Loan repayment" row, paid in GBP from the new card. */
const RepaymentRow: React.FC = () => (
  <>
    <Sprite def={S.homeAfter} x={LIST_X0} y={SRC_ROW} w={LIST_X1 - LIST_X0} h={ROW_H} at={[LIST_X0, 0]} />
    {/* GBP badge (from James Green's row) on the outgoing arrow */}
    <Sprite def={S.homeAfter} x={52} y={JAMES_ROW + 37} w={20} h={20} at={[52, 35]} style={{ borderRadius: 10 }} />
    <Cover x={135} y={42} w={80} h={18} color={dbgCover("#ffffff")} />
    <P x={136.6} y={43.8} size={12} weight={400} lineHeight={16} letterSpacing={0.06} color={SECONDARY}>
      Monzo ****2456
    </P>
    <Cover x={255} y={15} w={92} h={20} color={dbgCover("#ffffff")} />
    <P x={143} y={14} w={200} align="right" size={14} weight={400} lineHeight={21} letterSpacing={0.014} color={INK}>
      -{REPAY.toFixed(2)} GBP
    </P>
  </>
);

const HomeAfter: React.FC<{ t: number }> = ({ t }) => {
  const ins = ease.ios(seg(t, T.insertRow[0], T.insertRow[1]));
  return (
    <>
      <ScreenImg def={S.homeAfter} />
      {ins > 0 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: TABBAR_TOP, overflow: "hidden" }}>
          <Cover x={LIST_X0} y={ROW_TOP} w={LIST_X1 - LIST_X0} h={TABBAR_TOP - ROW_TOP} color="#ffffff" />
          <Sprite def={S.homeAfter} x={LIST_X0} y={ROW_TOP} w={LIST_X1 - LIST_X0} h={TABBAR_TOP - ROW_TOP} at={[LIST_X0, ROW_TOP + ROW_H * ins]} />
          <div style={{ position: "absolute", left: 0, top: ROW_TOP, width: W, height: ROW_H * ins, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: W, height: ROW_H, opacity: seg(ins, 0.25, 1) }}>
              <RepaymentRow />
            </div>
          </div>
          {/* the list's side borders, redrawn so they stay continuous over the moving rows */}
          <Sprite def={S.homeAfter} x={14} y={ROW_TOP} w={LIST_X0 - 14} h={TABBAR_TOP - ROW_TOP} />
          <Sprite def={S.homeAfter} x={LIST_X1} y={ROW_TOP} w={362 - LIST_X1} h={TABBAR_TOP - ROW_TOP} />
        </div>
      )}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* The flow                                                            */
/* ------------------------------------------------------------------ */
const fade = (t: number, [a, b]: readonly number[]) => ease.out(seg(t, a, b));

const Flow: React.FC<{ t: number }> = ({ t }) => {
  // 01 -> 02 -> 03: My Money sheet over Home, growing into the GBP wallet
  if (t < T.sheetUp[0]) return <Home t={t} />;
  if (t < T.toGbp[1]) {
    return (
      <SheetFlow
        p={ease.ios(seg(t, T.sheetUp[0], T.sheetUp[1]))}
        q={pushP(t, T.toGbp)}
        behind={<Home t={t} />}
        sheet={<MoneyBody t={t} />}
        next={<Gbp t={t} />}
      />
    );
  }
  // 03 -> 04: the Loans tab
  if (t < T.tabToLoan[0]) return <Gbp t={t} />;
  if (t < T.tabToLoan[1]) {
    return (
      <>
        <Gbp t={t} />
        <div style={{ position: "absolute", inset: 0, opacity: fade(t, T.tabToLoan) }}>
          <Loan t={t} />
        </div>
      </>
    );
  }
  // 04 -> 05/06 -> 07: the repayment sheet over My Loan, growing into Payment method
  if (t < T.repayUp[0]) return <Loan t={t} />;
  if (t < T.toMethod[1]) {
    return (
      <SheetFlow
        p={ease.ios(seg(t, T.repayUp[0], T.repayUp[1]))}
        q={pushP(t, T.toMethod)}
        behind={<Loan t={t} />}
        sheet={<RepayBody t={t} />}
        next={<Method t={t} />}
      />
    );
  }
  // 07 -> 08 -> 09/10 -> 11
  if (t < T.push78[0]) return <Method t={t} />;
  if (t < T.push78[1]) return <Push p={pushP(t, T.push78)} from={<Method t={t} />} to={<Cards t={t} />} />;
  if (t < T.push89[0]) return <Cards t={t} />;
  if (t < T.push89[1]) return <Push p={pushP(t, T.push89)} from={<Cards t={t} />} to={<CardForm t={t} />} />;
  if (t < T.pop1011[0]) return <CardForm t={t} />;
  if (t < T.pop1011[1]) return <Push p={1 - pushP(t, T.pop1011)} from={<CardsWithNew t={t} />} to={<CardForm t={t} />} />;
  // 11 -> 12: passcode drawer over the card list; 13: processing
  if (t < T.loadingIn[0]) {
    return (
      <>
        <CardsWithNew t={t} />
        <Passcode t={t} />
      </>
    );
  }
  if (t < T.loadingOut[0]) {
    const l = ease.inOut(seg(t, T.loadingIn[0], T.loadingIn[1]));
    return (
      <>
        {l < 1 && (
          <>
            <CardsWithNew t={t} />
            <Passcode t={t} />
          </>
        )}
        <div style={{ position: "absolute", inset: 0, opacity: l }}>
          <Loading t={t} />
        </div>
      </>
    );
  }
  // 13 -> 13b -> 14: back on My Loan, the success dialogue over it
  if (t < T.loadingOut[1]) {
    return (
      <>
        <Loading t={t} />
        <div style={{ position: "absolute", inset: 0, opacity: ease.inOut(seg(t, T.loadingOut[0], T.loadingOut[1])) }}>
          <LoanAfter t={t} />
          <SuccessDialog t={t} />
        </div>
      </>
    );
  }
  if (t < T.successDown[1]) {
    return (
      <>
        <LoanAfter t={t} />
        <SuccessDialog t={t} />
      </>
    );
  }
  // 14 -> 15: the Home tab
  if (t < T.tabToHome[0]) return <LoanAfter t={t} />;
  if (t < T.tabToHome[1]) {
    return (
      <>
        <LoanAfter t={t} />
        <div style={{ position: "absolute", inset: 0, opacity: fade(t, T.tabToHome) }}>
          <HomeAfter t={t} />
        </div>
      </>
    );
  }
  return <HomeAfter t={t} />;
};

/** How far a sheet's black status bar has replaced the screen's own, 0..1. */
const sheetness = (t: number, up: readonly number[], full: readonly number[]) => {
  if (t < up[0] || t >= full[1]) return 0;
  if (t < full[0]) return ease.ios(seg(t, up[0], up[1]));
  return 1 - ease.ios(seg(t, full[0], full[1]));
};

const SheetStatusBar: React.FC<{ t: number }> = ({ t }) => {
  const m = sheetness(t, T.sheetUp, T.toGbp);
  const r = sheetness(t, T.repayUp, T.toMethod);
  if (m > 0) return <Band def={S.money} y0={0} y1={40} top={0} style={{ opacity: m }} />;
  if (r > 0) return <Band def={S.repay100} y0={0} y1={40} top={0} style={{ opacity: r }} />;
  return null;
};

export const Ondal: React.FC<WalkthroughProps> = ({ background = PAGE }) => {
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
