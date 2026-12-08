import React from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Band, Cover, ScreenDef, ScreenImg, ScreenView, Sprite, VIEW_H, VIEW_W } from "../../engine/Screen";
import { Text } from "../../engine/Bits";
import { Push, Stage } from "../../engine/Stage";
import { TouchIndicator } from "../../engine/Touch";
import { clamp, ease, lerp, pop, pressAmount, seg } from "../../engine/time";
import { WalkthroughProps } from "../../engine/variants";
import {
  amountKey,
  AVAILABLE,
  AVAILABLE_CONVERT,
  BTC_GBP,
  btcFor,
  C,
  CAMERA,
  COIN_SVG,
  KEY_DIGITS,
  PIN_DIGITS,
  pinKey,
  SCREENS as S,
  SCROLL_HISTORY,
  SCROLL_HISTORY_2,
  SEND_GBP,
  SWIPES,
  T,
  TAPS,
  TOTAL_AFTER,
  TOTAL_BEFORE,
  TOTAL_FINAL,
  TxnTimes,
  USDC_AFTER,
  USDC_BEFORE,
  USDC_FINAL,
  usdcFor,
} from "./timeline";
import { BG, CARD_GREY, dp2, EXO, FIELD, gbp, GREEN, INK, MUTED, PRESSING, SHEET_BLACK, SURFACE } from "./theme";

// Same page colour as Numu and TUI. Alpha renders pass "transparent"; the dark
// interface and the green success screen are part of the app and always drawn.
const PAGE = "#faf9f7";

// Debug: draw every rebuilt text in red over the design (no covers), to check alignment.
const DEBUG_TEXT = false;
const dbg = (c: string) => (DEBUG_TEXT ? "rgba(255,0,0,0.75)" : c);
const dbgCover = (c: string) => (DEBUG_TEXT ? "transparent" : c);
const P: React.FC<Omit<React.ComponentProps<typeof Text>, "family">> = (p) => <Text family={EXO} {...p} color={dbg(p.color)} />;

const GAIN = "#41e84d"; // positive amounts in the history

type Rect = { x: number; y: number; w: number; h: number };
type Span = readonly [number, number];
const pushP = (t: number, [a, b]: Span) => ease.ios(seg(t, a, b));

/* ------------------------------------------------------------------ */
/* Controls, drawn the way the design's components draw them           */
/* ------------------------------------------------------------------ */

/** Button label: Exo Medium 16/24, as in the "button" component. */
const ButtonLabel: React.FC<{ rect: Rect; label: string; color: string }> = ({ rect, label, color }) => (
  <P x={rect.x} y={rect.y + 12} w={rect.w} align="center" size={16} weight={500} lineHeight={24} letterSpacing={0.024} color={color}>
    {label}
  </P>
);

/**
 * The button's own "pressing" variant (fill #3d5a80): only the button changes
 * colour, nothing is drawn around it.
 */
const PressingButton: React.FC<{ rect: Rect; label: string; amount: number }> = ({ rect, label, amount }) =>
  amount > 0 ? (
    <div style={{ position: "absolute", left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 8, background: PRESSING, opacity: amount }} />
      <ButtonLabel rect={{ ...rect, x: 0, y: 0 }} label={label} color={INK} />
    </div>
  ) : null;

/**
 * The button's "disabled" variant (white 15%, grey label), over the surface it
 * sits on. Fades out as the button becomes active.
 */
const DisabledButton: React.FC<{ rect: Rect; label: string; surface: string; opacity: number }> = ({ rect, label, surface, opacity }) =>
  opacity > 0 ? (
    <div style={{ position: "absolute", left: rect.x - 1, top: rect.y - 1, width: rect.w + 2, height: rect.h + 2, opacity, background: dbgCover(surface) }}>
      <div style={{ position: "absolute", left: 1, top: 1, width: rect.w, height: rect.h, borderRadius: 8, background: "rgba(255,255,255,0.15)" }} />
      <ButtonLabel rect={{ ...rect, x: 1, y: 1 }} label={label} color={MUTED} />
    </div>
  ) : null;

/** A light tint over a tapped card or row (a dark-UI highlight). */
const Tint: React.FC<{ rect: Rect; amount: number; radius?: number; strength?: number }> = ({ rect, amount, radius = 8, strength = 0.07 }) =>
  amount > 0 ? <Cover {...rect} radius={radius} color={`rgba(255,255,255,${strength * amount})`} /> : null;

/** A dark-mode iOS key press: the key lightens while held. */
const KeyLight: React.FC<{ rect: Rect; amount: number }> = ({ rect, amount }) =>
  amount > 0 ? <Cover {...rect} radius={5} color={`rgba(255,255,255,${0.22 * amount})`} /> : null;

/** A radio button turning on: the selected control pops in over the empty one. */
const RadioOn: React.FC<{ def: ScreenDef; x: number; y: number; t: number; at: number }> = ({ def, x, y, t, at }) => {
  const p = seg(t, at, at + 0.32);
  if (t < at || p >= 1) return null;
  return (
    <>
      <Cover x={x} y={y} w={26} h={26} radius={13} color={SURFACE} />
      <Sprite def={def} x={x} y={y} w={26} h={26} style={{ transform: `scale(${0.55 + 0.45 * pop(p, 0.18)})`, borderRadius: 13 }} />
    </>
  );
};

/** A round action on the dashboard dims while pressed (no shape around it). */
const ActionPress: React.FC<{ x: number; amount: number }> = ({ x, amount }) =>
  amount > 0 ? <Cover x={x} y={620} w={48} h={48} radius={24} color={`rgba(0,0,0,${0.25 * amount})`} /> : null;

const Scrim: React.FC<{ a: number }> = ({ a }) => (a > 0 ? <Cover x={0} y={0} w={VIEW_W} h={VIEW_H} color={`rgba(0,0,0,${0.3 * a})`} /> : null);

/**
 * A bottom drawer or dialogue exported on its own. Figma anti-aliases its top
 * corners against white, so the corners are drawn here in the drawer's own
 * colour and the export is used only inside them. Children are in the
 * drawer's coordinates.
 */
const Overlay: React.FC<{ def: ScreenDef; y: number; radius: number; color: string; children?: React.ReactNode }> = ({ def, y, radius, color, children }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: y,
      width: VIEW_W,
      height: def.h,
      borderTopLeftRadius: radius,
      borderTopRightRadius: radius,
      overflow: "hidden",
      background: color,
    }}
  >
    <Sprite def={def} x={radius} y={0} w={VIEW_W - 2 * radius} h={radius} />
    <Sprite def={def} x={0} y={radius} w={VIEW_W} h={def.h - radius} />
    {children}
  </div>
);

const Coin: React.FC<{ src: string; x: number; y: number; size: number; style?: React.CSSProperties }> = ({ src, x, y, size, style }) => (
  <Img src={staticFile(src)} style={{ position: "absolute", left: x, top: y, width: size, height: size, display: "block", ...style }} />
);

/* ------------------------------------------------------------------ */
/* 01  Fiat banking dashboard                                          */
/* ------------------------------------------------------------------ */
const Fiat: React.FC = () => <ScreenView def={S.fiat} background={BG} />;

/* ------------------------------------------------------------------ */
/* Performance charts                                                  */
/* ------------------------------------------------------------------ */
type ChartBox = { left: number; right: number; top: number; bottom: number; base: number };
const DASH_CHART: ChartBox = { left: 10, right: 354.5, top: 236, bottom: 478, base: 414 };
const COIN_CHART: ChartBox = { left: 0, right: 311.5, top: 300, bottom: 508, base: 473 };

/** The performance line draws itself left to right (the dashed baseline is there from the start). */
const ChartReveal: React.FC<{ p: number; box: ChartBox }> = ({ p, box }) => {
  if (p >= 1) return null;
  const x = lerp(box.left - 2, box.right + 2, p);
  const w = VIEW_W - x + 14;
  return (
    <div style={{ position: "absolute", left: x - 14, top: box.top, width: w, height: box.bottom - box.top, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(90deg, rgba(0,0,2,0) 0, ${BG} 14px)` }} />
      {/* the baseline, same dash phase as the export (5 on, 5 off, first dash ends at x 2.33) */}
      <svg style={{ position: "absolute", left: -(x - 14), top: box.base - box.top - 1, overflow: "visible" }} width={VIEW_W} height={2}>
        <line x1={0} y1={1} x2={VIEW_W} y2={1} stroke={MUTED} strokeWidth={1} strokeDasharray="5 5" strokeDashoffset={8 / 3} />
      </svg>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 02, 12, 23  Crypto dashboard                                        */
/* ------------------------------------------------------------------ */
// History (image coordinates of the 1592 pt dashboard)
const ROW_TOP = 1039; // Tuesday's first transaction
const ROW_H = 92;
const SELL_ROW = 1163; // Monday's "Sell" row, for its minus icon
const LIST_END = 1486; // bottom navigation starts

/** The send: Tuesday's USDC row as an outgoing transaction. */
const SendRow: React.FC<{ def: ScreenDef }> = ({ def }) => (
  <>
    {/* the whole row, page margins and the list's side borders included */}
    <Sprite def={def} x={0} y={ROW_TOP} w={VIEW_W} h={ROW_H} at={[0, 0]} />
    {/* the minus avatar of an outgoing transaction (as on "Sell") */}
    <Sprite def={def} x={28} y={SELL_ROW + 18} w={48} h={56} at={[28, 18]} />
    <Cover x={86} y={14} w={60} h={21} color={dbgCover(SURFACE)} />
    <P x={88} y={14.5} size={14} weight={500} lineHeight={19} letterSpacing={0.014} color={INK}>
      Send
    </P>
    <Cover x={262} y={35} w={88} h={22} color={dbgCover(SURFACE)} />
    <P x={143} y={36.5} w={200} align="right" size={14} weight={400} lineHeight={19} letterSpacing={0.014} color={INK}>
      -{gbp(SEND_GBP)}
    </P>
  </>
);

/** The conversion: Tuesday's row (the plus avatar of money coming in), as Bitcoin received. */
const ConvertRow: React.FC<{ def: ScreenDef }> = ({ def }) => (
  <>
    <Sprite def={def} x={0} y={ROW_TOP} w={VIEW_W} h={ROW_H} at={[0, 0]} />
    <Cover x={86} y={14} w={60} h={21} color={dbgCover(SURFACE)} />
    <P x={88} y={14.5} size={14} weight={500} lineHeight={19} letterSpacing={0.014} color={INK}>
      Convert
    </P>
    <Cover x={87} y={39} w={122} h={18} color={dbgCover(SURFACE)} />
    <Coin src={COIN_SVG.btc} x={88} y={40} size={16} />
    <P x={112} y={40} size={12} weight={500} lineHeight={16} letterSpacing={0.06} color={MUTED}>
      Bitcoin (BTC)
    </P>
    <Cover x={262} y={35} w={88} h={22} color={dbgCover(SURFACE)} />
    <P x={143} y={36.5} w={200} align="right" size={14} weight={500} lineHeight={19} letterSpacing={0.014} color={GAIN}>
      +{gbp(BTC_GBP)}
    </P>
  </>
);

// The wallets row. The design after the conversion (422:52988) starts with
// the new Bitcoin wallet; scrolled one card (216 pt) along it shows the same
// cards as the dashboard before it (392:9630), so the row is put together
// from both exports and slides between them.
const WALLETS_Y = 750;
const WALLETS_H = 205;
const CARD_STEP = 216;

const WalletStrip: React.FC<{ offset: number; usdc: number; btc: number }> = ({ offset, usdc, btc }) => (
  <>
    <Cover x={0} y={WALLETS_Y} w={VIEW_W} h={WALLETS_H} color={BG} />
    <div style={{ position: "absolute", left: 0, top: WALLETS_Y, width: VIEW_W, height: WALLETS_H, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W + CARD_STEP, height: WALLETS_H, transform: `translateX(${offset}px)` }}>
        <Sprite def={S.cryptoConverted} x={0} y={WALLETS_Y} w={CARD_STEP + 16} h={WALLETS_H} at={[0, 0]} />
        <Sprite def={S.cryptoAfter} x={16} y={WALLETS_Y} w={VIEW_W - 16} h={WALLETS_H} at={[CARD_STEP + 16, 0]} />
        {/* Bitcoin card (design: £100.00) */}
        <Cover x={31} y={130} w={110} h={22} color={dbgCover(SURFACE)} />
        <P x={32} y={129} size={16} weight={500} lineHeight={24} letterSpacing={0.024} color={INK}>
          {gbp(btc)}
        </P>
        {/* USDC card */}
        <Cover x={247 + CARD_STEP} y={130} w={110} h={22} color={dbgCover(SURFACE)} />
        <P x={248 + CARD_STEP} y={129} size={16} weight={500} lineHeight={24} letterSpacing={0.024} color={INK}>
          {gbp(usdc)}
        </P>
      </div>
    </div>
  </>
);

type Inserted = { row: React.ReactNode; p: number; glow: number };

const CryptoDash: React.FC<{
  def: ScreenDef;
  scroll?: number;
  chart?: number;
  total?: number;
  usdc?: number;
  inserts?: Inserted[]; // new history rows, top first
  wallets?: { offset: number; usdc: number; btc: number };
  sendPress?: number;
  convertPress?: number;
  bump?: number;
}> = ({ def, scroll = 0, chart = 1, total, usdc, inserts = [], wallets, sendPress = 0, convertPress = 0, bump = 0 }) => {
  const shown = inserts.filter((r) => r.p > 0);
  const shift = shown.reduce((s, r) => s + r.p * ROW_H, 0);
  let y = ROW_TOP;
  return (
    <ScreenView
      def={def}
      scroll={scroll}
      background={BG}
      content={
        <>
          {chart < 1 && <ChartReveal p={chart} box={DASH_CHART} />}
          {total !== undefined && (
            <>
              <Cover x={16} y={142} w={260} h={40} color={dbgCover(BG)} />
              <P
                x={16}
                y={140}
                size={33}
                weight={700}
                lineHeight={44}
                letterSpacing={0.0825}
                color={INK}
                style={{ transform: `scale(${1 + 0.03 * bump})`, transformOrigin: "0 50%" }}
              >
                {gbp(total)}
              </P>
            </>
          )}
          {usdc !== undefined && (
            <>
              <Cover x={247} y={880} w={110} h={22} color={dbgCover(SURFACE)} />
              <P x={248} y={879} size={16} weight={500} lineHeight={24} letterSpacing={0.024} color={INK}>
                {gbp(usdc)}
              </P>
            </>
          )}
          {wallets && <WalletStrip {...wallets} />}
          <ActionPress x={115.5} amount={sendPress} />
          <ActionPress x={307.5} amount={convertPress} />
          {shown.length > 0 && (
            <>
              {/* everything below Tuesday's header moves down by the new rows */}
              <Cover x={0} y={ROW_TOP} w={VIEW_W} h={LIST_END - ROW_TOP + shift} color={BG} />
              <Sprite def={def} x={0} y={ROW_TOP} w={VIEW_W} h={LIST_END - ROW_TOP} at={[0, ROW_TOP + shift]} />
              {shown.map((r, i) => {
                const top = y;
                y += r.p * ROW_H;
                return (
                  <div key={i} style={{ position: "absolute", left: 0, top, width: VIEW_W, height: r.p * ROW_H, overflow: "hidden" }}>
                    <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: ROW_H, opacity: seg(r.p, 0.25, 1) }}>
                      {r.row}
                      <Tint rect={{ x: 16, y: 0, w: 343, h: ROW_H }} amount={r.glow} radius={0} strength={0.06} />
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </>
      }
    />
  );
};

/** A new history row: grows in, glows, the glow fades. */
const inserted = (t: number, [a, b]: Span, row: React.ReactNode): Inserted => ({
  row,
  p: ease.ios(seg(t, a, b)),
  glow: t < b ? seg(t, a, b) : 1 - seg(t, b + 0.3, b + 1.4),
});

/* ------------------------------------------------------------------ */
/* Modal sheets: the send flow (03-08) and the conversion (14-18)      */
/* ------------------------------------------------------------------ */
const SHEET_TOP = 51; // the sheet's edge in the design
const CARD_TOP = 41; // the screen behind the sheet, drawn as a grey card
const KEYPAD_TOP = 521;
const CONFIRM: Rect = { x: 16, y: 715, w: 343, h: 48 };
const NEXT: Rect = { x: 16, y: 457, w: 343, h: 48 };

/** The sheet, its top edge at `top`; children are in screen coordinates. */
const Sheet: React.FC<{ top: number; radius?: number; children: React.ReactNode }> = ({ top, radius = 10, children }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top,
      width: VIEW_W,
      height: VIEW_H - top,
      borderTopLeftRadius: radius,
      borderTopRightRadius: radius,
      overflow: "hidden",
      background: BG,
    }}
  >
    <div style={{ position: "absolute", left: 0, top: -top, width: VIEW_W, height: VIEW_H }}>{children}</div>
  </div>
);

/**
 * The dashboard behind the sheet: it steps back into the card at the top, and
 * takes the card's grey as the design draws it.
 */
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
        }}
      >
        {children}
        <Cover x={0} y={0} w={VIEW_W} h={VIEW_H} color={CARD_GREY} style={{ opacity: p }} />
      </div>
    </div>
  );
};

const enabledAt = (t: number, at: number) => seg(t, at + 0.12, at + 0.32);

/** Pick an asset: the send's "Select asset" and the conversion's "Convert from" (same list, retitled). */
const AssetPicker: React.FC<{ t: number; def: ScreenDef; press: number; confirmPress: number; available: typeof AVAILABLE }> = ({
  t,
  def,
  press,
  confirmPress,
  available,
}) => {
  const release = press + 0.15;
  const enabled = enabledAt(t, press);
  return (
    <>
      <ScreenImg def={def} />
      {/* balances made to match the wallet cards on the dashboard (see timeline.ts) */}
      {(
        [
          [228, available.USDT],
          [303, available.USDC],
          [378, available.DAI],
          [453, available.ADA],
        ] as const
      ).map(([y, v]) => (
        <React.Fragment key={y}>
          <Cover x={149} y={y} w={70} h={16} color={dbgCover(SURFACE)} />
          <P x={150} y={y} size={12} weight={500} lineHeight={16} letterSpacing={0.06} color={MUTED}>
            {gbp(v)}
          </P>
        </React.Fragment>
      ))}
      {/* USDC is drawn selected in the design; before the tap it looks like the others */}
      {t < release && <Sprite def={def} x={318} y={209.5} w={26} h={26} at={[318, 284.5]} />}
      <RadioOn def={def} x={318} y={284.5} t={t} at={release} />
      {/* Confirm stays disabled until an asset is chosen (its disabled state, from 391:11582) */}
      {enabled < 1 && <Sprite def={S.contacts} x={15} y={714} w={345} h={50} style={{ opacity: 1 - enabled }} />}
      <PressingButton rect={CONFIRM} label="Confirm" amount={pressAmount(t, confirmPress)} />
    </>
  );
};

const Method: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ScreenImg def={S.method} />
    <Tint rect={{ x: 16, y: 292, w: 343, h: 72 }} amount={pressAmount(t, T.findPress, 0.18)} />
  </>
);

const Contacts: React.FC<{ t: number }> = ({ t }) => {
  const release = T.adammaPress + 0.15;
  const enabled = enabledAt(t, T.adammaPress);
  return (
    <>
      <ScreenImg def={S.contacts} />
      {t >= release && <Sprite def={S.contactPicked} x={318} y={401.5} w={26} h={26} />}
      <RadioOn def={S.contactPicked} x={318} y={401.5} t={t} at={release} />
      {/* Confirm becomes active (391:11583's button) */}
      {enabled > 0 && <Sprite def={S.contactPicked} x={15} y={714} w={345} h={50} style={{ opacity: enabled }} />}
      <PressingButton rect={CONFIRM} label="Confirm" amount={pressAmount(t, T.contactConfirmPress)} />
    </>
  );
};

/** Convert to: the Fiat currency tab, then the Crypto tab, then Bitcoin. */
const ConvertTo: React.FC<{ t: number }> = ({ t }) => {
  const tab = ease.inOut(seg(t, C.chipSwitch[0], C.chipSwitch[1]));
  const release = C.btcPress + 0.15;
  const enabled = enabledAt(t, C.btcPress);
  return (
    <>
      <ScreenImg def={S.toFiat} />
      {tab > 0 && <div style={{ position: "absolute", inset: 0, opacity: tab }}><ScreenImg def={S.toCrypto} /></div>}
      {/* the list empties and refills rather than showing both lists at once */}
      {tab > 0 && tab < 1 && <Cover x={20} y={326} w={335} h={374} color={SURFACE} style={{ opacity: 1 - Math.abs(2 * tab - 1) }} />}
      <Tint rect={{ x: 133, y: 185, w: 67, h: 35 }} amount={pressAmount(t, C.cryptoChipPress)} radius={17.5} strength={0.12} />
      {t >= release && <Sprite def={S.toBtc} x={318} y={565.5} w={26} h={26} />}
      <RadioOn def={S.toBtc} x={318} y={565.5} t={t} at={release} />
      {enabled > 0 && <Sprite def={S.toBtc} x={15} y={714} w={345} h={50} style={{ opacity: enabled }} />}
      <PressingButton rect={CONFIRM} label="Confirm" amount={pressAmount(t, C.toConfirmPress)} />
    </>
  );
};

/** Pounds typed so far and how recently the figure changed. */
const typedAt = (t: number, keys: readonly number[]) => {
  let n = 0;
  keys.forEach((k, i) => {
    if (t >= k) n = i + 1;
  });
  const since = n > 0 ? t - keys[n - 1] : 1;
  const digits = KEY_DIGITS.slice(0, n).join("");
  return { gbpValue: digits === "" ? 0 : Number(digits), popScale: 1 + 0.05 * (1 - ease.out(Math.min(1, since / 0.18))) };
};

/** The typed amount, Exo SemiBold 46, centred; pops a little on each key. */
const TypedAmount: React.FC<{ y: number; value: number; popScale: number }> = ({ y, value, popScale }) => (
  <>
    <Cover x={16} y={y + 2} w={343} h={58} color={dbgCover(BG)} />
    <P x={0} y={y} w={VIEW_W} align="center" size={46} weight={600} lineHeight={61} color={INK} style={{ transform: `scale(${popScale})`, transformOrigin: "50% 55%" }}>
      {gbp(value)}
    </P>
  </>
);

const Caption: React.FC<{ y: number; cover: Rect; children: React.ReactNode; color?: string; size?: 12 | 14 }> = ({ y, cover, children, color = MUTED, size = 12 }) => (
  <>
    <Cover {...cover} color={dbgCover(BG)} />
    <P
      x={0}
      y={y}
      w={VIEW_W}
      align="center"
      size={size}
      weight={500}
      lineHeight={size === 12 ? 16 : 19}
      letterSpacing={size === 12 ? 0.06 : 0.014}
      color={color}
    >
      {children}
    </P>
  </>
);

const SendAmountBody: React.FC<{ t: number }> = ({ t }) => {
  const { gbpValue, popScale } = typedAt(t, T.keys);
  const enabled = enabledAt(t, T.keys[0] - 0.1);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: VIEW_H, background: BG }}>
      <Band def={S.amount} y0={0} y1={KEYPAD_TOP} top={0}>
        {/* what is available to send: the USDC wallet (design: £10,000.00) */}
        <Caption y={233} cover={{ x: 100, y: 232, w: 175, h: 18 }}>
          {gbp(AVAILABLE.USDC)} available
        </Caption>
        <TypedAmount y={289} value={gbpValue} popScale={popScale} />
        {/* the USDC equivalent at the review's rate (design: ~126.45 for £100.00) */}
        <Caption y={350} cover={{ x: 90, y: 350, w: 195, h: 16 }}>
          ~{dp2(usdcFor(gbpValue))} USDC
        </Caption>
        <DisabledButton rect={NEXT} label="Next" surface={BG} opacity={1 - enabled} />
        <PressingButton rect={NEXT} label="Next" amount={pressAmount(t, T.nextPress)} />
      </Band>
    </div>
  );
};

const ConvertAmountBody: React.FC<{ t: number }> = ({ t }) => {
  const { gbpValue, popScale } = typedAt(t, C.keys);
  const enabled = enabledAt(t, C.keys[0] - 0.1);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: VIEW_H, background: BG }}>
      <Band def={S.convAmount} y0={0} y1={KEYPAD_TOP} top={0}>
        {/* the USDC wallet after the send (design: £10,000.00) */}
        <Caption y={217} cover={{ x: 100, y: 216, w: 175, h: 18 }}>
          {gbp(AVAILABLE_CONVERT.USDC)} available
        </Caption>
        <TypedAmount y={241} value={gbpValue} popScale={popScale} />
        <Caption y={302} cover={{ x: 90, y: 302, w: 195, h: 16 }}>
          ~{dp2(usdcFor(gbpValue))} USDC
        </Caption>
        {/* Bitcoin received at the list's price, after the review's fee (design: 0.001406) */}
        <Caption y={406} cover={{ x: 110, y: 405, w: 155, h: 21 }} color={INK} size={14}>
          {btcFor(gbpValue).toFixed(6)} BTC
        </Caption>
        <DisabledButton rect={NEXT} label="Next" surface={BG} opacity={1 - enabled} />
        <PressingButton rect={NEXT} label="Next" amount={pressAmount(t, C.nextPress)} />
      </Band>
    </div>
  );
};

const AmountKeypad: React.FC<{ t: number; def: ScreenDef; keys: readonly number[]; top?: number }> = ({ t, def, keys, top = KEYPAD_TOP }) => (
  <Band def={def} y0={KEYPAD_TOP} y1={VIEW_H} top={top}>
    {KEY_DIGITS.map((k, i) => (
      <KeyLight key={i} rect={amountKey(k)} amount={pressAmount(t, keys[i], 0.1)} />
    ))}
  </Band>
);

/** The amount screen arriving: pushed in while its keyboard rises from the bottom. */
const PushToAmount: React.FC<{ p: number; from: React.ReactNode; body: React.ReactNode; keypad: (top: number) => React.ReactNode }> = ({ p, from, body, keypad }) => (
  <>
    <Push p={p} from={from} to={body} />
    {keypad(KEYPAD_TOP + (VIEW_H - KEYPAD_TOP) * (1 - p))}
  </>
);

const SendSheetBody: React.FC<{ t: number }> = ({ t }) => {
  const asset = <AssetPicker t={t} def={S.asset} press={T.usdcPress} confirmPress={T.assetConfirmPress} available={AVAILABLE} />;
  if (t < T.push34[0]) return asset;
  if (t < T.push34[1]) return <Push p={pushP(t, T.push34)} from={asset} to={<Method t={t} />} />;
  if (t < T.push56[0]) return <Method t={t} />;
  if (t < T.push56[1]) return <Push p={pushP(t, T.push56)} from={<Method t={t} />} to={<Contacts t={t} />} />;
  if (t < T.push78[0]) return <Contacts t={t} />;
  const keypad = (top: number) => <AmountKeypad t={t} def={S.amount} keys={T.keys} top={top} />;
  if (t < T.push78[1]) return <PushToAmount p={pushP(t, T.push78)} from={<Contacts t={t} />} body={<SendAmountBody t={t} />} keypad={keypad} />;
  return (
    <>
      <SendAmountBody t={t} />
      {keypad(KEYPAD_TOP)}
    </>
  );
};

const ConvertSheetBody: React.FC<{ t: number }> = ({ t }) => {
  const from = <AssetPicker t={t} def={S.from} press={C.usdcPress} confirmPress={C.fromConfirmPress} available={AVAILABLE_CONVERT} />;
  if (t < C.pushTo[0]) return from;
  if (t < C.pushTo[1]) return <Push p={pushP(t, C.pushTo)} from={from} to={<ConvertTo t={t} />} />;
  if (t < C.pushAmount[0]) return <ConvertTo t={t} />;
  const keypad = (top: number) => <AmountKeypad t={t} def={S.convAmount} keys={C.keys} top={top} />;
  if (t < C.pushAmount[1]) return <PushToAmount p={pushP(t, C.pushAmount)} from={<ConvertTo t={t} />} body={<ConvertAmountBody t={t} />} keypad={keypad} />;
  return (
    <>
      <ConvertAmountBody t={t} />
      {keypad(KEYPAD_TOP)}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 05  Contacts permission dialogue                                    */
/* ------------------------------------------------------------------ */
const DIALOG_TOP = 334;

const PermissionDialog: React.FC<{ t: number }> = ({ t }) => {
  const up = ease.ios(seg(t, T.dialogUp[0], T.dialogUp[1]));
  const down = ease.ios(seg(t, T.dialogDown[0], T.dialogDown[1]));
  const shown = up * (1 - down);
  if (shown <= 0) return null;
  return (
    <>
      <Scrim a={shown} />
      <Overlay def={S.dialogue} y={DIALOG_TOP + (VIEW_H - DIALOG_TOP) * (1 - shown)} radius={16} color={SURFACE}>
        <PressingButton rect={{ x: 16, y: 260, w: 343, h: 48 }} label="OK" amount={pressAmount(t, T.okPress)} />
      </Overlay>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Reviews, Security PIN                                               */
/* ------------------------------------------------------------------ */
const REVIEW_CONFIRM: Rect = { x: 16, y: 714, w: 343, h: 48 };

const SendReview: React.FC<{ t: number }> = ({ t }) => (
  <ScreenView def={S.review} background={BG} content={<PressingButton rect={REVIEW_CONFIRM} label="Confirm" amount={pressAmount(t, T.reviewConfirmPress)} />} />
);

// Confirm conversion: the two coin logos (60 pt, Bitcoin over USD Coin)
const COINS_Y = 143;
const USDC_X = 137.5;
const BTC_X = 177.5;
const COINS_TRAVEL = 26; // how far apart each starts

/** A value on the review's card, Exo Medium 14. */
const CardValue: React.FC<{ y: number; children: React.ReactNode }> = ({ y, children }) => (
  <>
    <Cover x={30} y={y - 1} w={150} h={21} color={dbgCover(SURFACE)} />
    <P x={32} y={y} size={14} weight={500} lineHeight={19} letterSpacing={0.014} color={INK}>
      {children}
    </P>
  </>
);

const ConvertReview: React.FC<{ t: number }> = ({ t }) => {
  const p = ease.out(seg(t, C.iconsIn[0], C.iconsIn[1]));
  const o = ease.out(seg(t, C.iconsIn[0], C.iconsIn[0] + 0.3));
  const d = COINS_TRAVEL * (1 - p);
  return (
    <ScreenView
      def={S.convReview}
      background={BG}
      content={
        <>
          {/* drawn from the logos' vectors throughout, so nothing swaps when they settle */}
          <Cover x={USDC_X - 4} y={COINS_Y - 2} w={BTC_X - USDC_X + 68} h={64} color={BG} />
          <Coin src={COIN_SVG.usdc} x={USDC_X - d} y={COINS_Y} size={60} style={{ opacity: o }} />
          <Coin src={COIN_SVG.btc} x={BTC_X + d} y={COINS_Y} size={60} style={{ opacity: o }} />
          {/* design: 126.45 USDC, 0.001406 BTC (see timeline.ts) */}
          <CardValue y={323}>{dp2(usdcFor(100))} USDC</CardValue>
          <CardValue y={398}>{btcFor(100).toFixed(6)} BTC</CardValue>
          <PressingButton rect={REVIEW_CONFIRM} label="Confirm" amount={pressAmount(t, C.reviewConfirmPress)} />
        </>
      }
    />
  );
};

const PIN_TOP = 211;
const FIELD_Y = 158; // in the drawer
const PIN_NEXT: Rect = { x: 16, y: 246, w: 343, h: 48 };

const PinDrawer: React.FC<{ t: number; y: number; x: TxnTimes }> = ({ t, y, x }) => {
  const enabled = seg(t, x.pinKeys[3] + 0.12, x.pinKeys[3] + 0.36);
  return (
    <Overlay def={S.pin} y={y} radius={8} color={BG}>
      {PIN_DIGITS.map((k, i) => {
        // each field is empty until its key is pressed, then shows the mask
        const fx = 63.5 + 64 * i;
        const star = { x: fx + 19, y: FIELD_Y + 19, w: 18, h: 18 };
        const at = x.pinKeys[i] + 0.04;
        const s = seg(t, at, at + 0.22);
        if (s >= 1) return null;
        return (
          <React.Fragment key={i}>
            <Cover {...star} color={dbgCover(FIELD)} />
            {t >= at && <Sprite def={S.pin} {...star} style={{ transform: `scale(${0.4 + 0.6 * pop(s, 0.2)})` }} />}
          </React.Fragment>
        );
      })}
      <DisabledButton rect={PIN_NEXT} label="Next" surface={SURFACE} opacity={1 - enabled} />
      <PressingButton rect={PIN_NEXT} label="Next" amount={pressAmount(t, x.pinNextPress)} />
      {PIN_DIGITS.map((k, i) => {
        const r = pinKey(k);
        return <KeyLight key={i} rect={{ ...r, y: r.y - PIN_TOP }} amount={pressAmount(t, x.pinKeys[i], 0.1)} />;
      })}
    </Overlay>
  );
};

const ReviewWithPin: React.FC<{ t: number; x: TxnTimes; review: React.ReactNode }> = ({ t, x, review }) => {
  const shown = ease.ios(seg(t, x.pinUp[0], x.pinUp[1]));
  return (
    <>
      {review}
      <Scrim a={shown} />
      {shown > 0 && <PinDrawer t={t} x={x} y={PIN_TOP + (VIEW_H - PIN_TOP) * (1 - shown)} />}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Success: transaction successful, convert successful                 */
/* ------------------------------------------------------------------ */
const SUCCESS_TOP = 487;

/** The green screen (with its own status bar), without the sheet. */
const Green: React.FC<{ opacity: number }> = ({ opacity }) =>
  opacity > 0 ? (
    <div style={{ position: "absolute", inset: 0, background: GREEN, opacity }}>
      {/* only the status bar from the export: lower rows carry the sheet's edge */}
      <Band def={S.success} y0={0} y1={44} top={0} />
    </div>
  ) : null;

const SuccessSheet: React.FC<{ t: number; shown: number; x: TxnTimes; def: ScreenDef; message?: string }> = ({ t, shown, x, def, message }) => {
  if (shown <= 0) return null;
  const ip = seg(t, x.iconPop[0], x.iconPop[1]);
  return (
    // the sheet's corners in the export already sit on this green
    <Band def={def} y0={SUCCESS_TOP} y1={VIEW_H} top={SUCCESS_TOP + (VIEW_H - SUCCESS_TOP) * (1 - shown)}>
      {ip < 1 && (
        <>
          <Cover x={164} y={516} w={47} h={47} color={SURFACE} />
          {t >= x.iconPop[0] && (
            <Sprite def={def} x={164} y={516} w={47} h={47} style={{ transform: `scale(${0.4 + 0.6 * pop(ip, 0.14)})`, opacity: seg(ip, 0, 0.3) }} />
          )}
        </>
      )}
      {message && (
        <>
          <Cover x={16} y={606} w={343} h={21} color={dbgCover(SURFACE)} />
          <P x={0} y={607} w={VIEW_W} align="center" size={14} weight={400} lineHeight={19} letterSpacing={0.014} color={INK}>
            {message}
          </P>
        </>
      )}
      <PressingButton rect={{ x: 16, y: 658, w: 343, h: 48 }} label="OK" amount={pressAmount(t, x.successOkPress)} />
    </Band>
  );
};

/** Review + PIN, then the green screen and its sheet. */
const TxnEnd: React.FC<{ t: number; x: TxnTimes; review: React.ReactNode; success: ScreenDef; message?: string }> = ({ t, x, review, success, message }) => {
  if (t < x.greenIn[0]) return <ReviewWithPin t={t} x={x} review={review} />;
  const g = ease.out(seg(t, x.greenIn[0], x.greenIn[1]));
  const up = ease.ios(seg(t, x.successUp[0], x.successUp[1]));
  const down = ease.ios(seg(t, x.successDown[0], x.successDown[1]));
  return (
    <>
      {g < 1 && <ReviewWithPin t={t} x={x} review={review} />}
      <Green opacity={g} />
      <SuccessSheet t={t} shown={up * (1 - down)} x={x} def={success} message={message} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 22  Bitcoin asset screen                                            */
/* ------------------------------------------------------------------ */
const CoinScreen: React.FC<{ t: number }> = ({ t }) => (
  <ScreenView
    def={S.coin}
    background={BG}
    content={
      <>
        <ChartReveal p={ease.inOut(seg(t, C.coinChart[0], C.coinChart[1]))} box={COIN_CHART} />
        {/* design: £100.00 */}
        <Cover x={15} y={184} w={120} h={30} color={dbgCover(BG)} />
        <P x={16} y={183} size={24} weight={700} lineHeight={32} color={INK}>
          {gbp(BTC_GBP)}
        </P>
      </>
    }
  />
);

/* ------------------------------------------------------------------ */
/* The flow                                                            */
/* ------------------------------------------------------------------ */
const settleBump = (t: number, end: number) => Math.sin(Math.PI * seg(t, end, end + 0.35));

/** 12: back on the dashboard after the send; it stays there until Convert. */
const AfterSend: React.FC<{ t: number }> = ({ t }) => (
  <CryptoDash
    def={S.cryptoAfter}
    scroll={SCROLL_HISTORY * ease.scroll(seg(t, T.scrollDown[0], T.scrollDown[1]))}
    total={lerp(TOTAL_BEFORE, TOTAL_AFTER, ease.inOut(seg(t, T.balanceCount[0], T.balanceCount[1])))}
    bump={settleBump(t, T.balanceCount[1])}
    usdc={lerp(USDC_BEFORE, USDC_AFTER, ease.inOut(seg(t, T.usdcCount[0], T.usdcCount[1])))}
    inserts={[inserted(t, T.insertRow, <SendRow def={S.cryptoAfter} />)]}
    convertPress={pressAmount(t, C.convertPress)}
  />
);

/** 23: the dashboard after the conversion, where it was left, then back to the top. */
const AfterConvert: React.FC<{ t: number }> = ({ t }) => {
  const nudge = ease.scroll(seg(t, C.nudge[0], C.nudge[1]));
  const up = ease.inOut(seg(t, C.scrollUp[0], C.scrollUp[1]));
  const send = { row: <SendRow def={S.cryptoConverted} />, p: 1, glow: 0 };
  return (
    <CryptoDash
      def={S.cryptoConverted}
      scroll={lerp(SCROLL_HISTORY, SCROLL_HISTORY_2, nudge) * (1 - up)}
      total={lerp(TOTAL_AFTER, TOTAL_FINAL, ease.inOut(seg(t, C.totalCount[0], C.totalCount[1])))}
      bump={settleBump(t, C.totalCount[1])}
      wallets={{
        offset: -CARD_STEP * (1 - ease.ios(seg(t, C.walletInsert[0], C.walletInsert[1]))),
        usdc: lerp(USDC_AFTER, USDC_FINAL, ease.inOut(seg(t, C.usdcCount[0], C.usdcCount[1]))),
        btc: BTC_GBP,
      }}
      inserts={[inserted(t, C.insertRow, <ConvertRow def={S.cryptoConverted} />), send]}
    />
  );
};

/** A dashboard with a modal sheet over it; the sheet grows to the full-screen review at the end. */
const SheetFlow: React.FC<{ t: number; dash: React.ReactNode; up: Span; grow: Span; body: React.ReactNode; amount: React.ReactNode; keypad: (top: number) => React.ReactNode; review: React.ReactNode }> = ({
  t,
  dash,
  up,
  grow,
  body,
  amount,
  keypad,
  review,
}) => {
  if (t < grow[0]) {
    const p = ease.ios(seg(t, up[0], up[1]));
    return (
      <>
        <BehindSheet p={p}>{dash}</BehindSheet>
        <Sheet top={SHEET_TOP + (VIEW_H - SHEET_TOP) * (1 - p)}>{body}</Sheet>
      </>
    );
  }
  // the sheet grows to the full-screen review; the keyboard drops away
  const q = pushP(t, grow);
  return (
    <>
      <BehindSheet p={1}>{dash}</BehindSheet>
      <Sheet top={SHEET_TOP * (1 - q)} radius={10 * (1 - q)}>
        <Push p={q} from={amount} to={review} />
        {keypad(KEYPAD_TOP + (VIEW_H - KEYPAD_TOP) * q)}
      </Sheet>
    </>
  );
};

const Flow: React.FC<{ t: number }> = ({ t }) => {
  // 01 -> 02: the Crypto tab
  if (t < T.tabSwitch[0]) return <Fiat />;
  const chart = ease.inOut(seg(t, T.chartDraw[0], T.chartDraw[1]));
  if (t < T.tabSwitch[1]) {
    return (
      <>
        <Fiat />
        <div style={{ position: "absolute", inset: 0, opacity: ease.out(seg(t, T.tabSwitch[0], T.tabSwitch[1])) }}>
          <CryptoDash def={S.crypto} chart={0} />
        </div>
      </>
    );
  }
  const dash = <CryptoDash def={S.crypto} chart={chart} sendPress={pressAmount(t, T.sendPress)} />;
  if (t < T.sheetUp[0]) return dash;

  // 03-09: the send's sheet, growing into its review
  if (t < T.push89[1]) {
    return (
      <SheetFlow
        t={t}
        dash={dash}
        up={T.sheetUp}
        grow={T.push89}
        body={<SendSheetBody t={t} />}
        amount={<SendAmountBody t={t} />}
        keypad={(top) => <AmountKeypad t={t} def={S.amount} keys={T.keys} top={top} />}
        review={<SendReview t={t} />}
      />
    );
  }

  // 09-11: review, PIN, transaction successful
  if (t < T.greenOut[0]) return <TxnEnd t={t} x={T} review={<SendReview t={t} />} success={S.success} />;

  // 12: back on the dashboard
  if (t < C.sheetUp[0]) {
    const out = ease.inOut(seg(t, T.greenOut[0], T.greenOut[1]));
    return (
      <>
        <AfterSend t={t} />
        <Green opacity={1 - out} />
      </>
    );
  }

  // 13-19: Convert, the conversion's sheet, growing into its review
  if (t < C.pushReview[1]) {
    return (
      <SheetFlow
        t={t}
        dash={<AfterSend t={t} />}
        up={C.sheetUp}
        grow={C.pushReview}
        body={<ConvertSheetBody t={t} />}
        amount={<ConvertAmountBody t={t} />}
        keypad={(top) => <AmountKeypad t={t} def={S.convAmount} keys={C.keys} top={top} />}
        review={<ConvertReview t={t} />}
      />
    );
  }

  // 19-21: confirm conversion, PIN, convert successful
  if (t < C.greenOut[0]) {
    const msg = `${dp2(usdcFor(100))} USDC for ${btcFor(100).toFixed(6)} BTC.`;
    return <TxnEnd t={t} x={C} review={<ConvertReview t={t} />} success={S.convSuccess} message={msg} />;
  }

  // 22: the Bitcoin screen, under the green as it fades
  if (t < C.popBack[0]) {
    const out = ease.inOut(seg(t, C.greenOut[0], C.greenOut[1]));
    return (
      <>
        <CoinScreen t={t} />
        <Green opacity={1 - out} />
      </>
    );
  }

  // 22 -> 23: back to the dashboard (an iOS pop)
  if (t < C.popBack[1]) return <Push p={1 - pushP(t, C.popBack)} from={<AfterConvert t={t} />} to={<CoinScreen t={t} />} />;
  return <AfterConvert t={t} />;
};

/** How far a sheet's black status bar has replaced the screen's own, 0..1. */
const sheetness = (t: number) => {
  for (const [up, grow] of [
    [T.sheetUp, T.push89],
    [C.sheetUp, C.pushReview],
  ] as const) {
    if (t < up[0] || t >= grow[1]) continue;
    if (t < grow[0]) return ease.ios(seg(t, up[0], up[1]));
    return 1 - ease.ios(seg(t, grow[0], grow[1]));
  }
  return 0;
};

const SheetStatusBar: React.FC<{ t: number }> = ({ t }) => {
  const d = clamp(sheetness(t));
  return d > 0 ? <Band def={S.asset} y0={0} y1={40} top={0} style={{ opacity: d }} /> : null;
};

export const Nobo: React.FC<WalkthroughProps> = ({ background = PAGE }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  return (
    <Stage t={t} width={width} height={height} scale={2} background={background} camera={CAMERA} screenBackground={BG}>
      <Flow t={t} />
      <SheetStatusBar t={t} />
      {t >= T.dialogUp[0] && t < T.dialogDown[1] && <PermissionDialog t={t} />}
      <TouchIndicator t={t} taps={TAPS} swipes={SWIPES} />
    </Stage>
  );
};
