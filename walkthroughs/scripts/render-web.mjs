// Renders the website files for one walkthrough, from its transparent
// variants (see src/engine/variants.tsx). The approved master composition is
// never touched.
//
// Usage:
//   node scripts/render-web.mjs <id> [options]
//
// Options (all optional):
//   --slug <name>        file name stem on the site          (default: <id>-walkthrough)
//   --scale <n>          web size relative to the master     (default: 0.75 → 1080×1350)
//   --fallback <#hex>    colour the MP4 fallback is flattened on; use the
//                        Video block's background colour     (default: composition's)
//   --poster <seconds>   poster frame time                   (default: 0, the first frame)
//   --vp9-crf <n>        WebM quality, lower = better/larger (default: 30)
//   --hevc-q <n>         HEVC quality 0–1, higher = better   (default: 0.5)
//   --mp4-crf <n>        H.264 fallback quality              (default: 20)
//   --master             also render the full-size, full-fps alpha master
//                        (out/<id>-alpha-master.webm, VP9 near-lossless)
//   --prores             also render a ProRes 4444 alpha master (very large)
//   --poster-only        only render the poster (videos already done)
//   --skip <list>        skip some files, e.g. --skip webm,mp4 to redo only HEVC
//   --out-dir <dir>      write the website files here instead of ../assets/videos
//                        (to review a new version without touching the live files)
//
// Writes to ../assets/videos/:
//   <slug>.webm          VP9 + alpha      Chrome, Firefox, Edge, Android
//   <slug>.hevc.mov      HEVC + alpha     Safari (macOS 10.15+, iOS 13+)
//   <slug>.mp4           H.264, no alpha  everything else, flattened on --fallback
//   <slug>-poster.webp   first frame with alpha, shown before playback
// and prints the block settings (sizes, width/height) to paste in the editor.
//
// The HEVC encode uses Apple's AVFoundation (scripts/hevc-alpha.swift), so it
// needs macOS with the Xcode command line tools (swiftc).
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";

const args = process.argv.slice(2);
const id = args[0];
if (!id || id.startsWith("--")) {
  console.error("Usage: node scripts/render-web.mjs <id> [--slug name] [--fallback #hex] [--master] …");
  process.exit(1);
}
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i > 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : def;
};
const flag = (name) => args.includes(`--${name}`);

const slug = opt("slug", `${id}-walkthrough`);
const scale = Number(opt("scale", 0.75));
const fallback = opt("fallback", undefined);
const posterAt = Number(opt("poster", 0));
const vp9Crf = opt("vp9-crf", "30");
const hevcQ = opt("hevc-q", "0.5");
const mp4Crf = Number(opt("mp4-crf", 20));

const ROOT = path.resolve(import.meta.dirname, "..");
const SITE = opt("out-dir") ? path.resolve(opt("out-dir")) : path.resolve(ROOT, "..", "assets", "videos");
const OUT = path.join(ROOT, "out");
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), `walkthrough-${id}-`));
fs.mkdirSync(SITE, { recursive: true });

const remotionBin = path.join(ROOT, "node_modules", ".bin", "remotion");
const ffmpeg = (...a) => {
  const r = spawnSync(remotionBin, ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", ...a], { cwd: ROOT, stdio: "inherit" });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${a.join(" ")}`);
};
const step = (msg) => console.log(`\n▸ ${msg}`);
const mb = (f) => (fs.statSync(f).size / 1024 / 1024).toFixed(2) + " MB";

step("Bundling");
const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts") });
const select = (cid, inputProps = {}) => selectComposition({ serveUrl, id: cid, inputProps });

const videos = !flag("poster-only");
const skip = new Set(String(opt("skip", "")).split(",").filter(Boolean));
const web = await select(`${id}-web`);
const W = Math.round(web.width * scale), H = Math.round(web.height * scale);
const webm = path.join(SITE, `${slug}.webm`);
const hevc = path.join(SITE, `${slug}.hevc.mov`);
const mp4 = path.join(SITE, `${slug}.mp4`);
const solid = await select(`${id}-web-solid`, fallback ? { background: fallback } : {});
const fallbackColour = fallback ?? solid.defaultProps.background;

if (videos) {
  // 1. Transparent intermediate at web size and fps (ProRes 4444 keeps alpha losslessly enough)
  step(`Rendering ${id}-web (transparent, ×${scale}) to a ProRes 4444 intermediate`);
  const inter = path.join(WORK, "web-4444.mov");
  await renderMedia({
    serveUrl, composition: web, outputLocation: inter, scale,
    codec: "prores", proResProfile: "4444", pixelFormat: "yuva444p10le", imageFormat: "png",
  });

  // 2. WebM VP9 with alpha, two-pass constant quality
  if (!skip.has("webm")) {
  step(`Encoding WebM VP9 + alpha (crf ${vp9Crf}, two-pass)`);
  const vp9 = ["-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", vp9Crf, "-row-mt", "1", "-tile-columns", "2", "-an"];
  const log = path.join(WORK, "vp9");
  ffmpeg("-i", inter, ...vp9, "-cpu-used", "4", "-pass", "1", "-passlogfile", log, "-f", "webm", path.join(WORK, "pass1.webm"));
  ffmpeg("-i", inter, ...vp9, "-cpu-used", "1", "-auto-alt-ref", "1", "-lag-in-frames", "25", "-pass", "2", "-passlogfile", log, webm);
  }

  // 3. HEVC with alpha via AVFoundation, in a .mov (the only container it allows)
  if (!skip.has("hevc")) {
  step(`Encoding HEVC + alpha (AVFoundation, quality ${hevcQ})`);
  const bin = path.join(OUT, ".bin", "hevc-alpha");
  const srcSwift = path.join(ROOT, "scripts", "hevc-alpha.swift");
  if (!fs.existsSync(bin) || fs.statSync(bin).mtimeMs < fs.statSync(srcSwift).mtimeMs) {
    fs.mkdirSync(path.dirname(bin), { recursive: true });
    const c = spawnSync("swiftc", ["-O", srcSwift, "-o", bin], { stdio: "inherit" });
    if (c.status !== 0) throw new Error("Could not compile scripts/hevc-alpha.swift (needs Xcode command line tools)");
  }
  const h = spawnSync(bin, [inter, hevc, hevcQ, "0.8"], { stdio: "inherit" });
  if (h.status !== 0) throw new Error("HEVC alpha encode failed");
  }

  // 4. H.264 fallback, flattened on the block's background colour
  if (!skip.has("mp4")) {
  step(`Rendering H.264 fallback on ${fallbackColour}`);
  await renderMedia({
    serveUrl, composition: solid, outputLocation: mp4, scale, inputProps: { background: fallbackColour },
    codec: "h264", crf: mp4Crf, pixelFormat: "yuv420p", imageFormat: "jpeg", jpegQuality: 95, x264Preset: "slow",
  });
  ffmpeg("-i", mp4, "-c", "copy", "-movflags", "+faststart", path.join(WORK, "fast.mp4"));
  fs.copyFileSync(path.join(WORK, "fast.mp4"), mp4);
  }
}

// 5. Poster: the poster frame, transparent, as WebP
step(`Rendering poster (t = ${posterAt}s)`);
const poster = path.join(SITE, `${slug}-poster.webp`);
await renderStill({
  serveUrl, composition: web, output: poster, scale, imageFormat: "webp",
  frame: Math.min(web.durationInFrames - 1, Math.round(posterAt * web.fps)),
});

// 6. Masters (optional)
if (flag("master")) {
  step(`Rendering alpha master ${id}-alpha (full size, full fps, VP9 near-lossless)`);
  const alpha = await select(`${id}-alpha`);
  await renderMedia({
    serveUrl, composition: alpha, outputLocation: path.join(OUT, `${id}-alpha-master.webm`),
    codec: "vp9", crf: 12, pixelFormat: "yuva420p", imageFormat: "png",
  });
}
if (flag("prores")) {
  step(`Rendering ProRes 4444 alpha master ${id}-alpha`);
  const alpha = await select(`${id}-alpha`);
  await renderMedia({
    serveUrl, composition: alpha, outputLocation: path.join(OUT, `${id}-alpha-master-4444.mov`),
    codec: "prores", proResProfile: "4444", pixelFormat: "yuva444p10le", imageFormat: "png",
  });
}

fs.rmSync(WORK, { recursive: true, force: true });

const rel = (f) => path.relative(path.resolve(ROOT, ".."), f);
console.log(`\nDone: ${W}×${H}, ${web.fps} fps, ${(web.durationInFrames / web.fps).toFixed(1)} s`);
for (const f of [webm, hevc, mp4, poster]) console.log(`  ${rel(f).padEnd(46)} ${mb(f)}`);
console.log(`\nVideo block settings:
  WebM (alpha)   ${rel(webm)}
  HEVC (alpha)   ${rel(hevc)}
  MP4 fallback   ${rel(mp4)}   (fallback background ${fallbackColour})
  Poster         ${rel(poster)}
  Size           ${W} × ${H}`);
