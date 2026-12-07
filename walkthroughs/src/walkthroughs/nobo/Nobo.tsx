import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Band, Cover, ScreenDef, ScreenImg, ScreenView, Sprite, VIEW_H, VIEW_W } from "../../engine/Screen";
import { Text } from "../../engine/Bits";
import { Push, Stage } from "../../engine/Stage";
import { TouchIndicator } from "../../engine/Touch";
import { ease, lerp, pop, pressAmount, seg } from "../../engine/time";
import { WalkthroughProps } from "../../engine/variants";
import {
  amountKey,
  AVAILABLE,
  CAMERA,
  KEY_DIGITS,
  PIN_DIGITS,
  pinKey,
  SCREENS as S,
  SEND_GBP,
  SWIPES,
  T,
  TAPS,
  TOTAL_AFTER,
  TOTAL_BEFORE,
  USDC_AFTER,
  USDC_BEFORE,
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

type Rect = { x: number; y: number; w: number; h: number };
const pushP = (t: number, [a, b]: readonly number[]) => ease.ios(seg(t, a, b));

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

/* ------------------------------------------------------------------ */
/* 01  Fiat banking dashboard                                          */
/* ------------------------------------------------------------------ */
const Fiat: React.FC = () => <ScreenView def={S.fiat} background={BG} />;

/* ------------------------------------------------------------------ */
/* 02, 12  Crypto dashboard                                            */
/* ------------------------------------------------------------------ */
const CHART = { left: 10, right: 354.5, top: 236, bottom: 478, base: 414 };

/** The performance line draws itself left to right (the dashed baseline is there from the start). */
const ChartReveal: React.FC<{ p: number }> = ({ p }) => {
  if (p >= 1) return null;
  const x = lerp(CHART.left - 2, CHART.right + 2, p);
  const w = VIEW_W - x + 14;
  return (
    <div style={{ position: "absolute", left: x - 14, top: CHART.top, width: w, height: CHART.bottom - CHART.top, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(90deg, rgba(0,0,2,0) 0, ${BG} 14px)` }} />
      {/* the baseline, same dash phase as the export (5 on, 5 off, first dash ends at x 2.33) */}
      <svg style={{ position: "absolute", left: -(x - 14), top: CHART.base - CHART.top - 1, overflow: "visible" }} width={VIEW_W} height={2}>
        <line x1={0} y1={1} x2={VIEW_W} y2={1} stroke={MUTED} strokeWidth={1} strokeDasharray="5 5" strokeDashoffset={8 / 3} />
      </svg>
    </div>
  );
};

// History (image coordinates of the 1592 pt dashboard)
const ROW_TOP = 1039; // Tuesday's first transaction
const ROW_H = 92;
const SELL_ROW = 1163; // Monday's "Sell" row, for its minus icon
const LIST_END = 1486; // bottom navigation starts

/** The new outgoing transaction: Tuesday's USDC row, as a send. */
const SendRow: React.FC = () => (
  <>
    {/* the whole row, page margins and the list's side borders included */}
    <Sprite def={S.cryptoAfter} x={0} y={ROW_TOP} w={VIEW_W} h={ROW_H} at={[0, 0]} />
    {/* the minus avatar of an outgoing transaction (as on "Sell") */}
    <Sprite def={S.cryptoAfter} x={28} y={SELL_ROW + 18} w={48} h={56} at={[28, 18]} />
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

const CryptoDash: React.FC<{
  def: ScreenDef;
  scroll?: number;
  chart?: number;
  total?: number;
  usdc?: number;
  insert?: number;
  glow?: number;
  sendPress?: number;
  bump?: number;
}> = ({ def, scroll = 0, chart = 1, total, usdc, insert = 0, glow = 0, sendPress = 0, bump = 0 }) => (
  <ScreenView
    def={def}
    scroll={scroll}
    background={BG}
    content={
      <>
        {chart < 1 && <ChartReveal p={chart} />}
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
        {/* Send: the round action dims while pressed (no shape around it) */}
        {sendPress > 0 && <Cover x={115.5} y={620} w={48} h={48} radius={24} color={`rgba(0,0,0,${0.25 * sendPress})`} />}
        {insert > 0 && (
          <>
            {/* everything below Tuesday's header moves down by one row */}
            <Cover x={0} y={ROW_TOP} w={VIEW_W} h={LIST_END - ROW_TOP + ROW_H} color={BG} />
            <Sprite def={def} x={0} y={ROW_TOP} w={VIEW_W} h={LIST_END - ROW_TOP} at={[0, ROW_TOP + ROW_H * insert]} />
            <div style={{ position: "absolute", left: 0, top: ROW_TOP, width: VIEW_W, height: ROW_H * insert, overflow: "hidden" }}>
              <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: ROW_H, opacity: seg(insert, 0.25, 1) }}>
                <SendRow />
                <Tint rect={{ x: 16, y: 0, w: 343, h: ROW_H }} amount={glow} radius={0} strength={0.06} />
              </div>
            </div>
          </>
        )}
      </>
    }
  />
);

/* ------------------------------------------------------------------ */
/* 03-08  The send flow, in an iOS modal sheet                         */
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

const Asset: React.FC<{ t: number }> = ({ t }) => {
  const release = T.usdcPress + 0.15;
  const enabled = enabledAt(t, T.usdcPress);
  return (
    <>
      <ScreenImg def={S.asset} />
      {/* balances made to match the wallet cards on the dashboard (see timeline.ts) */}
      {(
        [
          [228, AVAILABLE.USDT],
          [303, AVAILABLE.USDC],
          [378, AVAILABLE.DAI],
          [453, AVAILABLE.ADA],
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
      {t < release && <Sprite def={S.asset} x={318} y={209.5} w={26} h={26} at={[318, 284.5]} />}
      <RadioOn def={S.asset} x={318} y={284.5} t={t} at={release} />
      {/* Confirm stays disabled until an asset is chosen (its disabled state, from 391:11582) */}
      {enabled < 1 && <Sprite def={S.contacts} x={15} y={714} w={345} h={50} style={{ opacity: 1 - enabled }} />}
      <PressingButton rect={CONFIRM} label="Confirm" amount={pressAmount(t, T.assetConfirmPress)} />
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

/** Pounds typed so far and how recently the figure changed. */
const typedAt = (t: number) => {
  let n = 0;
  T.keys.forEach((k, i) => {
    if (t >= k) n = i + 1;
  });
  const since = n > 0 ? t - T.keys[n - 1] : 1;
  const digits = KEY_DIGITS.slice(0, n).join("");
  return { gbpValue: digits === "" ? 0 : Number(digits), popScale: 1 + 0.05 * (1 - ease.out(Math.min(1, since / 0.18))) };
};

const AmountBody: React.FC<{ t: number }> = ({ t }) => {
  const { gbpValue, popScale } = typedAt(t);
  const enabled = enabledAt(t, T.keys[0] - 0.1);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: VIEW_H, background: BG }}>
      <Band def={S.amount} y0={0} y1={KEYPAD_TOP} top={0}>
        {/* what is available to send: the USDC wallet (design: £10,000.00) */}
        <Cover x={100} y={232} w={175} h={18} color={dbgCover(BG)} />
        <P x={0} y={233} w={VIEW_W} align="center" size={12} weight={500} lineHeight={16} letterSpacing={0.06} color={MUTED}>
          {gbp(AVAILABLE.USDC)} available
        </P>
        <Cover x={16} y={291} w={343} h={58} color={dbgCover(BG)} />
        <P
          x={0}
          y={289}
          w={VIEW_W}
          align="center"
          size={46}
          weight={600}
          lineHeight={61}
          color={INK}
          style={{ transform: `scale(${popScale})`, transformOrigin: "50% 55%" }}
        >
          {gbp(gbpValue)}
        </P>
        {/* the USDC equivalent at the review's rate (design: ~126.45 for £100.00) */}
        <Cover x={90} y={350} w={195} h={16} color={dbgCover(BG)} />
        <P x={0} y={350} w={VIEW_W} align="center" size={12} weight={500} lineHeight={16} letterSpacing={0.06} color={MUTED}>
          ~{dp2(usdcFor(gbpValue))} USDC
        </P>
        <DisabledButton rect={NEXT} label="Next" surface={BG} opacity={1 - enabled} />
        <PressingButton rect={NEXT} label="Next" amount={pressAmount(t, T.nextPress)} />
      </Band>
    </div>
  );
};

const AmountKeypad: React.FC<{ t: number; top?: number }> = ({ t, top = KEYPAD_TOP }) => (
  <Band def={S.amount} y0={KEYPAD_TOP} y1={VIEW_H} top={top}>
    {KEY_DIGITS.map((k, i) => (
      <KeyLight key={i} rect={amountKey(k)} amount={pressAmount(t, T.keys[i], 0.1)} />
    ))}
  </Band>
);

const SheetBody: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.push34[0]) return <Asset t={t} />;
  if (t < T.push34[1]) return <Push p={pushP(t, T.push34)} from={<Asset t={t} />} to={<Method t={t} />} />;
  if (t < T.push56[0]) return <Method t={t} />;
  if (t < T.push56[1]) return <Push p={pushP(t, T.push56)} from={<Method t={t} />} to={<Contacts t={t} />} />;
  if (t < T.push78[0]) return <Contacts t={t} />;
  if (t < T.push78[1]) {
    const p = pushP(t, T.push78);
    return (
      <>
        <Push p={p} from={<Contacts t={t} />} to={<AmountBody t={t} />} />
        <AmountKeypad t={t} top={KEYPAD_TOP + (VIEW_H - KEYPAD_TOP) * (1 - p)} />
      </>
    );
  }
  return (
    <>
      <AmountBody t={t} />
      <AmountKeypad t={t} />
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
/* 09-10  Review, Security PIN                                         */
/* ------------------------------------------------------------------ */
const Review: React.FC<{ t: number }> = ({ t }) => (
  <ScreenView
    def={S.review}
    background={BG}
    content={<PressingButton rect={{ x: 16, y: 714, w: 343, h: 48 }} label="Confirm" amount={pressAmount(t, T.reviewConfirmPress)} />}
  />
);

const PIN_TOP = 211;
const FIELD_Y = 158; // in the drawer
const PIN_NEXT: Rect = { x: 16, y: 246, w: 343, h: 48 };

const PinDrawer: React.FC<{ t: number; y: number }> = ({ t, y }) => {
  const enabled = seg(t, T.pinKeys[3] + 0.12, T.pinKeys[3] + 0.36);
  return (
    <Overlay def={S.pin} y={y} radius={8} color={BG}>
      {PIN_DIGITS.map((k, i) => {
        // each field is empty until its key is pressed, then shows the mask
        const fx = 63.5 + 64 * i;
        const star = { x: fx + 19, y: FIELD_Y + 19, w: 18, h: 18 };
        const at = T.pinKeys[i] + 0.04;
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
      <PressingButton rect={PIN_NEXT} label="Next" amount={pressAmount(t, T.pinNextPress)} />
      {PIN_DIGITS.map((k, i) => {
        const r = pinKey(k);
        return <KeyLight key={i} rect={{ ...r, y: r.y - PIN_TOP }} amount={pressAmount(t, T.pinKeys[i], 0.1)} />;
      })}
    </Overlay>
  );
};

const ReviewWithPin: React.FC<{ t: number }> = ({ t }) => {
  const shown = ease.ios(seg(t, T.pinUp[0], T.pinUp[1]));
  return (
    <>
      <Review t={t} />
      <Scrim a={shown} />
      {shown > 0 && <PinDrawer t={t} y={PIN_TOP + (VIEW_H - PIN_TOP) * (1 - shown)} />}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 11  Transaction successful                                          */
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

const SuccessSheet: React.FC<{ t: number; shown: number }> = ({ t, shown }) => {
  if (shown <= 0) return null;
  const ip = seg(t, T.iconPop[0], T.iconPop[1]);
  return (
    // the sheet's corners in the export already sit on this green
    <Band def={S.success} y0={SUCCESS_TOP} y1={VIEW_H} top={SUCCESS_TOP + (VIEW_H - SUCCESS_TOP) * (1 - shown)}>
      {ip < 1 && (
        <>
          <Cover x={164} y={516} w={47} h={47} color={SURFACE} />
          {t >= T.iconPop[0] && (
            <Sprite def={S.success} x={164} y={516} w={47} h={47} style={{ transform: `scale(${0.4 + 0.6 * pop(ip, 0.14)})`, opacity: seg(ip, 0, 0.3) }} />
          )}
        </>
      )}
      <PressingButton rect={{ x: 16, y: 658, w: 343, h: 48 }} label="OK" amount={pressAmount(t, T.successOkPress)} />
    </Band>
  );
};

/* ------------------------------------------------------------------ */
/* The flow                                                            */
/* ------------------------------------------------------------------ */
const SCROLL_HISTORY = 640; // wallets and today's history in view

const endScroll = (t: number) => {
  if (t < T.scrollUp[0]) return SCROLL_HISTORY * ease.scroll(seg(t, T.scrollDown[0], T.scrollDown[1]));
  return SCROLL_HISTORY * (1 - ease.inOut(seg(t, T.scrollUp[0], T.scrollUp[1])));
};

const CryptoAtEnd: React.FC<{ t: number }> = ({ t }) => {
  const c = ease.inOut(seg(t, T.balanceCount[0], T.balanceCount[1]));
  const settle = seg(t, T.balanceCount[1], T.balanceCount[1] + 0.35);
  const cu = ease.inOut(seg(t, T.usdcCount[0], T.usdcCount[1]));
  const ins = ease.ios(seg(t, T.insertRow[0], T.insertRow[1]));
  const glow = t < T.insertRow[1] ? seg(t, T.insertRow[0], T.insertRow[1]) : 1 - seg(t, T.insertRow[1] + 0.3, T.insertRow[1] + 1.4);
  return (
    <CryptoDash
      def={S.cryptoAfter}
      scroll={endScroll(t)}
      total={lerp(TOTAL_BEFORE, TOTAL_AFTER, c)}
      usdc={lerp(USDC_BEFORE, USDC_AFTER, cu)}
      bump={Math.sin(Math.PI * settle)}
      insert={ins}
      glow={glow}
    />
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

  // 03-08: the modal sheet over the dashboard
  if (t < T.push89[0]) {
    const p = ease.ios(seg(t, T.sheetUp[0], T.sheetUp[1]));
    return (
      <>
        <BehindSheet p={p}>{dash}</BehindSheet>
        <Sheet top={SHEET_TOP + (VIEW_H - SHEET_TOP) * (1 - p)}>
          <SheetBody t={t} />
        </Sheet>
      </>
    );
  }

  // 08 -> 09: the sheet grows to the full-screen review; the keyboard drops away
  if (t < T.push89[1]) {
    const q = pushP(t, T.push89);
    return (
      <>
        <BehindSheet p={1}>{dash}</BehindSheet>
        <Sheet top={SHEET_TOP * (1 - q)} radius={10 * (1 - q)}>
          <Push p={q} from={<AmountBody t={t} />} to={<Review t={t} />} />
          <AmountKeypad t={t} top={KEYPAD_TOP + (VIEW_H - KEYPAD_TOP) * q} />
        </Sheet>
      </>
    );
  }

  // 09-10: review, PIN drawer
  if (t < T.greenIn[0]) return <ReviewWithPin t={t} />;

  // 11: the success screen turns green, its sheet rises
  if (t < T.greenOut[0]) {
    const g = ease.out(seg(t, T.greenIn[0], T.greenIn[1]));
    const up = ease.ios(seg(t, T.successUp[0], T.successUp[1]));
    const down = ease.ios(seg(t, T.successDown[0], T.successDown[1]));
    return (
      <>
        {g < 1 && <ReviewWithPin t={t} />}
        <Green opacity={g} />
        <SuccessSheet t={t} shown={up * (1 - down)} />
      </>
    );
  }

  // 12: back on the dashboard
  const out = ease.inOut(seg(t, T.greenOut[0], T.greenOut[1]));
  return (
    <>
      <CryptoAtEnd t={t} />
      <Green opacity={1 - out} />
    </>
  );
};

/** How far the sheet's black status bar has replaced the screen's own, 0..1. */
const sheetness = (t: number) => {
  if (t < T.sheetUp[0] || t >= T.push89[1]) return 0;
  if (t < T.push89[0]) return ease.ios(seg(t, T.sheetUp[0], T.sheetUp[1]));
  return 1 - ease.ios(seg(t, T.push89[0], T.push89[1]));
};

const SheetStatusBar: React.FC<{ t: number }> = ({ t }) => {
  const d = sheetness(t);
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
