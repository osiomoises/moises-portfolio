import React from "react";
import { Cover, Sprite, VIEW_H, VIEW_W } from "../../engine/Screen";
import { PressedButton, WipeReveal } from "../../engine/Controls";
import { Emoji, Text } from "../../engine/Bits";
import { SCREENS as S } from "./timeline";
import { euro, INK, UBUNTU } from "./theme";

// Wealth dashboard (Figma 382:14638). The list of portfolios is rebuilt from
// slices of the export so the new Holidays card can slide in at the top.

const D = S.dashboard;
const HEADER = 44; // status bar
const FOOTER = 106; // tab bar + home indicator
const LIST_TOP = 730; // first card
const CARD_H = 97;
const CARD_STEP = 113; // card + gap
const TAB_TOP = 1082;

// Emojis the export drops (goal avatars), one per existing card.
const CARD_EMOJI = ["🏠", "🌴", "🚗"];

const RING = "#42672d";
const TEAL = "#aadbd6";

/** Progress ring around a goal avatar, as in the design: track plus arc from 3 o'clock, clockwise. */
const GoalRing: React.FC<{ x: number; y: number; p: number }> = ({ x, y, p }) => {
  const r = 25.5;
  const w = 9;
  const circ = 2 * Math.PI * r;
  return (
    <svg style={{ position: "absolute", left: x, top: y }} width={60} height={60}>
      <circle cx={30} cy={30} r={r} fill="none" stroke="#f2f2f7" strokeWidth={w} />
      {p > 0 && (
        <circle cx={30} cy={30} r={r} fill="none" stroke={RING} strokeWidth={w} strokeDasharray={`${circ * p} ${circ}`} />
      )}
    </svg>
  );
};

/** The new Holidays card, built on the first card of the export. */
const HolidaysCard: React.FC<{ ring: number }> = ({ ring }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: CARD_H }}>
    <Sprite def={D} x={16} y={LIST_TOP} w={343} h={CARD_H} at={[16, 0]} />
    {/* avatar */}
    <Cover x={30} y={16} w={64} h={64} />
    <GoalRing x={32} y={18.5} p={ring} />
    <div style={{ position: "absolute", left: 42, top: 28.5, width: 40, height: 40, borderRadius: 20, background: TEAL }} />
    <Emoji ch="✈️" x={42} y={28.5} size={40} font={24} />
    {/* name, value and change, the same figures as the portfolio screen */}
    <Cover x={108} y={15} w={200} h={42} />
    <Cover x={132} y={59} w={130} h={22} />
    <Text x={108} y={16} size={14} weight={500} lineHeight={16} letterSpacing={0.014} color="#7f7f7f" family={UBUNTU}>
      Holidays
    </Text>
    <Text x={108} y={32} size={22} weight={700} lineHeight={25} letterSpacing={0.033} color={INK} family={UBUNTU}>
      €9,750.00
    </Text>
    <Text x={132} y={61} size={14} weight={500} lineHeight={16} letterSpacing={0.07} color={INK} family={UBUNTU}>
      €500.24 (+5.41%)
    </Text>
  </div>
);

export type DashboardState = {
  scroll: number;
  total: number;
  change: number; // all-time return in euros
  chart: number; // 0..1 chart draw-in
  insert: number; // 0..1 Holidays card slides in
  ring: number; // 0..1 of the card's progress ring (drawn up to 75 %)
  addPress: number; // Add Portfolio button press
};

export const Dashboard: React.FC<DashboardState> = ({ scroll, total, change, chart, insert, ring, addPress }) => {
  const shift = CARD_STEP * insert;
  const pct = total - change > 0 ? (100 * change) / (total - change) : 0;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: VIEW_W, height: VIEW_H, overflow: "hidden", background: "#fff" }}>
      {/* scrolling content */}
      <div style={{ position: "absolute", left: 0, top: HEADER, width: VIEW_W, height: VIEW_H - HEADER - FOOTER, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: -HEADER - scroll, width: VIEW_W, height: TAB_TOP + shift }}>
          <Sprite def={D} x={0} y={0} w={VIEW_W} h={LIST_TOP} />

          {/* total wealth and its all-time return */}
          <Cover x={16} y={106} w={340} h={42} />
          <Text x={16} y={108} size={33} weight={700} lineHeight={38} color={INK} family={UBUNTU}>
            {euro(total)}
          </Text>
          <Cover x={40} y={148} w={260} h={20} />
          <Text x={40} y={150} size={14} weight={500} lineHeight={16} color={INK} family={UBUNTU}>
            {euro(change)} (+{pct.toFixed(1)}%)
            <span style={{ color: "#9ba3ab", marginLeft: 8 }}>Max</span>
          </Text>
          <WipeReveal rect={{ x: 0, y: 190, w: 377, h: 280 }} p={chart} />

          <PressedButton def={D} rect={{ x: 16, y: 618, w: 163.5, h: 48 }} amount={addPress} radius={12} />

          {/* existing cards, pushed down as the new one arrives */}
          <Sprite def={D} x={0} y={LIST_TOP} w={VIEW_W} h={TAB_TOP - LIST_TOP} at={[0, LIST_TOP + shift]}>
            {CARD_EMOJI.map((ch, i) => (
              <Emoji key={ch} ch={ch} x={42} y={28.5 + i * CARD_STEP} size={40} font={24} />
            ))}
          </Sprite>

          {insert > 0 && (
            <div
              style={{
                position: "absolute",
                left: 0,
                top: LIST_TOP,
                width: VIEW_W,
                height: CARD_H,
                opacity: Math.min(1, insert * 1.6),
                transform: `scale(${0.94 + 0.06 * insert})`,
                transformOrigin: "50% 0",
              }}
            >
              <HolidaysCard ring={0.75 * ring} />
            </div>
          )}
        </div>
      </div>

      {/* pinned status bar and tab bar */}
      <Sprite def={D} x={0} y={0} w={VIEW_W} h={HEADER} />
      <Sprite def={D} x={0} y={TAB_TOP} w={VIEW_W} h={D.h - TAB_TOP} at={[0, VIEW_H - FOOTER]} />
    </div>
  );
};
