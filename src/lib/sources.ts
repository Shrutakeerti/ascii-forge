import { SCENES } from "./scenes";

const W = 200, H = 120;
const dc = document.createElement("canvas");
dc.width = W; dc.height = H;
const dx = dc.getContext("2d")!;
const frame = dx.createImageData(W, H);

function plasma(t: number) {
  dx.fillStyle = "#000"; dx.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) {
    const x = 100 + Math.sin(t * 0.8 + i * 1.7) * 70, y = 60 + Math.cos(t * 0.6 + i * 2.3) * 38, r = 34 + Math.sin(t + i) * 10;
    const g = dx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `hsl(${(t * 40 + i * 70) % 360},90%,70%)`); g.addColorStop(1, "rgba(0,0,0,0)");
    dx.fillStyle = g; dx.beginPath(); dx.arc(x, y, r, 0, 7); dx.fill();
  }
}

/** Procedural live scenes: a source that works with no upload. */
export const demo = {
  canvas: dc,
  draw(scene: string, t: number) {
    const f = SCENES[scene];
    if (!f) { plasma(t); return; }
    const d = frame.data;
    let i = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = f(x / W, y / H, t); d[i++] = c[0]; d[i++] = c[1]; d[i++] = c[2]; d[i++] = 255; }
    dx.putImageData(frame, 0, 0);
  },
};

export const FONTS = [
  { label: "Impact", css: "Impact, 'Arial Black', sans-serif" },
  { label: "Serif", css: "Georgia, 'Times New Roman', serif" },
  { label: "Mono", css: "ui-monospace, Menlo, Consolas, monospace" },
  { label: "Script", css: "'Brush Script MT', 'Segoe Script', cursive" },
  { label: "Rounded", css: "'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif" },
];

const tc = document.createElement("canvas");
/** Renders a word in big white letters so it can be converted like any image. */
export function textCanvas(s: string, font: string): HTMLCanvasElement {
  const word = s || " ", t = tc.getContext("2d")!;
  tc.width = 900; tc.height = 300;
  t.fillStyle = "#000"; t.fillRect(0, 0, 900, 300);
  t.fillStyle = "#fff"; t.textAlign = "center"; t.textBaseline = "middle";
  let px = 240; t.font = `bold ${px}px ${font}`;
  const w = t.measureText(word).width;
  if (w > 860) px = Math.floor((px * 860) / w);
  t.font = `bold ${px}px ${font}`; t.fillText(word, 450, 150);
  return tc;
}
