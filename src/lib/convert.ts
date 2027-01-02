import { processLuminance, type ProcessingMode } from "./processing";

export const RAMPS = {
  Classic: " .:-=+*#%@",
  Detailed: " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  Blocks: " ░▒▓█",
  Shades: " ▁▂▃▄▅▆▇█",
  Braille: " ⠁⠃⠇⡇⣇⣧⣷⣿",
  Dots: " ·∙•●",
  Binary: " 01",
  Minimal: " .oO@",
  Weave: " ·╱╳╬▞▟█",
  Quadrants: " ▝▗▘▖▀▄▐▞▚▌▟▙▛▜█",
} as const;

export type RampName = keyof typeof RAMPS | "Custom";
export type PaletteName = "color" | "aurora" | "mint" | "amber" | "rose" | "cyan" | "violet" | "ink" | "neon";
export type Drawable = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;

export interface PaletteDef { label: string; bg: string; fg?: string; light?: boolean; swatch: string }
export const PALETTES: Record<PaletteName, PaletteDef> = {
  color: { label: "True colour", bg: "#070a0b", swatch: "conic-gradient(#ff5d73,#ffd166,#3dff8a,#4cc9f0,#a78bfa,#ff5d73)" },
  aurora: { label: "Aurora", bg: "#070a0b", swatch: "linear-gradient(120deg,#3dff8a,#2ee6d6,#a78bfa,#ff7ad9)" },
  mint: { label: "Phosphor", bg: "#050a07", fg: "#4dffa0", swatch: "#4dffa0" },
  amber: { label: "Amber", bg: "#0b0803", fg: "#ffb454", swatch: "#ffb454" },
  rose: { label: "Rose", bg: "#0d0710", fg: "#ff8fb8", swatch: "#ff8fb8" },
  cyan: { label: "Ice", bg: "#040b0e", fg: "#5fe3ff", swatch: "#5fe3ff" },
  violet: { label: "Violet", bg: "#080612", fg: "#b69cff", swatch: "#b69cff" },
  ink: { label: "Ink on paper", bg: "#f6f2e8", fg: "#1d1f1b", light: true, swatch: "#f6f2e8" },
  neon: {
  label: "Neon Sunset",
  bg: "#160B2E",
  fg: "#FF5A36",
  swatch: "linear-gradient(120deg,#4B1D75,#A52A74,#FF5A36,#FFC857)"
},
};

export interface Options {
  cols: number; contrast: number; brightness: number;
  ramp: RampName; customRamp: string;
  palette: PaletteName; invert: boolean; mirror: boolean;
  processing?: ProcessingMode;
}

export const FONT = "ui-monospace,'JetBrains Mono',Menlo,Consolas,monospace";

function size(el: Drawable): [number, number] {
  if (el instanceof HTMLImageElement) return [el.naturalWidth, el.naturalHeight];
  if (el instanceof HTMLVideoElement) return [el.videoWidth, el.videoHeight];
  return [el.width, el.height];
}

const tiny = document.createElement("canvas");
const tctx = tiny.getContext("2d", { willReadFrequently: true })!;
const clamp = (n: number) => (n < 0 ? 0 : n > 255 ? 255 : n);

/** Draws `el` as characters onto `out` and returns the plain-text version. */
export function render(el: Drawable, out: HTMLCanvasElement, o: Options): string {
  const [w, h] = size(el);
  if (!w || !h) return "";
  const rows = Math.max(1, Math.round(((o.cols * h) / w) * 0.5));
  tiny.width = o.cols; tiny.height = rows;
  tctx.save();
  if (o.mirror) { tctx.translate(o.cols, 0); tctx.scale(-1, 1); }
  tctx.drawImage(el, 0, 0, o.cols, rows);
  tctx.restore();
  const px = tctx.getImageData(0, 0, o.cols, rows).data;

  const chars = Array.from(o.ramp === "Custom" ? (o.customRamp.length > 1 ? o.customRamp : " #") : RAMPS[o.ramp]);
  const last = chars.length - 1;
  const P = PALETTES[o.palette], fs = 12, cw = fs * 0.6, ctx = out.getContext("2d")!;
  const adjusted = (i: number) => {
    let l = clamp((0.2126 * px[i]! + 0.7152 * px[i + 1]! + 0.0722 * px[i + 2]! - 128) * o.contrast + 128 + o.brightness);
    if (P.light) l = 255 - l;
    if (o.invert) l = 255 - l;
    return l;
  };
  const mode = o.processing ?? "Off";
  let processed: Float32Array | undefined;
  if (mode !== "Off") {
    const luminance = Float32Array.from({ length: o.cols * rows }, (_, cell) => adjusted(cell * 4));
    processed = processLuminance(luminance, o.cols, rows, chars.length, mode);
  }
  out.width = Math.ceil(o.cols * cw); out.height = rows * fs;
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, out.width, out.height);
  ctx.font = `${fs}px ${FONT}`; ctx.textBaseline = "top";

  let text = "";
  for (let y = 0; y < rows; y++) {
    let line = "";
    for (let x = 0; x < o.cols; x++) {
      const i = (y * o.cols + x) * 4, r = px[i]!, g = px[i + 1]!, b = px[i + 2]!;
      const l = processed ? processed[y * o.cols + x]! : adjusted(i);
      const ch = chars[Math.round((l / 255) * last)]!;
      line += ch;
      if (o.palette === "color") {
        ctx.fillStyle = `rgba(${r},${g},${b},.42)`; ctx.fillRect(x * cw, y * fs, cw + 0.6, fs);
        if (ch !== " ") {
          ctx.fillStyle = `rgb(${Math.min(255, r * 1.35) | 0},${Math.min(255, g * 1.35) | 0},${Math.min(255, b * 1.35) | 0})`;
          ctx.fillText(ch, x * cw, y * fs);
        }
      } else if (ch !== " ") {
        ctx.fillStyle = o.palette === "aurora" ? `hsl(${140 + (x / o.cols) * 190 + y * 0.6},90%,${52 + (l / 255) * 18}%)` : P.fg!;
        ctx.fillText(ch, x * cw, y * fs);
      }
    }
    text += line.replace(/\s+$/, "") + "\n";
  }
  return text;
}

/** Downscaled JPEG data URL of a canvas, used as the gallery thumbnail. */
export function thumbOf(c: HTMLCanvasElement, maxW = 720): string {
  const k = Math.min(1, maxW / c.width), t = document.createElement("canvas");
  t.width = Math.max(1, Math.round(c.width * k)); t.height = Math.max(1, Math.round(c.height * k));
  t.getContext("2d")!.drawImage(c, 0, 0, t.width, t.height);
  return t.toDataURL("image/jpeg", 0.78);
}
