/* global process, console */
// Converts the recorded demo (docs/assets/gridly-demo.webm) into an MP4 and a GIF, because a
// .webm does not render inline on GitHub, Reddit or X. Needs ffmpeg with libx264 on PATH
// (or set FFMPEG to its path). Run `pnpm demo:video` first if the webm is missing.
//
//   pnpm demo:convert
//   pnpm demo:convert -- --start 8 --duration 20      trim the GIF and MP4 to a segment
//
// Options (all optional):
//   --input <file>     source video          (default docs/assets/gridly-demo.webm)
//   --start <seconds>  where the segment starts (default 0)
//   --duration <s>     segment length          (default: to the end; the recording is ~26 s)
//   --width <px>       GIF width               (default 900; the MP4 keeps the source size)
//   --fps <n>          GIF frame rate          (default 15)
//   --max-mb <n>       GIF size limit          (default 10)
// If the GIF is over the limit, it is re-encoded at a lower frame rate and width, then the
// script fails instead of leaving an oversized file behind.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  args: process.argv.slice(2).filter((arg) => arg !== "--"),
  options: {
    input: { type: "string", default: "docs/assets/gridly-demo.webm" },
    start: { type: "string", default: "0" },
    duration: { type: "string" },
    width: { type: "string", default: "900" },
    fps: { type: "string", default: "15" },
    "max-mb": { type: "string", default: "10" },
  },
});

const ffmpeg = process.env.FFMPEG || "ffmpeg";
const probe = spawnSync(ffmpeg, ["-version"], { encoding: "utf8" });
if (probe.error || probe.status !== 0) {
  console.error(
    `ffmpeg was not found (looked for "${ffmpeg}").\n` +
      "Install it and run this again:\n" +
      "  Windows: winget install Gyan.FFmpeg\n" +
      "  macOS:   brew install ffmpeg\n" +
      "  Linux:   sudo apt install ffmpeg\n" +
      "or point the FFMPEG environment variable at the executable. It needs libx264.",
  );
  process.exit(1);
}

const input = resolve(values.input);
if (!existsSync(input)) {
  console.error(`Missing ${values.input}. Record it with: pnpm build && pnpm demo:video`);
  process.exit(1);
}

const trim = ["-ss", values.start, ...(values.duration ? ["-t", values.duration] : [])];
const base = input.replace(/\.[^.]+$/, "");
const mp4 = `${base}.mp4`;
const gif = `${base}.gif`;
mkdirSync(dirname(mp4), { recursive: true });

function run(args) {
  const result = spawnSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args], {
    stdio: "inherit",
  });
  if (result.status !== 0) {
    console.error(`ffmpeg failed: ${args.join(" ")}`);
    process.exit(result.status ?? 1);
  }
}

const mb = (file) => statSync(file).size / 1024 / 1024;

// MP4: H.264, yuv420p (plays everywhere), even dimensions, moov atom first for streaming.
run([
  ...trim,
  "-i",
  input,
  "-vf",
  "scale=trunc(iw/2)*2:trunc(ih/2)*2",
  "-c:v",
  "libx264",
  "-preset",
  "slow",
  "-crf",
  "23",
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
  "-an",
  mp4,
]);
console.log(`${mp4}  ${mb(mp4).toFixed(2)} MB`);

// GIF: one palette built from the whole segment, so colours stay stable between frames.
function makeGif(fps, width) {
  const filter =
    `fps=${fps},scale=${width}:-2:flags=lanczos,split[a][b];` +
    "[a]palettegen=stats_mode=diff[p];" +
    "[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle";
  run([...trim, "-i", input, "-filter_complex", filter, "-loop", "0", gif]);
}

const limit = Number(values["max-mb"]);
const attempts = [
  [Number(values.fps), Number(values.width)],
  [12, 800],
  [10, 720],
];
let done = false;
for (const [fps, width] of attempts) {
  makeGif(fps, width);
  const size = mb(gif);
  console.log(`${gif}  ${size.toFixed(2)} MB (${fps} fps, ${width}px wide)`);
  if (size <= limit) {
    done = true;
    break;
  }
}
if (!done) {
  rmSync(gif);
  console.error(`The GIF stayed over ${limit} MB. Trim it with --start and --duration.`);
  process.exit(1);
}
