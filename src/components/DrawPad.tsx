import { useCallback, useEffect, useRef, useState, type MutableRefObject, type PointerEvent as RPE } from "react";
import { FONT } from "../lib/convert";

export type Cell = { ch: string; col: string } | null;
export type Grid = Cell[][];
export const GW = 72, GH = 30, CW = 11, CH = 20;
export const emptyGrid = (): Grid => Array.from({ length: GH }, () => Array<Cell>(GW).fill(null));

const QUICK = "█▓▒░#@*+/\\|-_.~o^()[]<>♥★".split("");
const SWATCHES = ["#4dffa0", "#2ee6d6", "#5fe3ff", "#b69cff", "#ff7ad9", "#ff8fb8", "#ffb454", "#ffe680", "#ffffff"];
type Tool = "pen" | "erase" | "fill";

interface Props {
  grid: MutableRefObject<Grid>;
  textRef: MutableRefObject<string>;
  canvasRef: MutableRefObject<HTMLCanvasElement | null>;
}

export default function DrawPad({ grid, textRef, canvasRef }: Props) {
  const [pen, setPen] = useState("█");
  const [col, setCol] = useState("#4dffa0");
  const [tool, setTool] = useState<Tool>("pen");
  const [sym, setSym] = useState(false);
  const [lines, setLines] = useState(true);
  const hist = useRef<Grid[]>([]);
  const down = useRef(false);

  const draw = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const x = c.getContext("2d")!;
    x.fillStyle = "#070a0b"; x.fillRect(0, 0, c.width, c.height);
    x.font = `${Math.round(CW / 0.6)}px ${FONT}`; x.textBaseline = "top";
    let t = "";
    for (let j = 0; j < GH; j++) {
      let l = "";
      for (let i = 0; i < GW; i++) {
        const g = grid.current[j]![i]!;
        if (g) { x.fillStyle = g.col; x.fillText(g.ch, i * CW + 0.5, j * CH + 1); l += g.ch; } else l += " ";
      }
      t += l.replace(/\s+$/, "") + "\n";
    }
    textRef.current = t;
  }, [grid, textRef, canvasRef]);

  useEffect(() => { const c = canvasRef.current!; c.width = GW * CW; c.height = GH * CH; draw(); }, [draw, canvasRef]);

  const snap = () => { hist.current.push(grid.current.map((r) => r.slice())); if (hist.current.length > 60) hist.current.shift(); };
  const undo = () => { const p = hist.current.pop(); if (p) { grid.current = p; draw(); } };
  const clear = () => { snap(); grid.current = emptyGrid(); draw(); };

  const cellAt = (e: RPE) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return [Math.floor(((e.clientX - r.left) / r.width) * GW), Math.floor(((e.clientY - r.top) / r.height) * GH)] as const;
  };
  const key = (c: Cell) => (c ? c.ch + c.col : "");
  const flood = (i: number, j: number, next: Cell) => {
    const g = grid.current, from = key(g[j]![i]!);
    if (from === key(next)) return;
    const stack: [number, number][] = [[i, j]];
    while (stack.length) {
      const [a, b] = stack.pop()!;
      if (a < 0 || b < 0 || a >= GW || b >= GH || key(g[b]![a]!) !== from) continue;
      g[b]![a] = next;
      stack.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
  };
  const paint = (e: RPE) => {
    const [i, j] = cellAt(e);
    if (i < 0 || j < 0 || i >= GW || j >= GH) return;
    const next: Cell = tool === "erase" || pen === " " ? null : { ch: pen, col };
    if (tool === "fill") flood(i, j, next);
    else { grid.current[j]![i] = next; if (sym) grid.current[j]![GW - 1 - i] = next; }
    draw();
  };

  return (
    <>
      <aside className="panel side">
        <div className="group">
          <h4>Tool</h4>
          <div className="seg small">
            {(["pen", "erase", "fill"] as Tool[]).map((t) => <button key={t} className={tool === t ? "on" : ""} onClick={() => setTool(t)}>{t === "pen" ? "✎ Pen" : t === "erase" ? "⌫ Erase" : "▨ Fill"}</button>)}
          </div>
        </div>
        <div className="group">
          <h4>Glyph</h4>
          <input className="glyph-in" maxLength={1} value={pen === " " ? "" : pen} placeholder="⎵" onChange={(e) => setPen(e.target.value || " ")} aria-label="Pen character" />
          <div className="chips">{QUICK.map((ch) => <button key={ch} className={"chip" + (pen === ch ? " on" : "")} onClick={() => { setPen(ch); setTool("pen"); }}>{ch}</button>)}</div>
        </div>
        <div className="group">
          <h4>Colour</h4>
          <div className="dots">
            {SWATCHES.map((s) => <button key={s} className={"dot" + (col === s ? " on" : "")} style={{ background: s }} onClick={() => setCol(s)} aria-label={`Colour ${s}`} />)}
            <input type="color" value={col} onChange={(e) => setCol(e.target.value)} className="picker" aria-label="Custom colour" />
          </div>
        </div>
        <div className="group">
          <label className="chk"><input type="checkbox" checked={sym} onChange={(e) => setSym(e.target.checked)} /> Mirror symmetry</label>
          <label className="chk"><input type="checkbox" checked={lines} onChange={(e) => setLines(e.target.checked)} /> Show grid lines</label>
        </div>
        <div className="row"><button className="btn sm" onClick={undo}>↶ Undo</button><button className="btn sm danger" onClick={clear}>Clear</button></div>
        <p className="hint">Click and drag to paint characters. Fill flood-fills a region.</p>
      </aside>
      <div className="stage">
        <div className={"pad" + (lines ? " grid" : "")}>
          <canvas ref={canvasRef} onPointerDown={(e) => { down.current = true; e.currentTarget.setPointerCapture(e.pointerId); paint(e); }}
            onPointerMove={(e) => { if (down.current && tool !== "fill") paint(e); }} onPointerUp={() => { down.current = false; }} />
        </div>
      </div>
    </>
  );
}
