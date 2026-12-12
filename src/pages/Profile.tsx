import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { Modal, fmtDate, useToast, type Theme } from "../ui";
import type { Creation } from "../../shared/schema";

export default function Profile({ theme, setTheme }: { theme: Theme; setTheme: (t: Theme) => void }) {
  const { user, rename, signOut, deleteAccount } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user!.name);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<Creation[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [typed, setTyped] = useState("");
  useEffect(() => { api.list().then(setItems).catch(() => undefined); }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await rename(name); toast("Profile updated"); } catch (x) { toast((x as Error).message, "err"); } finally { setBusy(false); }
  };
  const wipe = async () => { try { await deleteAccount(); } catch (x) { toast((x as Error).message, "err"); } };

  const u = user!;
  return (
    <div className="wrap profile">
      <div className="sec-h"><h2>Your profile</h2><p>Manage your account and how Forge looks.</p></div>
      <div className="duo even">
        <section className="glass card-pad">
          <div className="who"><div className="avatar big">{u.name[0]?.toUpperCase()}</div><div><h3>{u.name}</h3><p className="hint">{u.email}</p><p className="hint">Member since {fmtDate(u.createdAt)}</p></div></div>
          <form onSubmit={save}>
            <label className="field">Display name<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
            <button className="btn pri" disabled={busy || name.trim() === u.name || name.trim().length < 2}>{busy ? "Saving…" : "Save changes"}</button>
          </form>
        </section>
        <section className="glass card-pad">
          <h3>Appearance</h3>
          <div className="seg">
            <button className={theme === "dark" ? "on" : ""} onClick={() => setTheme("dark")}>☾ Dark</button>
            <button className={theme === "light" ? "on" : ""} onClick={() => setTheme("light")}>☀ Light</button>
          </div>
          <h3 className="gap">Your numbers</h3>
          <p className="hint">{items.length} creations · {items.filter((c) => c.favorite).length} favourites</p>
          <h3 className="gap">Session</h3>
          <button className="btn" onClick={() => void signOut()}>Sign out</button>
        </section>
      </div>
      <section className="glass card-pad danger-zone">
        <div><h3>Delete account</h3><p className="hint">Permanently removes your account and every saved creation. This cannot be undone.</p></div>
        <button className="btn danger" onClick={() => setConfirm(true)}>Delete account</button>
      </section>
      {confirm && (
        <Modal title="Delete your account?" onClose={() => setConfirm(false)}>
          <p className="sub">Type <b>DELETE</b> to confirm. All your creations will be erased.</p>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus aria-label="Type DELETE" />
          <div className="modal-actions"><button className="btn" onClick={() => setConfirm(false)}>Cancel</button><button className="btn danger" disabled={typed !== "DELETE"} onClick={wipe}>Delete forever</button></div>
        </Modal>
      )}
    </div>
  );
}
