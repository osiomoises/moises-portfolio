import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Band, Cover, ScreenView, Sprite, VIEW_H, VIEW_W } from "../../engine/Screen";
import { KeyPress, PressedButton, RowTint } from "../../engine/Controls";
import { Text } from "../../engine/Bits";
import { Push, Stage } from "../../engine/Stage";
import { TouchIndicator } from "../../engine/Touch";
import { ease, lerp, pop, pressAmount, seg } from "../../engine/time";
import { WalkthroughProps } from "../../engine/variants";
import {
  CAMERA,
  EUR_AFTER,
  EUR_AMOUNT,
  EUR_BEFORE,
  KEY_DIGITS,
  keyRect,
  PIN_DIGITS,
  RATE,
  SCREENS as S,
  SWIPES,
  T,
  TAPS,
  TOTAL_GBP,
  TOTAL_GBP_AFTER,
  GBP_AFTER,
} from "./timeline";
import { DARK, INK, money, POPPINS } from "./theme";
import { CardsOpening, OPEN } from "./Cards";

// Same page colour as the approved Numu master. Alpha renders pass "transparent".
const PAGE = "#faf9f7";

// Debug: draw every rebuilt text in red over the design, to check alignment.
const DEBUG_TEXT = false;
const dbg = (c: string) => (DEBUG_TEXT ? "rgba(255,0,0,0.75)" : c);
const dbgCover = (c = "#ffffff") => (DEBUG_TEXT ? "transparent" : c);

const P: React.FC<React.ComponentProps<typeof Text>> = (p) => <Text {...p} color={dbg(p.color)} />;

/* ------------------------------------------------------------------ */
/* 01-02  Home: currency cards, then list view                         */
/* ------------------------------------------------------------------ */
const H = S.home;
const STRIDE = 359; // card to card in the carousel
const CARD_TOP = 245; // card's border box (245..480)
const HISTORY_TOP = 519; // history section in the card layout
const HISTORY_TOP_LIST = 598; // and in the list layout
const CONTENT_BOTTOM = 706; // tab bar starts
const TAB_TOP = 1450; // tab bar in the export

/** Horizontal position of the carousel (0 = GBP card), following the swipes. */
const carouselOffset = (t: number) => {
  let off = 0;
  T.carousel.forEach(([a, b], i) => {
    if (t >= a) off = lerp(STRIDE * i, STRIDE * (i + 1), ease.ios(seg(t, a, b)));
  });
  if (t >= T.fling[0]) off = lerp(STRIDE * 3, 0, ease.ios(seg(t, T.fling[0], T.fling[1])));
  return off;
};

/** Four page dots; the active one follows the scroll position continuously. */
const Dots: React.FC<{ index: number; opacity: number }> = ({ index, opacity }) => (
  <>
    <Cover x={140} y={498} w={95} h={18} />
    {[0, 1, 2, 3].map((i) => {
      const a = Math.max(0, 1 - Math.abs(index - i));
      // #D1D1D6 -> #222222
      const c = Math.round(lerp(209, 34, a));
      const b = Math.round(lerp(214, 34, a));
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 159.5 + 16 * i,
            top: 503,
            width: 8,
            height: 8,
            borderRadius: 4,
            background: `rgb(${c},${c},${b})`,
            opacity,
          }}
        />
      );
    })}
  </>
);

/**
 * One carousel card. In the export only the GBP card sits on the white page;
 * the cards that overflow the frame sit on Figma's dark canvas, so their
 * anti-aliased corners and border carry that dark. Every card is therefore
 * built on the GBP card's clean frame (white, border, corners), with its own
 * photo clipped to the same top corners and its own flag, label and balance.
 */
const PHOTO_R = 17;
const CarouselCard: React.FC<{ i: number; left: number; top: number }> = ({ i, left, top }) => {
  const x = 16 + STRIDE * i; // the card's left edge in the export
  return (
    <div style={{ position: "absolute", left, top, width: 343, height: 235 }}>
      {/* the export draws the side strokes just outside the 343 pt box */}
      <Sprite def={H} x={15} y={CARD_TOP} w={346} h={235} at={[-1, 0]} />
      {i > 0 && (
        <>
          {/* This card's photo, clipped to the card's own inner corner like the
              GBP photo. The export's photo edge is anti-aliased against Figma's
              dark canvas, so the corner ring is filled from a copy of the photo
              stretched by a point or two (its dark edge falls outside the clip),
              and the exact photo sits on top, clipped just inside that ring. */}
          <div style={{ position: "absolute", left: 0, top: 1, width: 343, height: 148, overflow: "hidden", background: "#fff", borderTopLeftRadius: 11, borderTopRightRadius: 11 }}>
            <div style={{ position: "absolute", inset: 0, transform: "scale(1.035, 1.07)" }}>
              <Sprite def={H} x={x} y={CARD_TOP + 1} w={343} h={148} at={[0, 0]} />
            </div>
          </div>
          <div style={{ position: "absolute", left: 0, top: 1, width: 343, height: 148, overflow: "hidden", borderTopLeftRadius: PHOTO_R, borderTopRightRadius: PHOTO_R }}>
            <Sprite def={H} x={x} y={CARD_TOP + 1} w={343} h={148} at={[0, 0]} />
          </div>
          <Sprite def={H} x={x + 4} y={396} w={335} h={74} at={[4, 396 - CARD_TOP]} />
        </>
      )}
    </div>
  );
};

const Home: React.FC<{ t: number; after?: boolean }> = ({ t, after = false }) => {
  const m = ease.ios(seg(t, T.morph[0], T.morph[1]));
  const off = carouselOffset(t);
  const toggled = seg(t, T.togglePress + 0.06, T.togglePress + 0.2);
  const cardH = lerp(235, 80, m);
  const cardTop = lerp(CARD_TOP, 246, m);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: VIEW_H, overflow: "hidden", background: "#fff" }}>
      {/* history, pushed down as the list of wallets opens */}
      <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: CONTENT_BOTTOM, overflow: "hidden" }}>
        <Band def={H} y0={HISTORY_TOP} y1={CONTENT_BOTTOM} top={lerp(HISTORY_TOP, HISTORY_TOP_LIST, m)} />
      </div>

      {m === 0 ? (
        // the carousel: the four cards side by side, as the export lays them out
        <div style={{ position: "absolute", left: 0, top: 230, width: VIEW_W, height: 265, overflow: "hidden" }}>
          {[0, 1, 2, 3].map((i) => (
            <CarouselCard key={i} i={i} left={16 + STRIDE * i - off} top={CARD_TOP - 230} />
          ))}
        </div>
      ) : (
        <>
          {/* the GBP card collapses into the GBP balance tile */}
          <div
            style={{
              position: "absolute",
              left: 16,
              top: cardTop,
              width: 343,
              height: cardH,
              borderRadius: 12,
              overflow: "hidden",
              background: "#fff",
            }}
          >
            <Sprite def={H} x={16} y={246} w={343} h={148} at={[0, 1 - 70 * m]} style={{ opacity: 1 - seg(m, 0, 0.75) }} />
            <Sprite def={H} x={17} y={404} w={341} h={74} at={[1, lerp(404 - CARD_TOP, 3, m)]} style={{ opacity: 1 - seg(m, 0.35, 0.8) }} />
            <Sprite def={S.list} x={17} y={249} w={341} h={74} at={[1, lerp(404 - CARD_TOP, 3, m)]} style={{ opacity: seg(m, 0.35, 0.8) }} />
            <div style={{ position: "absolute", inset: 0, border: "1px solid rgba(0,0,0,0.15)", borderRadius: 12 }} />
          </div>
          {/* the other wallets and "See more" unfold below it */}
          {[
            [338, 426],
            [434, 522],
            [530, 586],
          ].map(([y0, y1], i) => {
            const q = ease.out(seg(m, 0.3 + 0.12 * i, 0.85 + 0.12 * i));
            return (
              <Sprite key={y0} def={S.list} x={0} y={y0} w={VIEW_W} h={y1 - y0} style={{ opacity: q, transform: `translateY(${-18 * (1 - q)}px)` }} />
            );
          })}
          <RowTint rect={{ x: 16, y: 246, w: 343, h: 80 }} amount={pressAmount(t, T.gbpTilePress)} />
        </>
      )}
      <Dots index={off / STRIDE} opacity={1 - seg(m, 0, 0.35)} />
      {/* back on the overview after the conversion: both wallets updated */}
      {after &&
        [
          [278.5, GBP_AFTER],
          [374.5, EUR_AFTER],
        ].map(([y, v]) => (
          <React.Fragment key={y}>
            <Cover x={95} y={y + 6} w={110} h={28} color={dbgCover()} />
            <P x={96.5} y={y} size={24} weight={600} lineHeight={36} letterSpacing={0.06} color={INK} family={POPPINS}>
              {money(v)}
            </P>
          </React.Fragment>
        ))}

      {/* header: greeting, total balance and the view toggle */}
      <Band def={H} y0={0} y1={230} top={0}>
        {/* total of the four wallets (design placeholder: 5,250.00) */}
        <Cover x={16} y={116} w={250} h={48} color={dbgCover()} />
        <P x={16} y={116} size={33} weight={700} lineHeight={49.5} letterSpacing={0.0825} color={INK} family={POPPINS}>
          {money(after ? TOTAL_GBP_AFTER : TOTAL_GBP)}
        </P>
        {toggled > 0 && <Sprite def={S.list} x={14} y={188} w={84} h={44} style={{ opacity: toggled }} />}
      </Band>
      <RowTint rect={{ x: 64, y: 198, w: 32, h: 32 }} amount={pressAmount(t, T.togglePress)} radius={8} />
      {/* tab bar */}
      <Band def={H} y0={TAB_TOP} y1={1556} top={CONTENT_BOTTOM} />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 03  GBP wallet                                                      */
/* ------------------------------------------------------------------ */
const AMOUNT_ROW = { size: 16, lineHeight: 24, letterSpacing: 0.024, color: DARK, family: POPPINS, align: "right" as const, w: 200 };

const GbpWallet: React.FC<{ t: number }> = ({ t }) => (
  <ScreenView
    def={S.gbp}
    content={
      <>
        {/* history signs corrected: a debit leaves the wallet, a credit arrives (design had them swapped) */}
        <Cover x={226} y={593} w={120} h={28} color={dbgCover()} />
        <P x={142} y={595} weight={400} {...AMOUNT_ROW}>
          -100 GBP
        </P>
        <Cover x={226} y={697} w={120} h={28} color={dbgCover()} />
        <P x={142} y={699} weight={600} {...AMOUNT_ROW}>
          +100 GBP
        </P>
        <PressedButton def={S.gbp} rect={{ x: 115.5, y: 317, w: 56, h: 56 }} amount={pressAmount(t, T.convertPress)} radius={28} />
      </>
    }
  />
);

/**
 * The GBP wallet as the card behind a sheet. iOS hides the status bar from
 * that card; the photo under it is continued by mirroring the strip below.
 */
const GbpWalletCard: React.FC<{ t: number }> = ({ t }) => (
  <>
    <GbpWallet t={t} />
    {/* the back button sits in that strip at the left: patch that corner with the sea beside it */}
    <Sprite def={S.gbp} x={56} y={44} w={VIEW_W - 56} h={44} at={[56, 0]} style={{ transform: "scaleY(-1)" }} />
    <Sprite def={S.gbp} x={56} y={44} w={56} h={44} at={[0, 0]} style={{ transform: "scaleY(-1)" }} />
  </>
);

/* ------------------------------------------------------------------ */
/* 04-06  Sheet: Convert to, then Convert                              */
/* ------------------------------------------------------------------ */
const SHEET_TOP = 51; // where the sheet's white starts in the design
const BAND_TOP = 62; // below the sheet's rounded corners
const KEYPAD_TOP = 521;

const SelectBody: React.FC<{ t: number }> = ({ t }) => {
  const release = T.eurPress + 0.18;
  const radioPop = seg(t, release, release + 0.32);
  return (
    <>
      <Cover x={0} y={SHEET_TOP - 2} w={VIEW_W} h={BAND_TOP - SHEET_TOP + 2} />
      <Band def={S.select} y0={BAND_TOP} y1={812} top={BAND_TOP}>
        <RowTint rect={{ x: 17, y: 313, w: 341, h: 72 }} amount={pressAmount(t, T.eurPress, 0.18)} radius={0} />
        {/* EUR is drawn selected in the design; before the tap it looks like the others */}
        {t < release && <Sprite def={S.select} x={315} y={265} w={24} h={24} at={[315, 337]} />}
        {t >= release && radioPop < 1 && (
          <>
            <Cover x={315} y={337} w={24} h={24} radius={12} />
            <Sprite def={S.select} x={315} y={337} w={24} h={24} style={{ transform: `scale(${0.55 + 0.45 * pop(radioPop, 0.18)})`, borderRadius: 12 }} />
          </>
        )}
        <PressedButton def={S.select} rect={{ x: 16, y: 714, w: 343, h: 48 }} amount={pressAmount(t, T.confirmPress)} radius={24} />
      </Band>
    </>
  );
};

/** GBP typed so far ("" before the first key) and how recently it changed. */
const typedAt = (t: number) => {
  let n = 0;
  T.keys.forEach((k, i) => {
    if (t >= k) n = i + 1;
  });
  const since = n > 0 ? t - T.keys[n - 1] : 1;
  return { digits: KEY_DIGITS.slice(0, n).join(""), popScale: 1 + 0.06 * (1 - ease.out(Math.min(1, since / 0.18))) };
};

const AMOUNT_STYLE = { size: 40, weight: 700 as const, lineHeight: 60, letterSpacing: 0.1, family: POPPINS };

const ConvertBody: React.FC<{ t: number }> = ({ t }) => {
  const { digits, popScale } = typedAt(t);
  // Before any key, the design's initial state: 1 GBP and the rate it buys.
  const gbp = digits === "" ? "1 GBP" : `${money(Number(digits), 0)} GBP`;
  const eur = digits === "" ? `${RATE} EUR` : `${money(Math.round(Number(digits) * RATE * 100) / 100)} EUR`;
  const scale = { transform: `scale(${popScale})`, transformOrigin: "50% 55%" };
  return (
    <>
      <Cover x={0} y={SHEET_TOP - 2} w={VIEW_W} h={BAND_TOP - SHEET_TOP + 2} />
      <Band def={S.amount} y0={BAND_TOP} y1={KEYPAD_TOP} top={BAND_TOP}>
        <Cover x={16} y={150} w={344} h={66} color={dbgCover()} />
        <P x={0} y={153} w={VIEW_W} align="center" color={DARK} style={scale} {...AMOUNT_STYLE}>
          {gbp}
        </P>
        {/* the rate label now shows the rate used everywhere else (design: 1.2166) */}
        <Cover x={110} y={279} w={156} h={20} color={dbgCover()} />
        <P x={0} y={281} w={VIEW_W} align="center" size={12} weight={400} lineHeight={16} letterSpacing={0.06} color={DARK} family={POPPINS} style={{ whiteSpace: "pre" }}>
          {`FX Rate:  ${RATE}`}
        </P>
        <Cover x={16} y={314} w={344} h={66} color={dbgCover()} />
        <P x={0} y={317} w={VIEW_W} align="center" color={DARK} style={scale} {...AMOUNT_STYLE}>
          {eur}
        </P>
        <PressedButton def={S.amount} rect={{ x: 16, y: 457, w: 343, h: 48 }} amount={pressAmount(t, T.reviewPress)} radius={24} />
      </Band>
    </>
  );
};

const ConvertKeypad: React.FC<{ t: number; top?: number }> = ({ t, top = KEYPAD_TOP }) => (
  <Band def={S.amount} y0={KEYPAD_TOP} y1={812} top={top}>
    {KEY_DIGITS.map((k, i) => (
      <KeyPress key={i} rect={keyRect(k)} amount={pressAmount(t, T.keys[i], 0.1)} />
    ))}
  </Band>
);

/** The sheet's white body, its top edge at `top`; children are in screen coordinates. */
const Sheet: React.FC<{ top: number; radius?: number; children: React.ReactNode }> = ({ top, radius = 10, children }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top,
      width: VIEW_W,
      height: 812 - top,
      borderTopLeftRadius: radius,
      borderTopRightRadius: radius,
      overflow: "hidden",
      background: "#fff",
    }}
  >
    <div style={{ position: "absolute", left: 0, top: -top, width: VIEW_W, height: 812 }}>{children}</div>
  </div>
);

/** The screen behind a sheet: scaled back and dimmed, as iOS does. */
const BehindSheet: React.FC<{ p: number; children: React.ReactNode }> = ({ p, children }) => {
  const scale = 1 - 0.0853 * p; // 375 -> 343 pt, as the design's background card
  return (
    <div style={{ position: "absolute", inset: 0, background: "#000" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "50% 0",
          transform: `translateY(${41 * p}px) scale(${scale})`,
          borderRadius: (10 * p) / scale,
          overflow: "hidden",
        }}
      >
        {children}
        <Cover x={0} y={0} w={VIEW_W} h={812} color={`rgba(0,0,0,${0.35 * p})`} />
      </div>
    </div>
  );
};

const SheetBody: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.push45[0]) return <SelectBody t={t} />;
  if (t < T.push45[1]) {
    const p = ease.ios(seg(t, T.push45[0], T.push45[1]));
    return (
      <>
        <Push p={p} from={<SelectBody t={t} />} to={<ConvertBody t={t} />} />
        <ConvertKeypad t={t} top={KEYPAD_TOP + (812 - KEYPAD_TOP) * (1 - p)} />
      </>
    );
  }
  return (
    <>
      <ConvertBody t={t} />
      <ConvertKeypad t={t} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 07  Review                                                          */
/* ------------------------------------------------------------------ */
const Review: React.FC<{ t: number }> = ({ t }) => (
  <ScreenView
    def={S.review}
    content={
      <>
        <Cover x={16} y={164} w={220} h={32} color={dbgCover()} />
        <P x={16} y={164} size={24} weight={600} lineHeight={32} color={DARK} family={POPPINS}>
          {money(EUR_AMOUNT)} EUR
        </P>
        <Cover x={89} y={330} w={160} h={23} color={dbgCover()} />
        <P x={89} y={331} size={14} weight={500} lineHeight={21} letterSpacing={0.014} color={INK} family={POPPINS}>
          {money(EUR_AMOUNT)} EUR
        </P>
        <PressedButton def={S.review} rect={{ x: 16, y: 650, w: 343, h: 48 }} amount={pressAmount(t, T.continuePress)} radius={24} />
      </>
    }
  />
);

const Scrim: React.FC<{ a: number }> = ({ a }) => (a > 0 ? <Cover x={0} y={0} w={VIEW_W} h={VIEW_H} color={`rgba(0,0,0,${0.2 * a})`} /> : null);

/** White top edge of a bottom sheet with its grabber, so the design's corners never carry the scrim. */
const SheetTop: React.FC<{ def: typeof S.pin; y: number; radius: number }> = ({ def, y, radius }) => (
  <>
    <div style={{ position: "absolute", left: 0, top: y, width: VIEW_W, height: 24, background: "#fff", borderTopLeftRadius: radius, borderTopRightRadius: radius }} />
    <Sprite def={def} x={120} y={y + 2} w={135} h={12} />
  </>
);

/* ------------------------------------------------------------------ */
/* 08-09  Security passcode                                            */
/* ------------------------------------------------------------------ */
const PIN_TOP = 191;

const PinDrawer: React.FC<{ t: number }> = ({ t }) => {
  const enabled = seg(t, T.pinKeys[3] + 0.1, T.pinKeys[3] + 0.35);
  return (
    <>
      <SheetTop def={S.pin} y={PIN_TOP} radius={16} />
      <Band def={S.pin} y0={PIN_TOP + 16} y1={812} top={PIN_TOP + 16}>
        {PIN_DIGITS.map((k, i) => {
          if (t < T.pinKeys[i]) return null;
          const s = pop(seg(t, T.pinKeys[i] + 0.04, T.pinKeys[i] + 0.3), 0.1);
          return (
            <Sprite
              key={i}
              def={S.pinFilled}
              x={63.5 + 64 * i}
              y={369}
              w={56}
              h={56}
              style={{ transform: `scale(${0.9 + 0.1 * s})`, borderRadius: 12 }}
            />
          );
        })}
        {enabled > 0 && <Sprite def={S.pinFilled} x={16} y={457} w={343} h={48} style={{ opacity: enabled }} />}
        <PressedButton def={S.pinFilled} rect={{ x: 16, y: 457, w: 343, h: 48 }} amount={pressAmount(t, T.pinConfirmPress)} radius={24} />
        {PIN_DIGITS.map((k, i) => (
          <KeyPress key={i} rect={keyRect(k)} amount={pressAmount(t, T.pinKeys[i], 0.1)} />
        ))}
      </Band>
    </>
  );
};

/** Review with the passcode sheet: rises over it, and later drops away. */
const ReviewWithPin: React.FC<{ t: number }> = ({ t }) => {
  const up = ease.ios(seg(t, T.pinUp[0], T.pinUp[1]));
  const down = ease.ios(seg(t, T.pinDown[0], T.pinDown[1]));
  const shown = up * (1 - down);
  return (
    <>
      <Review t={t} />
      <Scrim a={shown} />
      {shown > 0 && (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${(812 - PIN_TOP) * (1 - shown)}px)` }}>
          <PinDrawer t={t} />
        </div>
      )}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 10-11  Transfer successful, EUR wallet                              */
/* ------------------------------------------------------------------ */
const ROW_TOP = 499; // first transaction of Tuesday, Feb 13
const ROW_H = 72;
const LIST_BOTTOM = 778; // home indicator band

const EurWallet: React.FC<{ t: number }> = ({ t }) => {
  const c = ease.inOut(seg(t, T.balanceCount[0], T.balanceCount[1]));
  const settle = seg(t, T.balanceCount[1], T.balanceCount[1] + 0.35);
  const balanceScale = 1 + 0.05 * Math.sin(Math.PI * settle);
  const q = ease.ios(seg(t, T.insertRow[0], T.insertRow[1]));
  return (
    <ScreenView
      def={S.eur}
      content={
        <>
          {/* balance after the conversion */}
          <Cover x={30} y={259} w={315} h={36} color={dbgCover()} />
          <P
            x={0}
            y={261}
            w={VIEW_W}
            align="center"
            size={24}
            weight={600}
            lineHeight={32}
            color={DARK}
            family={POPPINS}
            style={{ transform: `scale(${balanceScale})`, transformOrigin: "50% 50%" }}
          >
            {money(lerp(EUR_BEFORE, EUR_AFTER, c))} EUR
          </P>

          {/* back button press: the white circle dims (it sits on the photo, so no cover behind it) */}
          {pressAmount(t, T.backPress) > 0 && (
            <Cover x={15.7} y={55} w={32} h={32} radius={16} color={`rgba(0,0,0,${0.1 * pressAmount(t, T.backPress)})`} />
          )}
          {/* the conversion arrives at the top of today's history */}
          {q > 0 && (
            <>
              <Cover x={0} y={ROW_TOP} w={VIEW_W} h={LIST_BOTTOM - ROW_TOP} />
              <div style={{ position: "absolute", left: 0, top: ROW_TOP, width: VIEW_W, height: LIST_BOTTOM - ROW_TOP, overflow: "hidden" }}>
                <Band def={S.eur} y0={ROW_TOP} y1={LIST_BOTTOM} top={ROW_H * q} />
                <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: ROW_H * q, overflow: "hidden" }}>
                  <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: ROW_H, opacity: seg(q, 0.25, 1) }}>
                    {/* the whole row, page margins included, so the list's side borders run on unbroken */}
                    <Sprite def={S.eur} x={0} y={571} w={VIEW_W} h={ROW_H} at={[0, 0]} />
                    <Cover x={206} y={22} w={140} h={28} color={dbgCover()} />
                    <P x={142} y={24} w={200} align="right" size={16} weight={600} lineHeight={24} letterSpacing={0.024} color={DARK} family={POPPINS}>
                      +{money(EUR_AMOUNT)} EUR
                    </P>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      }
    />
  );
};

const DIALOG_TOP = 464;

const SuccessDialog: React.FC<{ t: number }> = ({ t }) => (
  <>
    <SheetTop def={S.success} y={DIALOG_TOP} radius={16} />
    <Band def={S.success} y0={DIALOG_TOP + 16} y1={812} top={DIALOG_TOP + 16}>
      <Cover x={16} y={582} w={343} h={46} color={dbgCover()} />
      <P
        x={16}
        y={584}
        w={343}
        size={14}
        weight={400}
        lineHeight={21}
        letterSpacing={0.014}
        color={INK}
        family={POPPINS}
        style={{ whiteSpace: "normal" }}
      >
        You have successfully moved {money(EUR_AMOUNT)} EUR from your GBP balance.
      </P>
      <PressedButton def={S.success} rect={{ x: 16, y: 658, w: 343, h: 48 }} amount={pressAmount(t, T.okPress)} radius={24} />
    </Band>
  </>
);

const WalletWithDialog: React.FC<{ t: number }> = ({ t }) => {
  const up = ease.ios(seg(t, T.dialogUp[0], T.dialogUp[1]));
  const down = ease.ios(seg(t, T.dialogDown[0], T.dialogDown[1]));
  const shown = up * (1 - down);
  return (
    <>
      <EurWallet t={t} />
      <Scrim a={shown} />
      {shown > 0 && (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${(812 - DIALOG_TOP) * (1 - shown)}px)` }}>
          <SuccessDialog t={t} />
        </div>
      )}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* The flow                                                            */
/* ------------------------------------------------------------------ */
const pushP = (t: number, [a, b]: readonly number[]) => ease.ios(seg(t, a, b));

const Flow: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.push23[0]) return <Home t={t} />;
  if (t < T.push23[1]) return <Push p={pushP(t, T.push23)} from={<Home t={t} />} to={<GbpWallet t={t} />} />;
  if (t < T.sheetUp[0]) return <GbpWallet t={t} />;

  // 04-06: a sheet over the GBP wallet
  if (t < T.push67[0]) {
    const p = ease.ios(seg(t, T.sheetUp[0], T.sheetUp[1]));
    return (
      <>
        <BehindSheet p={p}>
          <GbpWalletCard t={t} />
        </BehindSheet>
        <Sheet top={SHEET_TOP + (812 - SHEET_TOP) * (1 - p)}>
          <SheetBody t={t} />
        </Sheet>
      </>
    );
  }

  // 07: the sheet grows to full screen as Review pushes in; the keypad drops away
  if (t < T.push67[1]) {
    const q = pushP(t, T.push67);
    return (
      <>
        <BehindSheet p={1}>
          <GbpWalletCard t={t} />
        </BehindSheet>
        <Sheet top={SHEET_TOP * (1 - q)} radius={10 * (1 - q)}>
          <Push p={q} from={<ConvertBody t={t} />} to={<Review t={t} />} />
          <ConvertKeypad t={t} top={KEYPAD_TOP + (812 - KEYPAD_TOP) * q} />
        </Sheet>
      </>
    );
  }

  // 08-09: passcode sheet over the review
  if (t < T.push9w[0]) return <ReviewWithPin t={t} />;
  // 10: on to the EUR wallet
  if (t < T.push9w[1]) return <Push p={pushP(t, T.push9w)} from={<ReviewWithPin t={t} />} to={<WalletWithDialog t={t} />} />;
  // 10-11: success dialog, then the wallet updates
  if (t < T.popHome[0]) return <WalletWithDialog t={t} />;
  // 12: back to the overview, where the flow started
  if (t < T.popHome[1]) return <Push p={1 - pushP(t, T.popHome)} from={<Home t={t} after />} to={<WalletWithDialog t={t} />} />;
  return <Home t={t} after />;
};

/** How far the black sheet status bar has replaced the screen's own, 0..1. */
const sheetness = (t: number) => {
  if (t < T.sheetUp[0] || t >= T.push67[1]) return 0;
  if (t < T.push67[0]) return ease.ios(seg(t, T.sheetUp[0], T.sheetUp[1]));
  return 1 - ease.ios(seg(t, T.push67[0], T.push67[1]));
};

const StatusBar: React.FC<{ t: number }> = ({ t }) => {
  const d = sheetness(t);
  return d > 0 ? <Band def={S.select} y0={0} y1={41} top={0} style={{ opacity: d }} /> : null;
};

export const Tui: React.FC<WalkthroughProps> = ({ background = PAGE }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  return (
    <Stage t={t} width={width} height={height} scale={2} background={background} camera={CAMERA}>
      {t < OPEN ? (
        <CardsOpening t={t} home={<Home t={0} />} />
      ) : (
        <>
          <Flow t={t - OPEN} />
          <StatusBar t={t - OPEN} />
        </>
      )}
      <TouchIndicator t={t} taps={TAPS} swipes={SWIPES} />
    </Stage>
  );
};
