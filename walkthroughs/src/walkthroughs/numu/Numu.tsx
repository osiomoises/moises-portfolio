import React from "react";
import { Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { Band, Cover, ScreenView, Sprite, VIEW_W } from "../../engine/Screen";
import { KeyPress, PressedButton, RowTint, WipeReveal } from "../../engine/Controls";
import { ArcCover, Donut, Emoji, Text } from "../../engine/Bits";
import { Push, Stage } from "../../engine/Stage";
import { TouchIndicator } from "../../engine/Touch";
import { ease, eseg, lerp, pop, pressAmount, seg } from "../../engine/time";
import {
  CAMERA,
  INTRO,
  WEALTH,
  INITIAL_DIGITS,
  INITIAL_STEPS,
  KEYS,
  SCREENS as S,
  SCROLL,
  SWIPES,
  T,
  TAPS,
  TARGET_DIGITS,
  TARGET_STEPS,
} from "./timeline";
import { euro, GREEN, INK, UBUNTU } from "./theme";
import { Dashboard } from "./Dashboard";
import { WalkthroughProps } from "../../engine/variants";

// The approved v3 page colour. Alpha renders pass background="transparent".
const PAGE = "#faf9f7";


// A scroll that follows a flick: fast start, soft stop.
const scrollBetween = (t: number, [a, b]: readonly [number, number] | readonly number[], from: number, to: number) =>
  lerp(from, to, ease.scroll(seg(t, a, b)));

/** A long list glide: eases in under the finger, keeps an even, moderate pace, then settles softly. */
const glide = Easing.bezier(0.42, 0.1, 0.28, 1);

/* ------------------------------------------------------------------ */
/* 1  Investor profile result                                          */
/* ------------------------------------------------------------------ */
const Profile: React.FC<{ t: number }> = ({ t }) => (
  <ScreenView
    def={S.profile}
    scroll={scrollBetween(t, T.profileScroll, 0, SCROLL.profileEnd)}
    content={
      <>
        {/* gauge ring draws from its lower-left end, clockwise */}
        <ArcCover cx={186.9} cy={305.2} r={81} width={17} start={124} end={416} p={eseg(t, T.gauge[0], T.gauge[1], ease.inOut)} />
        <WipeReveal rect={{ x: 30, y: 498, w: 316, h: 180 }} p={eseg(t, T.profileChart[0], T.profileChart[1], ease.inOut)} />
      </>
    }
    footer={<PressedButton def={S.profile} rect={{ x: 16, y: 923, w: 343, h: 48 }} amount={pressAmount(t, T.startPress)} />}
  />
);

/* ------------------------------------------------------------------ */
/* 2  Choose a theme                                                   */
/* ------------------------------------------------------------------ */
const Theme: React.FC<{ t: number }> = ({ t }) => {
  const release = T.techPress + 0.15;
  const unselected = 1 - seg(t, release, release + 0.15);
  const radioPop = seg(t, release, release + 0.32);
  const tile = { x: 16, y: 332, w: 343, h: 92 };
  const scroll =
    t < T.themeScrollUp[0]
      ? lerp(0, SCROLL.themeEnd, glide(seg(t, T.themeScrollDown[0], T.themeScrollDown[1])))
      : lerp(SCROLL.themeEnd, 0, glide(seg(t, T.themeScrollUp[0], T.themeScrollUp[1])));
  return (
    <ScreenView
      def={S.theme}
      scroll={scroll}
      content={
        <>
          {unselected > 0 && (
            <>
              {/* the design shows Technology selected; before the tap it is drawn as the other tiles are */}
              {/* the selected border sits outside the tile; cover it, then draw the default 1pt border */}
              <div style={{ position: "absolute", left: tile.x - 3.5, top: tile.y - 3.5, width: tile.w + 7, height: tile.h + 7, border: "5px solid #fff", borderRadius: 15.5, boxSizing: "border-box", opacity: unselected }} />
              <div style={{ position: "absolute", left: tile.x, top: tile.y, width: tile.w, height: tile.h, border: "1px solid rgba(0,0,0,0.15)", borderRadius: 12, boxSizing: "border-box", opacity: unselected }} />
            </>
          )}
          {t < release && <Sprite def={S.theme} x={319} y={240} w={24} h={24} at={[319, 348]} />}
          {t >= release && radioPop < 1 && (
            <>
              <Cover x={319} y={348} w={24} h={24} radius={12} />
              <Sprite def={S.theme} x={319} y={348} w={24} h={24} style={{ transform: `scale(${0.55 + 0.45 * pop(radioPop, 0.18)})`, borderRadius: 12 }} />
            </>
          )}
          <RowTint rect={tile} amount={pressAmount(t, T.techPress)} />
        </>
      }
      footer={<PressedButton def={S.theme} rect={{ x: 16, y: 1265, w: 343, h: 48 }} amount={pressAmount(t, T.themeContinuePress)} />}
    />
  );
};

/* ------------------------------------------------------------------ */
/* 3  Review your portfolio strategy                                   */
/* ------------------------------------------------------------------ */
const proposalScroll = (t: number) =>
  t < T.scroll3b[0] ? scrollBetween(t, T.scroll3a, 0, SCROLL.proposalChart) : scrollBetween(t, T.scroll3b, SCROLL.proposalChart, SCROLL.proposalEnd);

const Proposal: React.FC<{ t: number }> = ({ t }) => (
  <ScreenView
    def={S.proposal}
    scroll={proposalScroll(t)}
    content={
      <>
        {/* Return corrected: 34.743,14 - 10.000,00 = 24.743,14 */}
        <Cover x={85} y={499} w={60} h={16} />
        <Text x={86} y={497.5} size={14} weight={500} lineHeight={16} letterSpacing={0.014} color={GREEN} family={UBUNTU}>
          24.743,14
        </Text>
        <WipeReveal rect={{ x: 66, y: 566, w: 292, h: 234 }} p={eseg(t, T.growthChart[0], T.growthChart[1], ease.inOut)} />
        <WipeReveal rect={{ x: 31, y: 1203, w: 315, h: 19 }} p={eseg(t, T.allocBar[0], T.allocBar[1], ease.out)} />
        <PressedButton def={S.proposal} rect={{ x: 16, y: 1600, w: 342, h: 48 }} amount={pressAmount(t, T.proposalContinuePress)} />
      </>
    }
  />
);

/* ------------------------------------------------------------------ */
/* 4  What are you saving for?                                         */
/* ------------------------------------------------------------------ */
const GOAL_EMOJI: [string, number, number][] = [
  ["🏠", 32, 312.1],
  ["🌴", 32, 400.1],
  ["🚗", 32, 488.1],
  ["💎", 32, 576.1],
  ["📚", 32, 664.1],
  ["🏛️", 32, 752.1],
  ["✈️", 36.5, 840.1],
  ["🚀", 36.5, 928.1],
];

const Goals: React.FC<{ t: number }> = ({ t }) => (
  <ScreenView
    def={S.goals}
    scroll={scrollBetween(t, T.scroll4, 0, SCROLL.goals)}
    content={
      <>
        {GOAL_EMOJI.map(([ch, x, y]) => (
          <Emoji key={ch} ch={ch} x={x} y={y} size={40} font={24} />
        ))}
        <RowTint rect={{ x: 20.5, y: 824, w: 335, h: 72 }} amount={pressAmount(t, T.holidaysPress, 0.18)} />
      </>
    }
  />
);

/* ------------------------------------------------------------------ */
/* 5-7  Sheet: customise, target amount, initial amount                */
/* ------------------------------------------------------------------ */
const ICONS: string[] = ["🏠", "🌴", "🚗", "💎", "📚", "🏛️", "✈️", "🚀", "❤️", "🎁", "🎉", "🌙", "🛟", "💍", "⭐", "⚽"];
const SHEET_TOP = 52; // where the sheet's white starts in the design
const BAND_TOP = 62; // below the sheet's rounded corners
const KEYPAD_TOP = 521;

const CustomiseBody: React.FC<{ t: number }> = ({ t }) => {
  const pulse = seg(t, T.iconPulse[0], T.iconPulse[1]);
  const s = 1 + 0.1 * Math.sin(Math.PI * ease.inOut(pulse));
  return (
    <>
    <Cover x={0} y={SHEET_TOP - 2} w={VIEW_W} h={BAND_TOP - SHEET_TOP + 2} />
    <Band def={S.customise} y0={BAND_TOP} y1={812} top={BAND_TOP}>
      {ICONS.map((ch, i) => (
        <Emoji key={ch} ch={ch} x={49.5 + (i % 4) * 76} y={268 + Math.floor(i / 4) * 76} size={48} font={28.8} />
      ))}
      {pulse > 0 && pulse < 1 && (
        <div style={{ position: "absolute", left: 197, top: 340, width: 57, height: 57, transform: `scale(${s})` }}>
          <Sprite def={S.customise} x={197} y={340} w={57} h={57} at={[0, 0]} style={{ borderRadius: 28 }} />
          <Emoji ch="✈️" x={4.5} y={4} size={48} font={28.8} />
          <Sprite def={S.customise} x={228} y={370} w={26} h={26} at={[31, 30]} style={{ borderRadius: 13 }} />
        </div>
      )}
      <PressedButton def={S.customise} rect={{ x: 16, y: 714, w: 343, h: 48 }} amount={pressAmount(t, T.savePress)} />
    </Band>
    </>
  );
};

const amountAt = (t: number, keys: readonly number[], steps: string[]) => {
  let i = 0;
  keys.forEach((k, n) => {
    if (t >= k) i = n + 1;
  });
  const since = i > 0 ? t - keys[i - 1] : 1;
  return { text: steps[i], empty: i === 0, popScale: 1 + 0.07 * (1 - ease.out(Math.min(1, since / 0.16))) };
};

const AmountBody: React.FC<{ t: number; which: "target" | "initial" }> = ({ t, which }) => {
  const def = which === "target" ? S.target : S.initial;
  const keys = which === "target" ? T.targetKeys : T.initialKeys;
  const a = amountAt(t, keys, which === "target" ? TARGET_STEPS : INITIAL_STEPS);
  const cont = which === "target" ? T.targetContinuePress : T.initialContinuePress;
  return (
    <>
    <Cover x={0} y={SHEET_TOP - 2} w={VIEW_W} h={BAND_TOP - SHEET_TOP + 2} />
    <Band def={def} y0={BAND_TOP} y1={KEYPAD_TOP} top={BAND_TOP} style={{ background: "#fff" }}>
      <Cover x={50} y={300} w={276} h={56} />
      <Text
        x={0}
        y={304.5}
        w={VIEW_W}
        align="center"
        size={40}
        weight={700}
        lineHeight={46}
        color={a.empty ? "rgba(29,29,29,0.32)" : INK}
        family={UBUNTU}
        style={{ transform: `scale(${a.popScale})`, transformOrigin: "50% 60%" }}
      >
        {a.text}
      </Text>
      <PressedButton def={def} rect={{ x: 16, y: 457, w: 343, h: 48 }} amount={pressAmount(t, cont)} />
    </Band>
    </>
  );
};

const Keypad: React.FC<{ t: number; top?: number }> = ({ t, top = KEYPAD_TOP }) => {
  const presses = [
    ...TARGET_DIGITS.map((k, i) => ({ k, at: T.targetKeys[i] })),
    ...INITIAL_DIGITS.map((k, i) => ({ k, at: T.initialKeys[i] })),
  ];
  return (
    <Band def={S.target} y0={KEYPAD_TOP} y1={812} top={top}>
      {presses.map(({ k, at }) => (
        <KeyPress key={`${k}-${at}`} rect={KEYS[k as keyof typeof KEYS]} amount={pressAmount(t, at, 0.1)} />
      ))}
    </Band>
  );
};

/** The sheet's white body, slid down by `offset` points. */
const Sheet: React.FC<{ offset: number; children: React.ReactNode }> = ({ offset, children }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: SHEET_TOP + offset,
      width: VIEW_W,
      height: 812 - SHEET_TOP,
      borderTopLeftRadius: 10,
      borderTopRightRadius: 10,
      overflow: "hidden",
      background: "#fff",
    }}
  >
    <div style={{ position: "absolute", left: 0, top: -SHEET_TOP, width: VIEW_W, height: 812 }}>{children}</div>
  </div>
);

const SheetBody: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.push56[0]) return <CustomiseBody t={t} />;
  if (t < T.push56[1]) {
    const p = ease.ios(seg(t, T.push56[0], T.push56[1]));
    return (
      <>
        <Push p={p} from={<CustomiseBody t={t} />} to={<AmountBody t={t} which="target" />} />
        <Keypad t={t} top={KEYPAD_TOP + (812 - KEYPAD_TOP) * (1 - p)} />
      </>
    );
  }
  if (t < T.push67[0]) return (<><AmountBody t={t} which="target" /><Keypad t={t} /></>);
  if (t < T.push67[1]) {
    const p = ease.ios(seg(t, T.push67[0], T.push67[1]));
    return (
      <>
        <Push p={p} from={<AmountBody t={t} which="target" />} to={<AmountBody t={t} which="initial" />} />
        <Keypad t={t} />
      </>
    );
  }
  return (<><AmountBody t={t} which="initial" /><Keypad t={t} /></>);
};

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
        {/* the system status bar is not part of the card */}
        <Cover x={0} y={0} w={VIEW_W} h={44} />
        <Cover x={0} y={0} w={VIEW_W} h={812} color={`rgba(0,0,0,${0.35 * p})`} />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 8  Holidays portfolio                                               */
/* ------------------------------------------------------------------ */
const TX_GROUPS: [number, number][] = [
  [900, 932],
  [932, 1000],
  [1000, 1034],
  [1034, 1104],
  [1104, 1172],
  [1172, 1238],
];
const TX_EMOJI_Y = [960, 1064, 1136];

const ALLOCATION = [
  { name: "Government Sukuk", pct: 40, color: "#aadbd6" },
  { name: "Corporate Sukuk", pct: 20, color: "#eac580" },
  { name: "Global Equities", pct: 40, color: "#83a6f5" },
];
const PORTFOLIO_VALUE = 9750;

const portfolioScroll = (t: number) =>
  t < T.scroll8b[0]
    ? scrollBetween(t, T.scroll8a, 0, SCROLL.portfolioTx)
    : t < T.scrollTop[0]
      ? scrollBetween(t, T.scroll8b, SCROLL.portfolioTx, SCROLL.portfolioEnd)
      : scrollBetween(t, T.scrollTop, SCROLL.portfolioEnd, 0);

const Portfolio: React.FC<{ t: number }> = ({ t }) => {
  const value = PORTFOLIO_VALUE * ease.out(seg(t, T.valueCount[0], T.valueCount[1]));
  const fill = ease.out(seg(t, T.progressFill[0], T.progressFill[1]));
  const donut = ease.inOut(seg(t, T.donut[0], T.donut[1]));
  return (
    <ScreenView
      def={S.portfolio}
      scroll={portfolioScroll(t)}
      content={
        <>
          <Emoji ch="✈️" x={16} y={108} size={60} font={36} />

          {/* portfolio value counts up */}
          <Cover x={16} y={200} w={170} h={32} />
          <Text x={16} y={200} size={24} weight={700} lineHeight={32} color={INK} family={UBUNTU}>
            {euro(value)}
          </Text>

          {/* progress fills */}
          <Cover x={16} y={280} w={42} h={24} />
          <Text x={16} y={280} size={16} weight={500} lineHeight={24} letterSpacing={0.024} color="#011c01" family={UBUNTU}>
            {Math.round(75 * fill)}%
          </Text>
          <Cover x={15.5} y={311.5} w={344} h={13} radius={6.5} color="#f7f7f7" />
          <Cover x={16} y={312} w={Math.max(12, 164 * fill)} h={12} radius={6} color={GREEN} style={{ opacity: fill > 0 ? 1 : 0 }} />

          {/* goal echoes the amount set on screen 6 */}
          <Cover x={262} y={331} w={98} h={19} />
          <Text x={159} y={332} w={200} align="right" size={14} weight={500} lineHeight={16} letterSpacing={0.014} color="rgba(0,0,0,0.6)" family={UBUNTU}>
            Goal: €10,000
          </Text>

          <WipeReveal rect={{ x: 0, y: 392, w: 377, h: 250 }} p={eseg(t, T.returnChart[0], T.returnChart[1], ease.inOut)} />

          {/* transactions stagger in */}
          <Cover x={22} y={897} w={332} h={343} />
          {TX_GROUPS.map(([y0, y1], i) => {
            const p = ease.out(seg(t, T.txStagger + i * 0.07, T.txStagger + i * 0.07 + 0.4));
            return (
              <div key={y0} style={{ position: "absolute", left: 22, top: y0, width: 332, height: y1 - y0, opacity: p, transform: `translateY(${10 * (1 - p)}px)` }}>
                <Sprite def={S.portfolio} x={22} y={y0} w={332} h={y1 - y0} at={[0, 0]} />
                {TX_EMOJI_Y.filter((y) => y >= y0 && y < y1).map((y) => (
                  <Emoji key={y} ch="✈️" x={52 - 22} y={y - y0} size={20} font={12} />
                ))}
              </div>
            );
          })}

          {/* allocation now matches the proposal (40 / 20 / 40) */}
          <Cover x={22} y={1306} w={331} h={386} />
          <Donut cx={187.5} cy={1399} r={68} width={13} parts={ALLOCATION.map((a) => ({ value: a.pct, color: a.color }))} p={donut} />
          {ALLOCATION.map((a, i) => {
            const cy = 1522 + i * 68;
            const appear = ease.out(seg(t, T.donut[0] + 0.15 + i * 0.12, T.donut[0] + 0.55 + i * 0.12));
            return (
              <div key={a.name} style={{ opacity: appear, transform: `translateY(${6 * (1 - appear)}px)` }}>
                <div style={{ position: "absolute", left: 32, top: cy - 8, width: 16, height: 16, borderRadius: 8, background: a.color }} />
                <Text x={56} y={cy - 8} size={14} weight={700} lineHeight={16} letterSpacing={0.014} color={INK} family={UBUNTU}>
                  {a.name}
                </Text>
                <Text x={183} y={cy - 16} w={160} align="right" size={14} weight={700} lineHeight={16} letterSpacing={0.014} color={INK} family={UBUNTU}>
                  {a.pct}%
                </Text>
                <Text x={183} y={cy} w={160} align="right" size={14} weight={500} lineHeight={16} letterSpacing={0.014} color={INK} family={UBUNTU}>
                  {euro((PORTFOLIO_VALUE * a.pct) / 100)}
                </Text>
              </div>
            );
          })}
        </>
      }
    />
  );
};

/* ------------------------------------------------------------------ */
/* The flow                                                            */
/* ------------------------------------------------------------------ */
const pushP = (t: number, [a, b]: readonly number[]) => ease.ios(seg(t, a, b));

/** The dashboard at story time t: opening before 0, ending after the portfolio. */
const dashboardAt = (t: number) => {
  if (t < 0) {
    return (
      <Dashboard
        scroll={scrollBetween(t, T.dashScroll, 0, SCROLL.dashboard)}
        total={WEALTH.before}
        change={WEALTH.changeBefore}
        chart={eseg(t, T.dashChart[0], T.dashChart[1], ease.inOut)}
        insert={0}
        ring={0}
        addPress={pressAmount(t, T.addPress)}
      />
    );
  }
  const c = ease.inOut(seg(t, T.dashCount2[0], T.dashCount2[1]));
  const scroll =
    t < T.insertScroll[0]
      ? scrollBetween(t, T.dashScroll2, 0, SCROLL.dashboard)
      : lerp(SCROLL.dashboard, SCROLL.dashboardEnd, ease.inOut(seg(t, T.insertScroll[0], T.insertScroll[1])));
  return (
    <Dashboard
      scroll={scroll}
      total={WEALTH.before + WEALTH.holidays * c}
      change={WEALTH.changeBefore + WEALTH.holidaysChange * c}
      chart={1}
      insert={ease.ios(seg(t, T.insert[0], T.insert[1]))}
      ring={ease.inOut(seg(t, T.ring[0], T.ring[1]))}
      addPress={0}
    />
  );
};

const Flow: React.FC<{ t: number }> = ({ t }) => {
  // opening: wealth dashboard, then Add Portfolio
  if (t < T.push01[0]) return dashboardAt(t);
  if (t < T.push01[1]) return <Push p={pushP(t, T.push01)} from={dashboardAt(t)} to={<Profile t={t} />} />;

  // screens 1-4: navigation pushes
  if (t < T.push12[0]) return <Profile t={t} />;
  if (t < T.push12[1]) return <Push p={pushP(t, T.push12)} from={<Profile t={t} />} to={<Theme t={t} />} />;
  if (t < T.push23[0]) return <Theme t={t} />;
  if (t < T.push23[1]) return <Push p={pushP(t, T.push23)} from={<Theme t={t} />} to={<Proposal t={t} />} />;
  if (t < T.push34[0]) return <Proposal t={t} />;
  if (t < T.push34[1]) return <Push p={pushP(t, T.push34)} from={<Proposal t={t} />} to={<Goals t={t} />} />;
  if (t < T.sheetUp[0]) return <Goals t={t} />;

  // screens 5-7: a sheet over screen 4
  if (t < T.sheetDown[0]) {
    const p = ease.ios(seg(t, T.sheetUp[0], T.sheetUp[1]));
    return (
      <>
        <BehindSheet p={p}>
          <Goals t={t} />
        </BehindSheet>
        <Sheet offset={(812 - SHEET_TOP) * (1 - p)}>
          <SheetBody t={t} />
        </Sheet>
      </>
    );
  }

  // sheet dismisses onto screen 8
  if (t < T.sheetDown[1]) {
    const q = ease.ios(seg(t, T.sheetDown[0], T.sheetDown[1]));
    return (
      <>
        <BehindSheet p={1 - q}>
          <Portfolio t={t} />
        </BehindSheet>
        <Sheet offset={(812 - SHEET_TOP) * q}>
          <SheetBody t={t} />
        </Sheet>
      </>
    );
  }
  // ending: back to the dashboard, where Holidays joins the other portfolios
  if (t < T.pop80[0]) return <Portfolio t={t} />;
  if (t < T.pop80[1]) return <Push p={1 - pushP(t, T.pop80)} from={dashboardAt(t)} to={<Portfolio t={t} />} />;
  return dashboardAt(t);
};

/** How far the dark (sheet) status bar has replaced the light one, 0..1. */
const sheetness = (t: number) => {
  if (t < T.sheetUp[0] || t >= T.sheetDown[1]) return 0;
  if (t < T.sheetDown[0]) return ease.ios(seg(t, T.sheetUp[0], T.sheetUp[1]));
  return 1 - ease.ios(seg(t, T.sheetDown[0], T.sheetDown[1]));
};

const StatusBar: React.FC<{ t: number }> = ({ t }) => {
  const d = sheetness(t);
  return (
    <>
      {d < 1 && <Band def={S.profile} y0={0} y1={44} top={0} style={{ opacity: 1 - d, background: "#fff" }} />}
      {d > 0 && <Band def={S.customise} y0={0} y1={40} top={0} style={{ opacity: d }} />}
    </>
  );
};

export const Numu: React.FC<WalkthroughProps> = ({ background = PAGE }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps - INTRO; // story time
  return (
    <Stage t={t} width={width} height={height} scale={2} background={background} camera={CAMERA}>
      <Flow t={t} />
      <StatusBar t={t} />
      <TouchIndicator t={t} taps={TAPS} swipes={SWIPES} />
    </Stage>
  );
};
