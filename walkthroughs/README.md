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
│       └── nobo/              Nobo Finance (same structure)
├── public/numu, tui, nobo/   3x Figma exports of the screens (read-only source)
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
`numu` composition still renders byte-identical frames to v3.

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

Composition `nobo` (`src/walkthroughs/nobo/`), 1440 × 1800, 60 fps, 42.1 s.
Source: Figma file "Mockups Jul 2026" (`XXBfjOsG7bTiAnQDAlofvJ`), section
"Sending cryto to a friend" (`392:10144`), 12 screens exported at 3x into
`public/nobo/` (the Figma file is never edited). The two composite frames are
exported as parts so the overlay animates over its base: the permission
dialogue `392:10029` over `392:10065` (identical to `392:9949`), and the PIN
drawer `391:11598` over `391:11596` (identical to the review `391:11600`).
The 375 × 1592 dashboards scroll in the 375 × 812 viewport with the header
(116 pt) and bottom navigation (106 pt) pinned. Review cut:
`npm run render:nobo` → `out/nobo-v1.mp4`; website files:
`npm run render:nobo:web`; local preview: `out/nobo-preview.html`.

Dark UI notes: the stage and `ScreenView` take an optional screen colour
(`screenBackground`, `background`; default `#fff`, so Numu and TUI render
byte-identical frames), and Nobo passes `#000002`. Figma exports the drawer
and the dialogue with their top corners anti-aliased against white, so those
corners are drawn in code in the overlay's colour. Button presses use the
design's own "pressing" variant (`#3d5a80`); disabled buttons its "disabled"
variant (white 15 %, grey label); PIN fields start empty (the drawer is only
designed filled) and fill as each key is pressed.

Financial consistency: the crypto dashboard (shown first and last) and the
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

While typing, the amount keeps two decimals (£0.00, £1.00, £10.00, £100.00)
and the USDC line follows at the same rate (~0.00, ~1.27, ~12.66, ~126.58).
Not changed, and open for review: the monthly return lines (£1,250.24 / +7.94 %,
the wallet cards' +£320.50 / +4.76 %, +£270.30 / +5.24 %) do not follow from
the balances, and a transfer is not a return, so they stay as designed; the
recipient's label reads "Add new recipient" throughout (391:11583 says "Add
new contact"), since the two frames are one continuous screen.

## Masters

Kept locally in `out/` (git-ignored; GitHub rejects files over 100 MB):

- `numu-v1.mp4`, `numu-v2.mp4`, `numu-v3.mp4` – review cuts; v3 is approved.
  Re-render v3 with `npm run render:numu`.
- `numu-alpha-master.webm` – transparent master, 1440 × 1800, 60 fps,
  VP9 near-lossless (24 MB). `npm run render:numu:master`.
- `tui-v1.mp4` … `tui-v5.mp4` – TUI review cuts (`npm run render:tui` renders v5). `previous/v2/` keeps the v2 website files.
- v5: the back button press dims only its circle (v4 showed a white square on the photo). `previous/v4/` keeps the v4 website files.
- v4: card side strokes restored (the export draws them just outside the 343 pt box), more time on amount entry and less on Review, and the flow ends back on the overview with both wallets updated. `previous/v3/` keeps the v3 website files.
- v3: carousel cards share the GBP card frame (the export puts the overflowing cards on Figma's dark canvas), the inserted history row spans the full width so the list borders stay unbroken, and the camera is cut to three held moves (cards; amount entry through Review; EUR balance and new row).
- `tui-alpha-master.webm` – TUI transparent master, 1440 × 1800, 60 fps.
- `nobo-v1.mp4` – Nobo review cut (`npm run render:nobo`); `nobo-alpha-master.webm` – its transparent master. Later versions keep earlier website files in `previous/nobo-vN/`.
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
