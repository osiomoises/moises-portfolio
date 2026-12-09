import React from "react";
import { Img, staticFile } from "remotion";
import { Band, Cover, ScreenDef, Sprite, VIEW_W } from "../../engine/Screen";
import { Swipe, Tap } from "../../engine/Touch";
import { ease, lerp, pressAmount, seg } from "../../engine/time";
import { Text } from "../../engine/Bits";
import { POPPINS } from "./theme";

// Opening: card management on the Cards tab, before the currency conversion.
// Screens are 3x Figma exports of section 452:125166 ("cards") in file
// "Mockups Jul 2026" (XXBfjOsG7bTiAnQDAlofvJ). Coordinates in points.

export const CARD_SCREENS = {
  virtual: { src: "tui/c01-virtual.png", w: 375, h: 812 }, // 450:123927, virtual card in front
  physical: { src: "tui/c02-physical.png", w: 375, h: 812 }, // 450:123905, physical card in front
  details: { src: "tui/c03-details.png", w: 375, h: 426 }, // 450:123910, "Card details" sheet
} satisfies Record<string, ScreenDef>;
const C = CARD_SCREENS;

// The two card artworks (raster fills of the card components).
const ART = { virtual: "tui/card-virtual.png", physical: "tui/card-physical.png" };

/** Length of the opening; the conversion flow starts on the Overview tab here. */
export const OPEN = 11.2;

export const OT = {
  enter: [0.15, 1.05],
  toPhysical: [1.95, 2.75], // card swap after the swipe starts
  toVirtual: [4.75, 5.55],
  detailsPress: 6.45,
  sheetUp: [6.7, 7.2],
  gotItPress: 9.45,
  sheetDown: [9.7, 10.1],
  overviewPress: 10.65,
  tabSwitch: [10.85, 11.2],
} as const;

export const OPEN_TAPS: Tap[] = [
  { at: OT.detailsPress, x: 228, y: 569 },
  { at: OT.gotItPress, x: 187.5, y: 720 },
  { at: OT.overviewPress, x: 44, y: 735 },
];
export const OPEN_SWIPES: Swipe[] = [
  { from: OT.toPhysical[0] - 0.1, to: OT.toPhysical[1], x: 262, x1: 96, y0: 290, y1: 296 },
  { from: OT.toVirtual[0] - 0.1, to: OT.toVirtual[1], x: 110, x1: 276, y0: 296, y1: 290 },
];

// Card stack geometry, measured on the exports: the front card and the
// smaller card peeking out behind it, lower left.
const FRONT = { x: 103.33, y: 124.67, w: 184, h: 296 };
const BACK = { x: 87.33, y: 141.33, w: 164, h: 264 };
const BACK_S = BACK.w / FRONT.w;
const RADIUS = 11;

type Kind = "virtual" | "physical";

/** One card at full front size; the caller scales and places it. */
const CardFace: React.FC<{ kind: Kind; q: number; style?: React.CSSProperties }> = ({ kind, q, style }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: 0,
      width: FRONT.w,
      height: FRONT.h,
      borderRadius: RADIUS,
      overflow: "hidden",
      transformOrigin: "0 0",
      ...style,
    }}
  >
    <Img src={staticFile(ART[kind])} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
    {kind === "physical" && (
      // "needs activation" clock badge, cut from the physical card screen
      <Sprite def={C.physical} x={170} y={246} w={50} h={50} at={[170 - FRONT.x, 246 - 124.33]} />
    )}
    {/* in the back slot the design shows a plain card, no artwork or stroke */}
    {q < 1 && (
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(#60CCF5, #A8E0FA)", opacity: 1 - q }} />
    )}
    <div style={{ position: "absolute", inset: 0, borderRadius: RADIUS, border: "3px solid rgba(0,0,0,0.1)", opacity: q }} />
  </div>
);

/**
 * A card between the front (q = 1) and back (q = 0) slots of the stack.
 * `swing` pushes it sideways mid-move, so it travels around the other card.
 */
const StackCard: React.FC<{ kind: Kind; q: number; swing: number; z: number; dim: number; extra?: React.CSSProperties }> = ({
  kind,
  q,
  swing,
  z,
  dim,
  extra,
}) => {
  const s = lerp(BACK_S, 1, q);
  const x = lerp(BACK.x, FRONT.x, q) + swing;
  const y = lerp(BACK.y, FRONT.y, q);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, zIndex: z, ...extra }}>
      <CardFace
        kind={kind}
        q={ease.inOut(seg(q, 0.1, 0.9))}
        style={{
          transform: `translate(${x}px, ${y}px) scale(${s}) rotate(${swing * 0.04}deg)`,
          opacity: 1 - dim,
          // a soft lift only while the cards travel
          boxShadow: `0 6px 18px rgba(20,60,90,${0.12 * Math.min(1, Math.abs(swing) / 30)})`,
        }}
      />
    </div>
  );
};

/** Which card is in front: 0 = virtual, 1 = physical (fractional mid-swap). */
const swapState = (t: number) => {
  const a = ease.inOut(seg(t, OT.toPhysical[0], OT.toPhysical[1]));
  const b = ease.inOut(seg(t, OT.toVirtual[0], OT.toVirtual[1]));
  if (t < OT.toVirtual[0]) return { phys: a, dir: -1, p: a };
  return { phys: 1 - b, dir: 1, p: b };
};

const Stack: React.FC<{ t: number }> = ({ t }) => {
  const { phys, dir, p } = swapState(t);
  // the outgoing card slides out to the swipe side and tucks in behind
  const swingOut = dir * 78 * Math.sin(Math.PI * p);
  const swingIn = -dir * 18 * Math.sin(Math.PI * p);
  const physFront = phys >= 0.5;
  const physIsOutgoing = t < OT.toVirtual[0] ? false : true;
  const vSwing = physIsOutgoing ? swingIn : swingOut;
  const pSwing = physIsOutgoing ? swingOut : swingIn;

  // entrance: the front card rises in, the back card slides out from behind it
  const e1 = ease.ios(seg(t, OT.enter[0], OT.enter[1]));
  const e2 = ease.ios(seg(t, OT.enter[0] + 0.25, OT.enter[1] + 0.15));
  const enterFront: React.CSSProperties = { opacity: e1, transform: `translateY(${22 * (1 - e1)}px) scale(${lerp(0.97, 1, e1)})`, transformOrigin: "195px 270px" };
  const enterBack: React.CSSProperties = { opacity: e2, transform: `translateX(${16 * (1 - e2)}px)` };

  return (
    <>
      <StackCard kind="virtual" q={1 - phys} swing={vSwing} z={physFront ? 1 : 2} dim={0} extra={t < 2 ? enterFront : undefined} />
      <StackCard kind="physical" q={phys} swing={pSwing} z={physFront ? 2 : 1} dim={0} extra={t < 2 ? enterBack : undefined} />
    </>
  );
};

const DOT_ON = [48, 48, 48];
const DOT_OFF = [209, 209, 214];
const Dots: React.FC<{ active: number }> = ({ active }) => (
  <>
    {[0, 1].map((i) => {
      const k = Math.max(0, 1 - Math.abs(active - i));
      const c = DOT_OFF.map((v, j) => Math.round(lerp(v, DOT_ON[j], k)));
      return (
        <div
          key={i}
          style={{ position: "absolute", left: 175.67 + 16 * i, top: 445, width: 7.67, height: 7.67, borderRadius: 4, background: `rgb(${c.join(",")})` }}
        />
      );
    })}
  </>
);

const INFO_TOP = 458; // status, card name, actions or activation prompt
const TAB_TOP = 706;

/** Status, card name and actions of the card in front, cross-fading with the swap. */
const Info: React.FC<{ t: number }> = ({ t }) => {
  const { phys, dir } = swapState(t);
  const e = ease.ios(seg(t, OT.enter[0] + 0.35, OT.enter[1] + 0.35));
  // the outgoing state fades out before the incoming one fades in
  const vA = t < 2 ? e : seg(1 - phys, 0.58, 1);
  const pA = seg(phys, 0.58, 1);
  const shift = (a: number) => (1 - a) * 10 * -dir;
  const details = pressAmount(t, OT.detailsPress);
  return (
    <>
      <Cover x={0} y={INFO_TOP} w={VIEW_W} h={TAB_TOP - INFO_TOP} />
      {vA > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: vA, transform: `translate(${t < 2 ? 0 : shift(vA)}px, ${t < 2 ? 10 * (1 - e) : 0}px)` }}>
          <Band def={C.virtual} y0={INFO_TOP} y1={TAB_TOP} top={INFO_TOP} />
          {details > 0 && (
            <div style={{ position: "absolute", left: 200, top: 541, width: 56, height: 56, borderRadius: 28, background: `rgba(0,0,0,${0.08 * details})` }} />
          )}
        </div>
      )}
      {pA > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: pA, transform: `translateX(${shift(pA)}px)` }}>
          <Band def={C.physical} y0={INFO_TOP - 2} y1={TAB_TOP} top={INFO_TOP - 1} />
        </div>
      )}
    </>
  );
};

/** The Cards tab: title, card stack, dots and the details of the front card. */
const CardsScreen: React.FC<{ t: number }> = ({ t }) => {
  const { phys } = swapState(t);
  const e = ease.ios(seg(t, OT.enter[0] + 0.3, OT.enter[1] + 0.3));
  return (
    <div style={{ position: "absolute", inset: 0, background: "#fff" }}>
      <Band def={C.virtual} y0={0} y1={110} top={0} />
      <div style={{ position: "absolute", inset: 0, isolation: "isolate" }}>
        <Stack t={t} />
      </div>
      <div style={{ opacity: t < 2 ? e : 1 }}>
        <Dots active={phys} />
      </div>
      <Info t={t} />
      <Band def={C.virtual} y0={TAB_TOP} y1={812} top={TAB_TOP} />
    </div>
  );
};

const SHEET_TOP = 386;

const DetailsSheet: React.FC = () => (
  <>
    <div style={{ position: "absolute", left: 0, top: SHEET_TOP, width: VIEW_W, height: 24, background: "#fff", borderTopLeftRadius: 16, borderTopRightRadius: 16 }} />
    <Sprite def={C.details} x={150} y={2} w={75} h={12} at={[150, SHEET_TOP + 2]} />
    <Band def={C.details} y0={16} y1={426} top={SHEET_TOP + 16}>
      {/* card number made to match the virtual card (***2235); fictional, fails the Luhn check */}
      <Cover x={30} y={176} w={200} h={24} />
      <Text x={32} y={176.3} size={16} weight={400} lineHeight={24} letterSpacing={0.024} color="#222222" family={POPPINS}>
        5677 8513 2871 2235
      </Text>
    </Band>
  </>
);

/** The opening, 0..OPEN s, ending on the Overview tab's first frame. */
export const CardsOpening: React.FC<{ t: number; home: React.ReactNode }> = ({ t, home }) => {
  const up = ease.ios(seg(t, OT.sheetUp[0], OT.sheetUp[1]));
  const down = ease.ios(seg(t, OT.sheetDown[0], OT.sheetDown[1]));
  const shown = up * (1 - down);
  const gotIt = pressAmount(t, OT.gotItPress);
  const tab = ease.out(seg(t, OT.tabSwitch[0] + 0.1, OT.tabSwitch[1]));
  const overview = pressAmount(t, OT.overviewPress);
  return (
    <>
      <CardsScreen t={t} />
      {shown > 0 && <Cover x={0} y={0} w={VIEW_W} h={812} color={`rgba(0,0,0,${0.2 * shown})`} />}
      {shown > 0 && (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${(812 - SHEET_TOP) * (1 - shown)}px)` }}>
          <DetailsSheet />
          {gotIt > 0 && (
            <div style={{ position: "absolute", left: 16, top: 696, width: 343, height: 48, borderRadius: 24, background: `rgba(0,0,0,${0.12 * gotIt})` }} />
          )}
        </div>
      )}
      {overview > 0 && t < OT.tabSwitch[0] && (
        <div style={{ position: "absolute", left: 22, top: 714, width: 44, height: 44, borderRadius: 12, background: `rgba(0,0,0,${0.05 * overview})` }} />
      )}
      {/* tab switch: the tab bar changes at once, the Cards content fades out, then the overview fades in */}
      {t >= OT.tabSwitch[0] && (
        <>
          <Cover x={0} y={44} w={VIEW_W} h={TAB_TOP - 44} color={`rgba(255,255,255,${seg(t, OT.tabSwitch[0], OT.tabSwitch[0] + 0.12)})`} />
          <div style={{ position: "absolute", inset: 0, clipPath: `inset(${TAB_TOP}px 0 0 0)` }}>{home}</div>
          <div style={{ position: "absolute", inset: 0, opacity: tab, clipPath: `inset(0 0 ${812 - TAB_TOP}px 0)` }}>{home}</div>
        </>
      )}
    </>
  );
};
