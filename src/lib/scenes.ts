export type RGB = [number, number, number];
export type SceneFn = (u: number, v: number, t: number) => RGB;

const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

const ST = [[.3, .12, .035], [.45, .2, .04], [.62, .1, .03], [.72, .28, .035], [.2, .34, .03], [.5, .06, .025], [.83, .36, .03]];

const starry: SceneFn = (u, v, t) => {
  const sw = (cx: number, cy: number, k: number, p: number) => { const dx = (u - cx) * 1.67, dy = v - cy; return Math.sin(Math.hypot(dx, dy) * k - Math.atan2(dy, dx) * 2 + t * p); };
  let f = sw(.55, .34, 34, .9) * .55 + sw(.27, .3, 28, -.7) * .4 + Math.sin(u * 9 + v * 7 + t * .3) * .25;
  f += .5 * Math.exp(-((v - .5) ** 2) / .012) * Math.sin(u * 14 - t * .8);
  const n = clamp01((f + 1.3) / 2.6);
  const P = [[20, 48, 140], [40, 115, 225], [95, 210, 235], [255, 232, 120]], pq = n * 3, pj = Math.min(2, Math.floor(pq)), pe = pq - pj;
  let r = P[pj]![0]! + (P[pj + 1]![0]! - P[pj]![0]!) * pe, g = P[pj]![1]! + (P[pj + 1]![1]! - P[pj]![1]!) * pe, b = P[pj]![2]! + (P[pj + 1]![2]! - P[pj]![2]!) * pe;
  ST.forEach((s, i) => {
    const d = Math.hypot((u - s[0]!) * 1.67, v - s[1]!), q = s[2]! * (1 + .15 * Math.sin(t * 2 + i)), e = Math.exp(-d * d / (q * q));
    const ring = Math.max(0, .35 * Math.sin(d * 70 - t * 3)) * Math.exp(-d * d / (q * q * 5)), k = e + ring;
    r += k * 255; g += k * 230; b += k * 120;
  });
  const dm = Math.hypot((u - .88) * 1.67, v - .15), d2 = Math.hypot((u - .905) * 1.67, v - .135), gl = Math.exp(-dm * dm / .01) * .6;
  r += gl * 255; g += gl * 200; b += gl * 60;
  if (dm < .075 && d2 > .06) { r = 255; g = 215; b = 90; }
  const ridge = .76 + .035 * Math.sin(u * 7 + 1) + .02 * Math.sin(u * 17);
  if (v > ridge) {
    const k = (v - ridge) * 3; r = 22 - k * 10; g = 44 - k * 12; b = 74 - k * 14;
    const cx = Math.floor(u * 64), cy = Math.floor(v * 46);
    if (v > .84 && hash(cx, cy) < .14) { const fl = .7 + .3 * Math.sin(t * 3 + cx); r = 255 * fl; g = 190 * fl; b = 60 * fl; }
  }
  if (v > .68 && v < .86 && Math.abs(u - .6) < (v - .68) * .05) { r = 14; g = 22; b = 36; }
  if (v > .2) {
    const w = .05 * Math.sin(Math.min(1, (v - .2) / .8) * 3) + .012, off = .012 * Math.sin(v * 22 + t * 1.5) * (1 - v);
    if (Math.abs(u - .14 - off) < w) { const fl = Math.sin(v * 70 + u * 50 + t * 2) * 8; r = 8 + fl; g = 24 + fl * 1.5; b = 18 + fl; }
  }
  return [r, g, b];
};

const aurora: SceneFn = (u, v, t) => {
  let r = 4 + v * 8, g = 8 + v * 14, b = 22 + v * 30;
  const hs = hash(Math.floor(u * 160), Math.floor(v * 100));
  if (hs > .992 && v < .7) { const tw = .5 + .5 * Math.sin(t * 3 + hs * 99); r += 200 * tw; g += 200 * tw; b += 210 * tw; }
  const yc = .32 + .09 * Math.sin(u * 6 + t * .5) + .04 * Math.sin(u * 13 - t), wd = .1 + .05 * Math.sin(u * 9 + t * .7);
  const a = Math.exp(-(((v - yc) / wd) ** 2)) * (.65 + .35 * Math.sin(u * 28 + t * 2 + Math.sin(v * 5) * 2));
  const m = clamp01((v - yc) / wd * .5 + .5);
  r += a * (40 + m * 200); g += a * (255 - m * 170); b += a * (120 + m * 60);
  if (v > .82 + .06 * Math.sin(u * 5) + .04 * Math.sin(u * 13 + 2)) { r = 5; g = 8; b = 14; }
  return [r, g, b];
};

const ocean: SceneFn = (u, v, t) => {
  let r: number, g: number, b: number;
  if (v < .52) {
    const k = v / .52, dx = (u - .5) * 1.67, dy = v - .4, s = Math.exp(-(dx * dx + dy * dy) / .012);
    r = 255 - k * 150 + s * 255; g = 140 - k * 70 + s * 230; b = 90 + k * 110 + s * 160;
  } else {
    const k = (v - .52) / .48, w = Math.sin(u * 40 * (1 + k) + t * 2 + Math.sin(v * 30 - t) * 1.5) * .5 + .5;
    const rf = Math.exp(-((u - .5) ** 2) / (.004 + k * .03)) * (.4 + .6 * w) * (1 - k * .6);
    r = 20 + w * 35 * (1 - k) + rf * 255; g = 40 + w * 50 * (1 - k * .5) + rf * 190; b = 90 + w * 60 + rf * 100;
  }
  return [r, g, b];
};

const galaxy: SceneFn = (u, v, t) => {
  const dx = (u - .5) * 1.67, dy = (v - .5) * 1.2, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  const arm = .5 + .5 * Math.sin(2 * a - Math.log(d + .02) * 7 + t * .5), I = Math.exp(-d * 5) * 1.2 + Math.exp(-d * 2.6) * arm * .9;
  let r = I * (150 + d * 250), g = I * (130 + 80 * arm), b = I * (255 - d * 120);
  const hs = hash(Math.floor(u * 200), Math.floor(v * 120));
  if (hs > .985) { const tw = .5 + .5 * Math.sin(t * 2 + hs * 99); r += 200 * tw; g += 200 * tw; b += 220 * tw; }
  return [r, g, b];
};

const matrix: SceneFn = (u, v, t) => {
  const col = Math.floor(u * 64), sp = .25 + hash(col, 1) * .6, head = ((t * sp + hash(col, 2)) % 1 + 1) % 1;
  const d = ((head - v) % 1 + 1) % 1, tail = .3 + hash(col, 3) * .3;
  const I = d < tail ? (1 - d / tail) ** 2 : 0, flick = .7 + .3 * hash(col, Math.floor(v * 40 + t * 9));
  const lead = d < .02 ? 1 : 0;
  return [lead * 200 + 10, I * 255 * flick + lead * 55 + 6, lead * 200 + I * 70 * flick + 10];
};

const fire: SceneFn = (u, v, t) => {
  const k = Math.sin(u * 12 + t * 3) * .12 + Math.sin(u * 27 - t * 5 + v * 8) * .08 + Math.sin(u * 5 + t * 1.7) * .1;
  const i = clamp01((v - .2) * 1.5 + k * v + .12 * Math.sin(v * 20 - t * 7 + u * 9) * v);
  return [255 * Math.min(1, i * 2.2), 255 * clamp01(i * 2.2 - .7), 255 * clamp01(i * 3 - 2.1)];
};

export const SCENES: Record<string, SceneFn> = {
  "Starry Night": starry, Aurora: aurora, "Ocean Sunset": ocean, Galaxy: galaxy, Matrix: matrix, Fire: fire,
};
export const SCENE_NAMES = [...Object.keys(SCENES), "Plasma"];
