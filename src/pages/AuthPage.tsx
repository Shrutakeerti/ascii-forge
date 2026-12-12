import { useEffect, useState, type FormEvent } from "react";
import AsciiBackdrop from "../components/AsciiBackdrop";
import { useAuth } from "../auth";
import { BANNER } from "../lib/brand";

const LINES = ["photos into poetry", "your webcam, in characters", "words as giant lettering", "doodles on a glyph grid", "living scenes made of text"];
const PERKS: [string, string][] = [
  ["◉", "Image, video & live camera to ASCII"],
  ["░", "Animated scenes: Starry Night, Aurora, Matrix, Fire"],
  ["✎", "A glyph drawing pad with fill, undo and symmetry"],
  ["♥", "A private gallery with PNG and text export"],
];

function strength(p: string): number {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 14) s++;
  return s;
}
const LABELS = ["Too short", "Weak", "Okay", "Good", "Strong"];

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const [tab, setTab] = useState<"in" | "up">("in");
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState(0);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const sc = strength(f.password);

  useEffect(() => { const id = setInterval(() => setLine((n) => (n + 1) % LINES.length), 2600); return () => clearInterval(id); }, []);

  const switchTab = (t: "in" | "up") => { setTab(t); setErr(""); };
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr("");
    if (tab === "up" && f.password !== f.confirm) { setErr("The two passwords don't match"); return; }
    setBusy(true);
    try { if (tab === "in") await signIn(f.email, f.password); else await signUp(f.name, f.email, f.password); }
    catch (x) { setErr((x as Error).message); setBusy(false); }
  };

  return (
    <div className="auth">
      <AsciiBackdrop scene="Aurora" cell={11} />
      <div className="auth-shade" />
      <section className="auth-art">
        <pre className="banner" aria-label="ASCII Forge">{BANNER}</pre>
        <h2>Turn <span className="swap" key={line}>{LINES[line]}</span></h2>
        <p>The all-in-one studio for character art. Sign in to pick up where you left off, or create a free account to start forging.</p>
        <ul className="perks">{PERKS.map(([g, t]) => <li key={t}><b>{g}</b>{t}</li>)}</ul>
      </section>

      <section className="auth-card glass">
        <div className="seg" role="tablist">
          <button role="tab" aria-selected={tab === "in"} className={tab === "in" ? "on" : ""} onClick={() => switchTab("in")}>Sign in</button>
          <button role="tab" aria-selected={tab === "up"} className={tab === "up" ? "on" : ""} onClick={() => switchTab("up")}>Create account</button>
        </div>
        <h1>{tab === "in" ? "Welcome back" : "Join ASCII Forge"}</h1>
        <p className="sub">{tab === "in" ? "Sign in to open your studio and gallery." : "It takes ten seconds. No email verification, no spam."}</p>

        <form onSubmit={submit} noValidate>
          {tab === "up" && (
            <label className="field">Your name
              <input value={f.name} onChange={set("name")} autoComplete="name" placeholder="Ada Lovelace" maxLength={40} required />
            </label>
          )}
          <label className="field">Email
            <input type="email" value={f.email} onChange={set("email")} autoComplete="email" placeholder="you@example.com" required />
          </label>
          <label className="field">Password
            <span className="input-wrap">
              <input type={show ? "text" : "password"} value={f.password} onChange={set("password")} autoComplete={tab === "in" ? "current-password" : "new-password"} placeholder={tab === "in" ? "Your password" : "At least 8 characters"} required />
              <button type="button" className="reveal" onClick={() => setShow((s) => !s)}>{show ? "Hide" : "Show"}</button>
            </span>
          </label>
          {tab === "up" && (
            <>
              <div className="meter" aria-live="polite">
                <div className="bars">{[1, 2, 3, 4].map((n) => <i key={n} className={sc >= n ? `on s${sc}` : ""} />)}</div>
                <span>{f.password ? LABELS[sc] : "Pick something memorable"}</span>
              </div>
              <label className="field">Confirm password
                <input type={show ? "text" : "password"} value={f.confirm} onChange={set("confirm")} autoComplete="new-password" placeholder="Type it once more" required />
              </label>
            </>
          )}
          {err && <p className="form-err" role="alert">{err}</p>}
          <button className="btn pri big" disabled={busy}>{busy ? "One moment…" : tab === "in" ? "Sign in →" : "Create my account →"}</button>
        </form>

        <p className="switch">
          {tab === "in" ? "New here? " : "Already have an account? "}
          <button type="button" onClick={() => switchTab(tab === "in" ? "up" : "in")}>{tab === "in" ? "Create an account" : "Sign in"}</button>
        </p>
        <p className="fine">Passwords are salted and hashed on your server. Your art never leaves your account.</p>
      </section>
    </div>
  );
}
