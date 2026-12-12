import { useEffect, useRef } from "react";
import { SCENES } from "../lib/scenes";
import { FONT } from "../lib/convert";

const RAMP = " .:-=+*#%@";

/** Full-bleed animated ASCII scene that reacts to the pointer. Purely decorative. */
export default function AsciiBackdrop({ scene = "Starry Night", cell = 10 }: { scene?: string; cell?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current!, x = c.getContext("2d")!, f = SCENES[scene] ?? SCENES["Starry Night"]!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0, mx = -999, my = -999;
    const cw = cell, ch = cell * 1.6;

    const draw = (t: number) => {
      const W = c.width, H = c.height, cols = Math.ceil(W / cw), rows = Math.ceil(H / ch);
      x.fillStyle = "#060908"; x.fillRect(0, 0, W, H);
      x.font = `${cell + 3}px ${FONT}`; x.textBaseline = "top";
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const px = i * cw, py = j * ch, d = Math.hypot(px - mx, py - my), w = Math.max(0, 1 - d / 150) * Math.sin(d * .06 - t * 6) * .012;
        const col = f(i / cols + w, j / rows + w, t), l = (col[0] * .3 + col[1] * .59 + col[2] * .11) / 255;
        x.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
        x.fillText(RAMP[Math.min(9, Math.floor(Math.pow(Math.max(0, l), .8) * 10))]!, px, py);
      }
    };
    const fit = () => { const r = c.getBoundingClientRect(); c.width = r.width; c.height = r.height; if (still) draw(3); };
    const tick = (ts: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || ts - last < 40) return;
      last = ts; draw(ts / 1000);
    };
    const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; };
    fit();
    addEventListener("resize", fit); addEventListener("pointermove", move);
    if (!still) raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", fit); removeEventListener("pointermove", move); };
  }, [scene, cell]);

  return <canvas ref={ref} className="backdrop" aria-hidden="true" />;
}
