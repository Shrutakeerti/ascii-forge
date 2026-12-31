import { useCallback, useEffect, useRef, useState } from "react";
import AsciiCanvas from "../components/AsciiCanvas";
import DrawPad, { emptyGrid, type Grid } from "../components/DrawPad";
import { PALETTES, RAMPS, thumbOf, type Drawable, type Options, type PaletteName, type RampName } from "../lib/convert";
import { FONTS, demo, textCanvas } from "../lib/sources";
import { SCENE_NAMES } from "../lib/scenes";
import { api } from "../api";
import { GLYPH, Modal, download, useToast } from "../ui";
import { SOURCES, type Source } from "../../shared/schema";

const BASE: Options = { cols: 140, contrast: 1.2, brightness: 0, ramp: "Detailed", customRamp: " .oO0@", palette: "color", invert: false, mirror: false };

function presetFor(mode: Source, scene: string): Partial<Options> {
  if (mode === "Demo") return scene === "Plasma" ? { cols: 100, ramp: "Classic", palette: "mint" } : scene === "Matrix" ? { cols: 120, ramp: "Classic", palette: "mint" } : { cols: 170, ramp: "Detailed", palette: "color" };
  if (mode === "Video") return { cols: 200, ramp: "Detailed", palette: "color" };
  if (mode === "Camera") return { cols: 120, ramp: "Detailed", palette: "color", mirror: true };
  if (mode === "Text") return { cols: 90, ramp: "Blocks", palette: "aurora", contrast: 1.4 };
  return { cols: 160, ramp: "Detailed", palette: "color" };
}

const LOOKS: {label: string;opts: Pick<Options, "ramp" | "palette" | "contrast" | "cols">}[] = [
   { label: "Retro terminal", opts: { ramp: "Classic", palette: "mint", cols: 120, contrast: 1.3 } },
  { label: "Newspaper",opts: { ramp: "Dots",    palette: "ink",  cols: 140, contrast: 1.5 } },
  { label: "Neon",opts: { ramp: "Blocks",  palette: "aurora", cols: 110, contrast: 1.4 }},
]

const HELP: Partial<Record<Source, string>> = {
  Image: "Drop an image here, or choose one. Photos with a clear subject and strong contrast work best.",
  Video: "Drop a video here, or choose one. It loops and converts frame by frame.",
  Camera: "Your camera runs fully in this browser tab. Nothing is uploaded.",
};

export default function Studio({ initial }: { initial: Source }) {
  const toast = useToast();
  const [mode, setMode] = useState<Source>(initial);
  const [scene, setScene] = useState("Starry Night");
  const [o, setO] = useState<Options>({ ...BASE, ...presetFor(initial, "Starry Night") });
  const [word, setWord] = useState("ASCII");
  const [font, setFont] = useState(FONTS[0]!.css);
  const [media, setMedia] = useState<HTMLImageElement | HTMLVideoElement | null>(null);
  const [info, setInfo] = useState("");
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [camOn, setCamOn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const text = useRef(""), canvas = useRef<HTMLCanvasElement | null>(null), grid = useRef<Grid>(emptyGrid());
  const stream = useRef<MediaStream | null>(null), t0 = useRef(performance.now());
  const objectUrls = useRef(new Set<string>());
  const activeObjectUrl = useRef<string | null>(null);
  const loadRequestId = useRef(0);
  const set = <K extends keyof Options>(k: K, v: Options[K]) => setO((p) => ({ ...p, [k]: v }));

  /** Bumped by stopCam, so a camera start that is still pending knows it was cancelled. */
  const camReq = useRef(0);
  const stopCam = useCallback(() => { camReq.current++; stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setCamOn(false); }, []);
  useEffect(() => stopCam, [stopCam]);
  useEffect(() => () => { if (media instanceof HTMLVideoElement) media.pause(); }, [media]);
  useEffect(() => { if (media instanceof HTMLVideoElement && mode === "Video") { if (paused) media.pause(); else void media.play().catch(() => undefined); } }, [paused, media, mode]);
  useEffect(() => { if (media instanceof HTMLVideoElement && mode === "Video") media.muted = muted; }, [muted, media, mode]);

  const choose = (m: Source) => {
    loadRequestId.current++;
    stopCam();

    if (m !== "Image" && m !== "Video" && activeObjectUrl.current) {
      URL.revokeObjectURL(activeObjectUrl.current);
      objectUrls.current.delete(activeObjectUrl.current);
      activeObjectUrl.current = null;
    }

    setMedia(null);
    setInfo("");
    setPaused(false);
    setMode(m);
    setO((p) => ({ ...p, ...presetFor(m, scene) }));
  };

  const applyLook=(opts: Partial<Options>) => setO((p) => ({...p,...opts}));
  
  const pickScene = (s: string) => { setScene(s); setO((p) => ({ ...p, ...presetFor("Demo", s) })); };

  const getSource = useCallback((): Drawable | null => {
    if (mode === "Demo") { demo.draw(scene, (performance.now() - t0.current) / 1000); return demo.canvas; }
    if (mode === "Text") return textCanvas(word, font);
    return mode === "Draw" ? null : media;
  }, [mode, scene, word, font, media]);


  const activateObjectUrl = (url: string) => {
    const previousUrl = activeObjectUrl.current;

    activeObjectUrl.current = url;

    if (previousUrl && previousUrl !== url) {
      URL.revokeObjectURL(previousUrl);
      objectUrls.current.delete(previousUrl);
    }
  };
  const releaseObjectUrl = (url: string) => {
    URL.revokeObjectURL(url);
    objectUrls.current.delete(url);

    if (activeObjectUrl.current === url) {
      activeObjectUrl.current = null;
    }
  };
  const loadFile = (f?: File) => {
    if (!f) return;
    const isVideo = f.type.startsWith("video/");
    const isImage = f.type.startsWith("image/");

    if (!isVideo && !isImage) {
      toast("That file type isn't supported. Use an image or video.", "err");
      return;
    }
    if (isVideo && mode !== "Video") choose("Video");
    if (isImage && mode !== "Image") choose("Image");
    const requestId = ++loadRequestId.current;
    const url = URL.createObjectURL(f);
    objectUrls.current.add(url);
    if (isVideo) {
      const v = document.createElement("video");
      Object.assign(v, { src: url, loop: true, muted: true, playsInline: true });
      v.onloadeddata = () => {
        if (requestId !== loadRequestId.current) {
          URL.revokeObjectURL(url);
          objectUrls.current.delete(url);
          return;
        }
        void v.play().catch(() => undefined);
        activateObjectUrl(url);
        setMuted(true);
        setPaused(false);
        setMedia(v);
        setInfo(`${v.videoWidth}×${v.videoHeight} px · ${Math.round(v.duration)}s`);
      };
      v.onerror = () => releaseObjectUrl(url);
    }
    else if (isImage) {
      const i = new Image();

      i.onload = () => {
        if (requestId !== loadRequestId.current) {
          URL.revokeObjectURL(url);
          objectUrls.current.delete(url);
          return;
        }
        activateObjectUrl(url);

        setMedia(i);
        setInfo(`${i.naturalWidth}×${i.naturalHeight} px`);
      };

      i.onerror = () => releaseObjectUrl(url);

      i.src = url;
    }
  };
  const fileRef = useRef(loadFile);
  fileRef.current = loadFile;
  useEffect(() => {
    const over = (e: DragEvent) => e.preventDefault();
    const drop = (e: DragEvent) => { e.preventDefault(); fileRef.current(e.dataTransfer?.files[0]); };
    addEventListener("dragover", over); addEventListener("drop", drop);
    return () => { removeEventListener("dragover", over); removeEventListener("drop", drop); };
  }, []);

  useEffect(() => {
    return () => {
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current.clear();
      activeObjectUrl.current = null;
    };
  }, []);

  const startCam = async () => {
    stopCam();
    const req = camReq.current;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      // The person may have left Camera mode while the permission prompt was open.
      if (req !== camReq.current) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s;
      const v = document.createElement("video");
      Object.assign(v, { srcObject: s, muted: true, playsInline: true });
      await v.play();
      if (req !== camReq.current) return;
      setMedia(v); setCamOn(true); setPaused(false);
    } catch {
      if (req !== camReq.current) return;
      stopCam(); toast("Camera unavailable. Allow camera access in your browser and try again.", "err");
    }
  };

  const empty = (text.current || "").trim() === "";
  const guard = () => { if (!text.current.trim()) { toast("Nothing to export yet", "err"); return false; } return true; };
  const copy = () => { if (guard()) navigator.clipboard.writeText(text.current).then(() => toast(`Copied ${text.current.split("\n").length - 1} lines`), () => toast("Copy blocked by the browser", "err")); };
  const saveTxt = () => { if (guard()) download(new Blob([text.current], { type: "text/plain" }), `ascii-${Date.now()}.txt`); };
  const savePng = () => { if (guard()) canvas.current?.toBlob((b) => b && download(b, `ascii-${Date.now()}.png`)); };
  const full = () => { void document.querySelector<HTMLElement>(".stage")?.requestFullscreen?.(); };
  const openSave = () => { if (!guard()) return; setTitle(`${mode === "Demo" ? scene : mode} ${new Date().toLocaleDateString(undefined, { day: "numeric", month: "short" })}`); setSaving(true); };
  const doSave = async () => {
    if (!title.trim()) return;
    setBusy(true);
    try {
      await api.create({ title, text: text.current, ramp: mode === "Draw" ? "Draw" : o.ramp, color: mode === "Draw" ? "draw" : o.palette, source: mode, thumb: canvas.current ? thumbOf(canvas.current) : undefined });
      toast("Saved to your gallery"); setSaving(false);
    } catch (e) { toast((e as Error).message, "err"); } finally { setBusy(false); }
  };

  const live = mode === "Demo" || (media instanceof HTMLVideoElement && !paused);
  const needsMedia = (mode === "Image" || mode === "Video" || mode === "Camera") && !media;

  return (
    <div className="studio wrap">
      <div className="studio-top">
        <div className="seg modes" role="tablist">
          {SOURCES.map((m) => <button key={m} role="tab" aria-selected={m === mode} className={m === mode ? "on" : ""} onClick={() => choose(m)}><i>{GLYPH[m]}</i>{m}</button>)}
        </div>
        <div className="actions">
          <button className="btn sm" onClick={copy}>Copy</button>
          <button className="btn sm" onClick={saveTxt}>.txt</button>
          <button className="btn sm" onClick={savePng}>.png</button>
          <button className="btn sm" onClick={full} aria-label="Fullscreen">⛶</button>
          <button className="btn pri sm" onClick={openSave}>♥ Save</button>
        </div>
      </div>

      <div className="studio-grid">
        {mode === "Draw" ? <DrawPad grid={grid} textRef={text} canvasRef={canvas} /> : (
          <>
            <aside className="panel side">
              <div className="group">
                <h4>Source</h4>
                {mode === "Demo" && (
                  <div className="chips">{SCENE_NAMES.map((s) => <button key={s} className={"chip" + (s === scene ? " on" : "")} onClick={() => pickScene(s)}>{s}</button>)}</div>
                )}
                {(mode === "Image" || mode === "Video") && (
                  <>
                    <label className="file btn">{media ? "Choose another" : `Choose ${mode === "Image" ? "an image" : "a video"}`}
                      <input type="file" accept={mode === "Image" ? "image/*" : "video/*"} onChange={(e) => loadFile(e.target.files?.[0])} />
                    </label>
                    {mode === "Video" && media && <div className="row"><button className="btn sm" onClick={() => setPaused((p) => !p)}>{paused ? "▶ Play" : "❚❚ Pause"}</button><button className="btn sm" onClick={() => setMuted((m) => !m)}>{muted ? "Sound on" : "Sound off"}</button></div>}
                  </>
                )}
                {mode === "Camera" && (
                  <div className="row">
                    <button className={"btn " + (camOn ? "danger" : "pri")} onClick={camOn ? () => { stopCam(); setMedia(null); } : startCam}>{camOn ? "Stop camera" : "Start camera"}</button>
                    {camOn && <button className="btn" onClick={() => setPaused((p) => !p)}>{paused ? "▶ Resume" : "❄ Freeze"}</button>}
                  </div>
                )}
                {mode === "Text" && (
                  <>
                    <input value={word} maxLength={14} onChange={(e) => setWord(e.target.value)} aria-label="Your text" placeholder="Type something" />
                    <div className="chips">{FONTS.map((f) => <button key={f.label} className={"chip" + (font === f.css ? " on" : "")} onClick={() => setFont(f.css)}>{f.label}</button>)}</div>
                  </>
                )}
                {info && <p className="hint">{info}</p>}
              </div>

              <div className="group">
                <h4>Looks</h4>
                <div className="chips">
                  {
                    LOOKS.map((l) => {
                      const on=
                      o.ramp === l.opts.ramp &&
                      o.palette === l.opts.palette &&
                      o.contrast === l.opts.contrast &&
                      o.cols === l.opts.cols;
                      return (
                        <button
                        key={l.label}
                        className={"chip"+ (on? " on":"")}
                        onClick={() => applyLook(l.opts)}
                        >
                          {l.label}
                        </button>
                      )
                    })
                  }

                </div>
                </div>

              <div className="group">
                <h4>Detail</h4>
                <label className="rng">Columns <b>{o.cols}</b><input type="range" min={20} max={300} value={o.cols} onChange={(e) => set("cols", +e.target.value)} /></label>
                <label className="rng">Contrast <b>{o.contrast.toFixed(1)}</b><input type="range" min={0.3} max={3} step={0.1} value={o.contrast} onChange={(e) => set("contrast", +e.target.value)} /></label>
                <label className="rng">Brightness <b>{o.brightness > 0 ? "+" : ""}{o.brightness}</b><input type="range" min={-100} max={100} step={5} value={o.brightness} onChange={(e) => set("brightness", +e.target.value)} /></label>
              </div>

              <div className="group">
                <h4>Characters</h4>
                <select value={o.ramp} onChange={(e) => set("ramp", e.target.value as RampName)} aria-label="Character set">
                  {[...Object.keys(RAMPS), "Custom"].map((k) => <option key={k}>{k}</option>)}
                </select>
                {o.ramp === "Custom" && <input value={o.customRamp} onChange={(e) => set("customRamp", e.target.value)} placeholder="dark → bright, e.g. ' .oO0@'" aria-label="Custom characters" />}
                <div className="ramp-preview" aria-hidden="true">{o.ramp === "Custom" ? o.customRamp : RAMPS[o.ramp]}</div>
              </div>

              <div className="group">
                <h4>Palette</h4>
                <div className="swatches">
                  {(Object.keys(PALETTES) as PaletteName[]).map((k) => (
                    <button key={k} className={"sw" + (o.palette === k ? " on" : "")} style={{ background: PALETTES[k].swatch }} title={PALETTES[k].label} aria-label={PALETTES[k].label} onClick={() => set("palette", k)} />
                  ))}
                </div>
                <p className="hint">{PALETTES[o.palette].label}</p>
                <label className="chk"><input type="checkbox" checked={o.invert} onChange={(e) => set("invert", e.target.checked)} /> Invert brightness</label>
                <label className="chk"><input type="checkbox" checked={o.mirror} onChange={(e) => set("mirror", e.target.checked)} /> Mirror horizontally</label>
              </div>
            </aside>

            <div className="stage">
              <AsciiCanvas getSource={getSource} options={o} live={live} textRef={text} canvasRef={canvas} />
              {needsMedia && (
                <div className="drop">
                  <pre>{"┌ ─ ─ ─ ─ ─ ─ ┐\n   drop here\n└ ─ ─ ─ ─ ─ ─ ┘"}</pre>
                  <p>{HELP[mode]}</p>
                  {mode === "Camera" && <button className="btn pri" onClick={startCam}>Start camera</button>}
                </div>
              )}
            </div>
          </>
        )}
      </div>
      {empty && mode === "Draw" && <p className="hint center">Your canvas is empty. Pick a glyph and start painting.</p>}

      {saving && (
        <Modal title="Save to gallery" onClose={() => setSaving(false)}>
          <form onSubmit={(e) => { e.preventDefault(); void doSave(); }}>
            <label className="field">Name your creation<input autoFocus value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} /></label>
            <div className="modal-actions"><button type="button" className="btn" onClick={() => setSaving(false)}>Cancel</button><button className="btn pri" disabled={busy || !title.trim()}>{busy ? "Saving…" : "Save"}</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
