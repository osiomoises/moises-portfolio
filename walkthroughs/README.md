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
│   └── walkthroughs/numu/     the Numu composition, timeline and theme
├── public/numu/               3x Figma exports of the screens (read-only source)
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

## Masters

Kept locally in `out/` (git-ignored; GitHub rejects files over 100 MB):

- `numu-v1.mp4`, `numu-v2.mp4`, `numu-v3.mp4` – review cuts; v3 is approved.
  Re-render v3 with `npm run render:numu`.
- `numu-alpha-master.webm` – transparent master, 1440 × 1800, 60 fps,
  VP9 near-lossless (24 MB). `npm run render:numu:master`.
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
