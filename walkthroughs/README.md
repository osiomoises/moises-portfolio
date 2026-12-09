# Product walkthrough videos

Animated product walkthroughs for the case studies, built with
[Remotion](https://www.remotion.dev) and shown on the site by the editor's
**Video** block. Numu Wealth is the first one; the same steps apply to the
other case studies.

This folder is production tooling only. It is not deployed (see
`/.vercelignore`), and its renders in `out/` are not committed (see
`/.gitignore`). The website's own copies of each video live in
`/assets/videos/`.

```
walkthroughs/
├── src/
│   ├── Root.tsx               one <WalkthroughVariants> per walkthrough
│   ├── engine/                shared building blocks (stage, camera, screens,
│   │   │                      taps, timing) used by every walkthrough
│   │   └── variants.tsx       transparent-background variants (see below)
│   └── walkthroughs/
│       ├── numu/              the Numu composition, timeline and theme
│       ├── tui/               TUI Travel Money (same structure)
│       ├── nobo/              Nobo Finance (same structure)
│       ├── salad/             Salad (same structure)
│       └── ondal/             Ondal (same structure)
├── public/numu, tui, nobo, salad, ondal/  3x Figma exports of the screens (read-only source)
├── scripts/
│   ├── render-web.mjs         renders all website files for one walkthrough
│   ├── hevc-alpha.swift       HEVC-with-alpha encoder used by render-web (macOS)
│   └── stills.mjs             still frames for review
└── out/                       renders and masters (local only, git-ignored)
```

## Setup

```bash
cd walkthroughs
npm install          # Remotion + its bundled ffmpeg and headless Chrome
npm run studio       # preview and scrub compositions in the browser
```

The HEVC encode needs macOS with the Xcode command line tools (`swiftc`);
everything else runs anywhere Remotion runs.

## How transparency works

A walkthrough component takes one prop, `background`: its page colour, or
`"transparent"`. `<WalkthroughVariants>` registers four compositions from it:

| Composition       | Background                 | Size / fps        | Used for                        |
| ----------------- | -------------------------- | ----------------- | ------------------------------- |
| `<id>`            | baked in (approved master) | master, e.g. 60   | the approved video, unchanged   |
| `<id>-alpha`      | transparent                | master            | alpha master                    |
| `<id>-web`        | transparent                | master, 30 fps    | website WebM / HEVC, poster     |
| `<id>-web-solid`  | the block's colour         | master, 30 fps    | website MP4 fallback            |

The screen, its shadow, the camera zooms, taps and transitions are identical in
all four; only the page behind the phone changes. Timing is in seconds
(`frame / fps`), so the 30 fps variants sample the same motion. The approved
`numu` composition is v4, live on the site (54.15 s); the previous v3 source and
its website files are kept in `out/previous/numu-v3/`.

## Rendering a walkthrough for the website

```bash
cd walkthroughs
node scripts/render-web.mjs numu --fallback '#DCCBE3'
# or: npm run render:numu:web
```

This writes four files to `/assets/videos/` (about 5 minutes for Numu):

| File                        | Format                        | Plays in                              | Numu   |
| --------------------------- | ----------------------------- | ------------------------------------- | ------ |
| `<slug>.webm`               | VP9 with alpha, two-pass      | Chrome, Firefox, Edge, Android        | 4.4 MB |
| `<slug>.hevc.mov`           | HEVC with alpha (QuickTime)   | Safari on macOS, every iOS browser    | 4.1 MB |
| `<slug>.mp4`                | H.264, no alpha               | anything else (fallback)              | 4.8 MB |
| `<slug>-poster.webp`        | first frame, with alpha       | shown before playback                 | 25 KB  |

Web size is 0.75 × the master (Numu: 1080 × 1350, 30 fps, 48 s).
Useful options: `--scale`, `--poster <seconds>`, `--vp9-crf` (default 30,
lower is sharper and larger), `--hevc-q` (0–1, default 0.5), `--mp4-crf`
(default 20), `--skip webm,mp4` to redo one format, `--poster-only`.

`--fallback` must be the Video block's background colour: the MP4 has no
alpha, so it is flattened on that colour, and the block switches its container
to the same colour whenever the fallback plays. If you change the block's
background later, re-render with `--skip webm,hevc` to update the MP4 (the
alpha files never need re-rendering for a colour change).

Notes:
- HEVC with alpha only exists in QuickTime (`.mov`). ffmpeg's
  `hevc_videotoolbox` alpha output does not decode on Apple devices, so
  `hevc-alpha.swift` encodes with AVFoundation instead.
- Safari plays VP9 but drops its alpha channel, so the site chooses the source
  in JavaScript rather than with `<source>` order (`videoCandidates` in
  `/main.js`).

## TUI Travel Money

Composition `tui` (`src/walkthroughs/tui/`), 1440 × 1800, 60 fps, 38.0 s.
Source: Figma file "Tui Travel Money - Version 02" (`MEJySnWbXfxOs2Wg5kDCEw`),
section "TUI flow" (`40002017:67186`), 11 screens exported at 3x into
`public/tui/` (the Figma file is never edited). Review cut:
`npm run render:tui` → `out/tui-v3.mp4`; local preview of the website files: `out/tui-preview.html`. Website files, once approved:
`node scripts/render-web.mjs tui --fallback '<block colour>'`.

Financial consistency: the video, not Figma, corrects the mockups so every
figure follows one conversion (constants in `src/walkthroughs/tui/timeline.ts`):

| Where                           | Design         | Video          |
| ------------------------------- | -------------- | -------------- |
| Convert: "FX Rate" label        | 1.2166         | 1.1425         |
| 150 GBP × 1.1425                | 171,36 EUR     | 171.38 EUR     |
| Review amount and "To"          | 171,36 EUR     | 171.38 EUR     |
| Transfer successful message     | 171,36 EUR     | 171.38 EUR     |
| EUR wallet balance after        | 4,836.32 (old) | 5,007.70 EUR   |
| EUR history                     | (none)         | + Transfer credit +171.38 EUR |
| Home total balance (GBP)        | 5,250.00       | 11,611.67 (sum of the four wallets) |
| GBP history: Transfer debit     | +100 GBP       | -100 GBP       |
| GBP history: Transfer credit    | -100 GBP       | +100 GBP       |
| Overview at the end: GBP / EUR  | 2,850.72 / 4,836.32 | 2,700.72 / 5,007.70 |
| Overview at the end: total      | 5,250.00       | 11,611.68 (171.38 EUR is 150.0044 GBP, so the rounded total gains 1p) |

Decimal commas were changed to points to match the rest of the app. The home
total converts EUR at the app's rate and assumes 1 GBP = 1.27 USD and
25.5 MXN (no USD or MXN rate exists in the design). The carousel shows four
page dots for its four cards (the design has five). The "MNX" label in the
home history is never on screen, so it needed no fix.

## Nobo Finance

Composition `nobo` (`src/walkthroughs/nobo/`), 1440 × 1800, 60 fps, 57.0 s:
sending crypto to a friend, then converting crypto (v3; v2, 56.2 s, is kept in `out/previous/nobo-v2/`; v1 was the send
alone, 42.1 s, kept with its website files in `out/previous/nobo-v1/`).
Source: Figma file "Mockups Jul 2026" (`XXBfjOsG7bTiAnQDAlofvJ`), section
"Sending cryto to a friend" (`392:10144`): its 12 send screens (`s01`–`s12`)
and the conversion subsection `422:47126` (`c01`–`c09`, plus the two coin
logos of "Confirm conversion" as SVG), exported at 3x into `public/nobo/`
(the Figma file is never edited). The conversion's PIN drawer `422:47130`
renders identically to the send's, so `s10` serves both; "Convert from"
`422:48652` is the send's asset list with another title. The two composite frames are
exported as parts so the overlay animates over its base: the permission
dialogue `392:10029` over `392:10065` (identical to `392:9949`), and the PIN
drawer `391:11598` over `391:11596` (identical to the review `391:11600`).
The 375 × 1592 dashboards scroll in the 375 × 812 viewport with the header
(116 pt) and bottom navigation (106 pt) pinned. Review cut:
`npm run render:nobo` → `out/nobo-v3.mp4`; website files:
`npm run render:nobo:web` (add `--out-dir <dir>` to render a version for
review without touching `assets/videos`); local preview:
`out/nobo-preview.html` (switches between v2 and v1).
On the site the Nobo block's panel and the MP4 fallback are both #4A4A4A
(the script flattens the MP4 on it; the 2026-12-08 #1C1C1E MP4 is kept in
`out/previous/nobo-mp4-1C1C1E/`).

Dark UI notes: the stage and `ScreenView` take an optional screen colour
(`screenBackground`, `background`; default `#fff`, so Numu and TUI render
byte-identical frames), and Nobo passes `#000002`. Figma exports the drawer
and the dialogue with their top corners anti-aliased against white, so those
corners are drawn in code in the overlay's colour. Button presses use the
design's own "pressing" variant (`#3d5a80`); disabled buttons its "disabled"
variant (white 15 %, grey label); PIN fields start empty (the drawer is only
designed filled) and fill as each key is pressed.

Financial consistency: the crypto dashboard (shown first) and the send
review are the source of truth; the other screens follow them, using only the
review's rate (£0.79 per USDC) and fee (constants in
`src/walkthroughs/nobo/timeline.ts`):

| Where                              | Design            | Video                                   |
| ---------------------------------- | ----------------- | --------------------------------------- |
| Select asset: USDT available       | £2,500.00         | £2,800.00 (its wallet card)             |
| Select asset: USDC available       | £10,250.24        | £2,450.00 (its wallet card)             |
| Select asset: DAI available        | £1,750.00         | £2,100.00 (its wallet card)             |
| Select asset: ADA available        | £2,500.00         | £8,400.00 (so the four add up to the £15,750.00 total) |
| Send crypto: available             | £10,000.00        | £2,450.00                               |
| Send crypto: £100.00 in USDC       | ~126.45 USDC      | ~126.58 USDC (£100 ÷ £0.79)             |
| Review: USDC 126.58, £99.28 + £0.72 fee = £100.00 | as designed | unchanged                  |
| Success: "You sent USDC 126.58"    | as designed       | unchanged                               |
| Dashboard after: total crypto      | £15,750.00        | £15,650.00                              |
| Dashboard after: USDC wallet       | £2,450.00         | £2,350.00                               |
| History                            | (none)            | + Send, USD Coin (USDC), -£100.00 (top of Tuesday) |

The conversion carries on from those balances. It converts £100.00 of USDC
(fee included, as the send) into Bitcoin at the list's price (£67,263.00); the
review's £0.72 fee stays, so £99.28 arrives as Bitcoin:

| Where                              | Design            | Video                                   |
| ---------------------------------- | ----------------- | --------------------------------------- |
| Convert from: available            | £2,500.00, £10,250.24, £1,750.00, £2,500.00 | £2,800.00, £2,350.00, £2,100.00, £8,400.00 (after the send) |
| Convert: USDC available            | £10,000.00        | £2,350.00                               |
| Convert: £100.00 in USDC           | ~126.45 USDC      | ~126.58 USDC (£0.79, as the send)       |
| Convert: Bitcoin                   | 0.001406 BTC      | 0.001476 BTC ((£100 − £0.72) ÷ £67,263) |
| Confirm conversion: Convert, Receive | 126.45 USDC, 0.001406 BTC | 126.58 USDC, 0.001476 BTC |
| Confirm conversion: Value, Fee     | £100.00, £0.72    | unchanged                               |
| Convert Successful message         | 126.45 USDC for 0.001406 BTC. | 126.58 USDC for 0.001476 BTC. |
| Bitcoin screen: value              | £100.00           | £99.28                                  |
| Dashboard after: total crypto      | £15,750.00        | £15,649.28 (the fee is the only loss)   |
| Dashboard after: Bitcoin wallet    | £100.00           | £99.28                                  |
| Dashboard after: USDC wallet       | £2,450.00         | £2,250.00 (one card along the row)      |
| History                            | (none)            | + Convert, Bitcoin (BTC), +£99.28 (above the send) |

The design after the conversion has no history row for it; the video's row
uses Tuesday's own row (the plus avatar of money coming in) with the Bitcoin
logo. The wallets row after the conversion starts with Bitcoin; one card along
it shows the same cards as before, so the row is put together from both
dashboards and the Bitcoin card slides in. While typing, the Bitcoin line
follows the typed amount less 0.72 % (the fee's share of £100.00).

While typing, the amount keeps two decimals (£0.00, £1.00, £10.00, £100.00)
and the USDC line follows at the same rate (~0.00, ~1.27, ~12.66, ~126.58).
Not changed, and open for review: the monthly return lines (£1,250.24 / +7.94 %,
the wallet cards' +£320.50 / +4.76 %, +£270.30 / +5.24 %) do not follow from
the balances, and a transfer is not a return, so they stay as designed; the
recipient's label reads "Add new recipient" throughout (391:11583 says "Add
new contact"), since the two frames are one continuous screen.

## Salad

Composition `salad` (`src/walkthroughs/salad/`), 1440 × 1800, 60 fps, 48.45 s.
Source: Figma file "Mockups Jul 2026" (`XXBfjOsG7bTiAnQDAlofvJ`), section
"salad" (`403:30945`), 11 screens exported at 3x into `public/salad/` (the
Figma file is never edited). Review cut: `npm run render:salad` →
`out/salad-v3.mp4`; website files: `npm run render:salad:web`; local preview:
`out/salad-preview.html`.

Flow: Home (carousel swipes) → Monzo → Home → Monese → My Card (tab bar) →
Insights (donut, categories, spending by account) → Groceries (sheet) →
Credit Building 330 → Credit usage (sheet) → the report refreshes, 330 → 604 →
Help to improve → Score history, then a 3 s hold.

Build notes:
- The home carousel overflows its frame; Figma exports the cards beyond x 375
  on its grey canvas. It is exported on its own (`carousel.png`, 403:30873)
  and every card is drawn on a clean rounded frame (`#f5f3f5`, r 12) in code,
  with only its inside (4 pt in from the edge) taken from the export.
- Long frames scroll in the 375 × 812 viewport with the status bar (44 pt)
  and tab bar (106 pt) pinned; the Groceries sheet pins its header (169 pt).
  Groceries and Credit usage open as iOS sheets (as designed: black status
  area, the screen behind as a grey card), like the Nobo send flow.
- Drawn in code so they can animate: the Insights donut and total, category
  and account bars (`engine/Charts.tsx` `ProgressBar`), the credit score
  gauge (`SemiGauge`: five bands, round caps, knob), the credit usage
  indicator and the score history line. Engine: `Donut` has an optional
  `startDeg` (default unchanged, so Numu renders as before).
- Camera: two held zoom-ins (the donut while it draws; the gauge while it
  settles on 330). The score change, the chart and the final hold are on the
  whole phone.
- Passage of time between 330 and 604, in-app only: back on the summary after
  Credit usage, the report date changes (Last updated 09 Dec 2025 → 25 Feb
  2026), then the score counts up slowly over 2.2 s with the knob, while the
  factors change one by one (Electoral roll, Credit usage, Public records,
  Payment history) and the label turns from "Needs work" to "Good" on 604.
  The score history then shows the same months (330 → 573 → 604).

Data consistency: the design's figures are kept; only figures that contradict
another screen, or the chart they label, are adjusted (constants and the same
table in `src/walkthroughs/salad/timeline.ts`):

| Where                                   | Design                                    | Video                                   |
| --------------------------------------- | ----------------------------------------- | --------------------------------------- |
| Home: Amazon                            | -£240,40                                  | -£240.40                                |
| Home: carousel indicator                | 5 dots, dots 1 and 2 filled               | 7 dots, one per card (six accounts and Connect account), in the design's style; the filled dot slides with the card in view |
| Insights: donut segments                | illustrative (Groceries about half)       | proportional: 280 / 240.50 / 179.01 / 160 / 160, plus £30.49 (orange) for the rest of £1,050 behind "See all spending" |
| Insights: category bars                 | 85 / 19 / 15 / 12 / 12 pt                 | each category's share of £1,050         |
| Insights: account bars                  | 174 / 100 / 100 / 18 / 13 / 13 pt         | each account's share of £947.16 (matches the 37/27/19/6/5/5 % labels) |
| Insights: Salad ***345                  | "11 transaction"                          | "11 transactions"                       |
| Groceries: Sainsbury's, Fri Nov 09      | +£37.00                                   | -£37.00 (the 7 purchases add up to £280, average £40) |
| Credit Building 330: Credit usage row   | 6 % used                                  | 32 % used (as on the Credit usage screen it opens) |
| Credit Building 604: Credit usage row   | 6 % used                                  | unchanged (the later report)            |
| Credit Building 604: Last updated       | 09 Dec 2025                               | 25 Feb 2026 (end of the score history range) |
| Score history: y axis                   | 999 / 960 / 880 / 720 / 560 / 0           | 710 / 627 / 603 / 565 / 560 / 0 (the same band limits on the 710 scale the screen reads) |
| Score history: line                     | about 785 → 882 → 925 on the 999 scale    | 330 (Nov, Dec) → 573 (Jan) → 604 (Feb)  |
| Score history: tooltip                  | 882, 01.01.2026                           | 573, 01.01.2026                         |
| Score history: Last updated             | 09 Dec 2025                               | 25 Feb 2026                             |

The "Connect account" card read "You can add up to [x] accounts." in the v1
export; Figma now reads "You can add up to 10 accounts.", so v2 uses a fresh
export of the strip and home frame (the only other change in them is the
indicator, which the video redraws).

Carousel (v2): one smooth glide at a moderate, even pace through all seven
cards (the finger drags, the carousel coasts on to "Connect account"), back to
Monzo, a beat, tap; in scene 03 one glide to Monese, a beat, tap. It stops only
on the cards that are opened. The indicator follows the card in view throughout.

My Card entrance (v3): on the tab switch the card fades and rises 16 pt into
place (0.45 s), then the card details, the controls and the rows below follow,
each fading and rising 10 pt (0.38 s, 0.06 s apart), 0.62 s in all; the status
bar, header and tab bar stay put. The screen is plain white, so the bands are
drawn with multiply over a white cover and show no box while they overlap.

On the site: the Salad case study (`data/case-studies/salad-app.json`), Video
block after Overview on #8EADA4 (the hero background); the MP4 fallback is
flattened on that colour (`npm run render:salad:web`).

Checked and consistent as designed: home £5,472.14 = the six account cards;
Monzo £2,530.60 and Monese £560.50 on the cards and the account screens;
Insights Groceries £280 / 7 transactions = the Groceries screen; usage 32 %;
score history ends on 604 / 710 Good.

Open questions (left as designed):
- Spending by account adds up to £947.16, not the £1,050 total (its
  percentages are of £947.16); the categories shown add up to £1,019.51.
- The home list leaves out Tuesday's Monzo (Netflix, Mayfair Pharmacy) and
  Monese (+£400.00, Lidl Grafton Street) transactions that the account screens show.
- Monese's first transaction is named "Transaction name".
- Weekdays do not match the dates (Tuesday Feb 13, Tuesday Nov 13 …), and the
  screens span Feb, Nov 2025, Dec 2025 and Feb 2026.
- Groceries says "Total spend this month" for the 01–15 Nov period.
- The gauge has five bands but only two labels are designed; the label changes
  to "Good" when the count lands on 604. The knob follows the designed
  positions (330 and 604) and moves linearly in between, so it enters the
  fourth band shortly before 604.
- The credit usage knob sits mid-bar, where the design puts it for 32 %.
- 573 for January is the video's choice (the design's 882 is on a 999 scale).
- The Figma connector into Monzo starts on the Salad card; the video taps the
  Monzo card. Help to improve has no connector; it is reached by its tab.

## Ondal

Composition `ondal` (`src/walkthroughs/ondal/`), 1440 × 1800, 60 fps, 43.9 s.
Source: Figma file "Mockups Jul 2026" (`XXBfjOsG7bTiAnQDAlofvJ`), section
"ondal" (`418:46563`), 15 screens exported at 3x into `public/ondal/`, plus the
success dialogue `421:46731` (exported whole and as its sheet `421:46922`)
(the Figma file is never edited). The passcode frame `418:44764` is also exported as
its drawer `418:44558`, which animates over the card list `418:44184`; the
loading spinner turns in place, cut from `418:44140` (the separate
`s13-spinner.png` export carries Figma's grey canvas, so it is not used).
Review cut: `npm run render:ondal` → `out/ondal-v2.mp4`; website files:
`npm run render:ondal:web`; local preview: `out/ondal-preview.html`.

Flow: Home → Money (My Money opens as an iOS sheet over Home) → GBP Balance
(the sheet grows into the wallet) → Loans tab → My Loan → Repay (Loan
repayment sheet, 100 %) → 50 % (the amount crossfades from 256 to 128 GBP
with the chip selection, 0.25 s, camera still) → Continue → Pick a payment method (the sheet grows
into the picker) → Debit card → Select a card → Add a debit card → Add card
details (card number, expiration, CVC fill in groups; Continue turns active)
→ back to Select a card (the new Monzo ****2456 slides in at the top, selected)
→ Continue → Security Passcode drawer (20 % dimming, four keys, the dots fill;
the fourth digit confirms, as designed: no button) → Loading → "Repayment
successful!" dialogue over My Loan (20 % dimming, the check pops in) → OK →
My Loan (Total to repay counts 256 → 128 GBP, the instalments follow) → Home tab → the
repayment arrives at the top of Activity, then a 3 s hold.

Build notes:
- Entrances: on every push and sheet the content rises in item by item while
  the screen slides (fade and 10 pt rise, 0.42 s, 0.05–0.07 s apart), drawn
  with multiply over the surface colour; My Loan's rows rise inside the summary
  card, whose border never moves. Home at the start is static (it is the poster).
- Card details: the placeholder rises and shrinks into the field's label, the
  value is revealed from the completed export (`418:46024`) in groups
  (5355 / 6098 / 2345 / 2456, 02 / 25, 0 / 1 / 5) with a purple caret.
- Taps: purple buttons and the Money circle darken in their own shape; rows
  and tiles get a light dark tint in their own radius; the text button "Add a
  debit card" fades. Passcode keys use the shared `KeyPress`.
- Camera: two held zoom-ins (card details while they fill, 1.16; Activity
  while the row arrives, 1.12, out before the final hold). The 50 %
  interaction and the balance updates are on the whole phone.
- The Activity insert uses the list's 72 pt row pitch and redraws the list's
  side borders over the moving rows, so they stay continuous.

Financial consistency: the designs agree on the core figures (200 GBP borrowed
+ 56 interest = 256 GBP to repay; 50 % = 128 GBP; 128 GBP left), so they are
kept. Added or changed by the video (constants in `src/walkthroughs/ondal/timeline.ts`):

| Where                         | Design                          | Video                                    |
| ----------------------------- | ------------------------------- | ---------------------------------------- |
| Home after (418:46127)        | identical to the first Home     | + Loan repayment, -128.00 GBP, 14:20 • Monzo ****2456, top of Tuesday, Feb 13 (GBP badge) |
| My Loan after: Instalment 01  | 49.6 GBP                        | 0 GBP (covered by the repayment)         |
| My Loan after: Instalment 02  | 206.4 GBP                       | 128 GBP (49.6 + 206.4 − 128), only its figure is in view |
| Passcode dots before each key | (only the filled state exists)  | empty light grey, fill green per key     |
| My Loan behind the success dialogue (421:46731) | 128 GBP | still 256 GBP; it counts to 128 GBP after OK, so the update is seen |

The GBP Balance (1,250.52) does not change: the repayment is paid with the new
debit card. `UPDATE_INSTALMENTS` in `timeline.ts` turns the instalment change off.

Open questions (left as designed):
- Home already lists a "Loan repayment -30.00 EUR" from Eurotrip on Tuesday,
  Feb 13 that the loan figures do not reflect.
- The new card expires 02/25, before Instalment 01 is due (08 Jun 2025); the
  two instalment dates use different formats (08 Jun 2025, 12/06/2025).
- Interest "56" and APR "1299" have no unit; the repayment screen says "£256"
  where the rest of the flow says "GBP".
- The completed card number (5355 …) is shown as a Monzo card with the
  Monzo logo, as designed.

## Treezor

Composition `treezor` (`src/walkthroughs/treezor/`), the first desktop
walkthrough: 2880 × 1800 (16:10), 60 fps, 76 s. Source: Figma file "Mockups
Jul 2026" (`XXBfjOsG7bTiAnQDAlofvJ`), section "Treezor" (`433:123318`), five
subsections and 33 screens exported into `public/treezor/` (full screens at
2x, the 480 pt expense drawers at 3x; node ids are listed in `timeline.ts`).
The Figma file is never edited. Review cut: `npm run render:treezor` →
`out/treezor-v3.mp4`; website files at 1920 × 1200, 30 fps:
`npm run render:treezor:web` → `out/treezor-v3-web/` (plus
`out/treezor-alpha-master.webm`); local preview: `out/treezor-preview.html`.

Desktop engine (shared, new): `engine/Desktop.tsx` (the 1440 × 900 pt screen
centred on the canvas at 1.8x, rounded corners and a soft shadow, no browser
or laptop frame, with its own camera) and `engine/Cursor.tsx` (a macOS
pointer that glides between targets on a slight arc and presses on clicks
with a faint ring). The phone engine is untouched.

Flow: Accounts → Main Account → Expenses (Submitted) → All Reports → New
Expense drawer → Scan a Receipt → document window (receipt.jpeg) → Upload →
Reading data… → the extracted values appear in their fields one by one →
Report picker (Business Trip) → Category picker (Food & Restaurants) → the
form scrolls, a comment is added → Add to report → Report (Business Trip) →
Submit report → "Report submitted for approval" → OK → Expenses with the new
report → Procurement → Atlassian request → Approve → "Approve and issue card"
→ Card order (Card type Physical → Virtual, One-time use, scroll) → Approve →
"Linked to:" drawer, Office → Continue → "Virtual card issued" → OK → Cards
(the limit bars fill, Charlie Weitkamp's new card arrives at the top) → the
virtual card drawer → close → Laura Belmont's physical card drawer, 3 s hold.

Build notes:
- Pages: the old page fades out (0.18 s) and the new content rises in band by
  band (fade and 10 pt rise, 0.42 s, 0.06 s apart, multiply over white); the
  sidebar crossfades, so only its selection changes.
- Drawers slide in from the right edge (x 960..1440, hard edge, as designed)
  over a 30 % scrim. The expense form is a 1158 pt frame shown in the 900 pt
  drawer with its header and footer pinned; pickers push in and out
  horizontally inside the drawer.
- The document window and the approval modal scale up from 96.5 % as they
  fade in. The spinner turns in place.
- Camera: the whole interface throughout, with one gentle push-in (1.1) held
  over the expense drawer and over the card drawers.
- Microinteractions (v2, `micro.tsx`; none are in Figma, so they follow the
  interface's language): hover is read from the pointer's position (150 ms
  ramps in and out). Dark buttons lighten (white 9 %) and press to 98 %, then
  return; the green Approve darkens slightly. Sidebar items, chips, rows and
  cards tint by 3.5 % in their own shape (7 % pressed), rows inside rounded
  lists keep the list's corners, selected states are untouched. Fields (Figma
  geometry, 56 pt high, radius 12) take a light grey fill on hover with the
  outline unchanged, and a 1.5 pt outline in their own colour (#374957, no
  ring) only when clicked; the comment field shows a caret that blinks, follows
  the typed text and leaves when the comment is posted. Radios and the close
  button get a soft round halo. v3: states live only while their layer is
  interactive (nothing reacts behind a scrim, drawer, modal or menu), an
  element that appears under a still pointer is not hovered until it moves,
  and the pointer rests outside the drawer while it opens.
- Card type: the design system's "Input field dropdown" has an expanded
  variant (arrow up) but no option list, so the menu is drawn in its language
  (white, the field's width, radius 12, its outline, 48 pt options, a tick on
  the selection); it opens on click, Virtual is hovered and chosen, it closes. receipt.jpeg
  is already selected in the design, so the pointer only rests on it. "OK" on
  "Virtual card issued" goes to Cards (no connector is designed).

Corrections in the video only (approved 2026-12-09; constants in `timeline.ts`):

| Where | Design | Video |
| --- | --- | --- |
| Expense forms after extraction (d02, d05, d08, d09) | Merchant "[Merchant name]" | UberEats, as extracted |
| Report picker, forms, report page, success | REP-2048, REP-2023520, REP-2023 | REP-2023001 everywhere (as on the final dashboard) |
| Virtual card drawer (433:119123) | Virtual (Temporary), cardholder Laura Belmont | Virtual (One-time), Charlie Weitkamp |
| Purchases list, Atlassian | €1.700,50 | €1.700,00 (the request says €1.700) |

Left as designed (open questions):
- Number formats mix €10.520,50 and €10,520.50; €2,600.37 in the purchases.
- Accounts lists Travel Expenses / Supplies, "Linked to:" Marketing / Sales;
  the €80,570.90 total is not the sum of the accounts.
- Placeholders: "[Linked Wallet name]", "Status", "[Card name]", "[Status]".
- The card order is dated 2024; physical orders show Order / Cancel and
  virtual ones Approve / Reject.
- Every card in the list is ***4523, the drawer ***2536.
- Pending approvals stays €1,250.00 after the submission; the final Submitted
  filter lists an Approved row.
- Typos: "Sales Team)" (report picker), "283 MB" for a receipt image.
- The report page and the success screens have no sidebar.

## Masters

Kept locally in `out/` (git-ignored; GitHub rejects files over 100 MB):

- `numu-v1.mp4`, `numu-v2.mp4`, `numu-v3.mp4` – review cuts. `numu-v4.mp4`
  (`npm run render:numu`) is v4, approved and live: the
  investor profile scrolls to its end, the theme list glides through every
  theme and back to Technology (Continue pinned), and the camera keeps two
  held zooms (the amount entry, the total wealth at the end). Its website
  files are in `numu-v4-web/`, previewed in `numu-preview.html`. The v3
  source, alpha master and website files are in `previous/numu-v3/`.
- `numu-alpha-master.webm` – transparent master, 1440 × 1800, 60 fps,
  VP9 near-lossless (24 MB). `npm run render:numu:master`.
- `tui-v1.mp4` … `tui-v5.mp4` – TUI review cuts (`npm run render:tui` renders v5). `previous/v2/` keeps the v2 website files.
- v6: a card management opening (Cards.tsx, Figma XXBfjOsG7bTiAnQDAlofvJ section 452:125166): the virtual card enters, the stack swaps to the physical card (Needs Activation, Activate card) and back, the Details sheet opens and closes, then Overview starts the conversion flow, unchanged, 11.2 s in (49.2 s total). Video-only fixes: the sheet shows the virtual card behind it (the design has the physical one), the card number ends in 2235 like the virtual card (5677 8513 2871 2235, fictional, fails the Luhn check), and the pagination dots follow the front card (the physical design has both dots dark). Poster at 1.6 s. Review files in out/tui-v6-web/ and out/tui-v6.mp4; v5 kept in out/previous/v5/ (also its source).
- v5: the back button press dims only its circle (v4 showed a white square on the photo). `previous/v4/` keeps the v4 website files.
- v4: card side strokes restored (the export draws them just outside the 343 pt box), more time on amount entry and less on Review, and the flow ends back on the overview with both wallets updated. `previous/v3/` keeps the v3 website files.
- v3: carousel cards share the GBP card frame (the export puts the overflowing cards on Figma's dark canvas), the inserted history row spans the full width so the list borders stay unbroken, and the camera is cut to three held moves (cards; amount entry through Review; EUR balance and new row).
- `tui-alpha-master.webm` – TUI transparent master, 1440 × 1800, 60 fps.
- `nobo-v3.mp4` – Nobo review cut, send + convert (`npm run render:nobo`); `nobo-alpha-master.webm` – its transparent master; `nobo-v3-web/` – its website files, for review before they replace `assets/videos`. `previous/nobo-v2/` – v2 (website files, master, review cut); `nobo-v1.mp4` and `previous/nobo-v1/` – the send-only version.
- `salad-v1.mp4`, `salad-v2.mp4`, `salad-v3.mp4` – Salad review cuts (`npm run render:salad` renders v3). v3: My Card entrance animation; `previous/salad-v2/` keeps the v2 website files and alpha master. v2: "10 accounts", seven synced indicator dots, smoother carousel. `previous/salad-v1/` keeps the v1 website file (a WebM cut short when its render was stopped); `salad-alpha-master.webm` – its transparent master. Later versions keep earlier website files in `previous/salad-vN/`.
- `ondal-v1.mp4`, `ondal-v2.mp4` – Ondal review cuts (`npm run render:ondal` renders v2). v2 (43.9 s): on 50 % the repayment amount crossfades from 256 to 128 GBP with the chip (0.25 s, no intermediate figures) instead of counting down, and the "Repayment successful!" dialogue follows the loading spinner; everything else as v1. `previous/ondal-v1/` keeps the v1 website files and alpha master; `ondal-alpha-master.webm` – the current transparent master. Later versions keep earlier website files in `previous/ondal-vN/`.
- `treezor-v1.mp4`, `treezor-v2.mp4`, `treezor-v3.mp4` – Treezor review cuts (`npm run render:treezor` renders v3: microinteractions corrected, Card type menu, 77.3 s); `treezor-alpha-master.webm` – the v3 transparent master, 2880 × 1800, 60 fps; `treezor-v3-web/` – its website files (1920 × 1200, 30 fps), for review. `treezor-v1-web/`, `treezor-v2-web/` and `previous/treezor-v1/`, `previous/treezor-v2/` keep earlier versions.
- ProRes 4444 alpha master on demand (several GB):
  `node scripts/render-web.mjs numu --prores`.

The source compositions are the real master: anything can be re-rendered from
`src/` and `public/`.

## Adding the video to a case study

1. Start the site with `node serve.js` in the repository root and open
   `http://localhost:3000/editor.html`.
2. Open the case study. Either add a standalone video between sections with
   **+ Add video** (below the sections), or add a **Video** block inside a
   section. Move it with ↑ ↓ like any other block.
3. Fill in the three video paths (or upload with **Choose video**) and the
   poster. The aspect ratio is detected from the file.
4. Set the appearance: background colour (or transparent), horizontal and
   vertical padding, video scale (above 100% crops the video's empty margins),
   corner radius, width (Standard 680 px or Big 800 px) and *Fit to screen
   height*. The preview updates live. Set the fallback colour to the colour the
   MP4 was rendered on.
5. Playback: autoplay when in view, loop, play/pause button, fullscreen.
   Videos are always muted and play inline on phones.
6. **Save Changes**. Settings are stored in the case study's JSON in `data/`.

## How the site plays it

`Renderer.video` (`/renderer.js`) writes the markup, with every appearance
setting as a CSS variable; `VideoBlock` (`/main.js`) runs it:

- nothing but the poster loads until the block is about one screen away;
- autoplays muted once 60% of the frame (or of the screen) is visible, pauses
  when it leaves; a reader's pause is never overridden;
- with `prefers-reduced-motion`, never autoplays: poster plus play button;
- the frame reserves the video's aspect ratio before loading (no layout shift)
  and, with *Fit to screen*, never grows taller than the viewport;
- if the chosen file fails, it falls back to the next format.

Styles are in `/style.css` under "Video block".
