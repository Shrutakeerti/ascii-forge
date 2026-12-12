import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type View = "home" | "studio" | "gallery" | "profile";
export type Theme = "dark" | "light";

// ---------- toasts ----------
type Push = (m: string, kind?: "ok" | "err") => void;
const ToastCtx = createContext<Push>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<{ id: number; m: string; kind: string }[]>([]);
  const push = useCallback<Push>((m, kind = "ok") => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, m, kind }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.kind === "err" ? "✕" : "✓"} {t.m}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- modal ----------
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={"modal" + (wide ? " wide" : "")} role="dialog" aria-modal="true" aria-label={title}>
        <header><h3>{title}</h3><button className="icon-btn" onClick={onClose} aria-label="Close">✕</button></header>
        {children}
      </div>
    </div>
  );
}

// ---------- theme ----------
export function useTheme(): [Theme, (t: Theme) => void] {
  const [t, setT] = useState<Theme>(() => {
    try { const s = localStorage.getItem("af-theme"); if (s === "light" || s === "dark") return s; } catch { /* storage blocked */ }
    return "dark";
  });
  useEffect(() => {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("af-theme", t); } catch { /* storage blocked */ }
  }, [t]);
  return [t, setT];
}

// ---------- helpers ----------
export function greeting(): string {
  const h = new Date().getHours();
  return h < 5 ? "Burning the midnight oil" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export const GLYPH: Record<string, string> = { Demo: "░▒▓", Image: "◉", Video: "▶", Camera: "●", Text: "Aa", Draw: "✎" };
