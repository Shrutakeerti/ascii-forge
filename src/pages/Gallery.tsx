import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { Modal, download, fmtDate, useToast, type View } from "../ui";
import { SOURCES, type Creation, type Source } from "../../shared/schema";

type Sort = "new" | "old" | "name";

export default function Gallery({ go }: { go: (v: View, m?: Source) => void }) {
  const toast = useToast();
  const [items, setItems] = useState<Creation[] | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"All" | "Favourites" | Source>("All");
  const [sort, setSort] = useState<Sort>("new");
  const [open, setOpen] = useState<Creation | null>(null);
  const [del, setDel] = useState<Creation | null>(null);

  useEffect(() => { api.list().then(setItems).catch((e: Error) => { setError(e.message); setItems([]); }); }, []);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = (items ?? []).filter((c) => (filter === "All" || (filter === "Favourites" ? c.favorite : c.source === filter)) && (!s || c.title.toLowerCase().includes(s)));
    return list.sort((a, b) => sort === "name" ? a.title.localeCompare(b.title) : sort === "old" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
  }, [items, q, filter, sort]);

  const patch = (next: Creation) => { setItems((p) => p!.map((x) => (x.id === next.id ? next : x))); setOpen((o) => (o?.id === next.id ? next : o)); };
  const fav = async (c: Creation) => { try { patch(await api.patch(c.id, { favorite: !c.favorite })); } catch (e) { toast((e as Error).message, "err"); } };
  const copy = (c: Creation) => navigator.clipboard.writeText(c.text).then(() => toast("Copied to clipboard"), () => toast("Copy blocked by the browser", "err"));
  const txt = (c: Creation) => download(new Blob([c.text], { type: "text/plain" }), `${c.title.replace(/[^\w-]+/g, "_")}.txt`);
  const png = (c: Creation) => { if (!c.thumb) return; const a = document.createElement("a"); a.href = c.thumb; a.download = `${c.title.replace(/[^\w-]+/g, "_")}.jpg`; a.click(); };
  const remove = async () => {
    if (!del) return;
    try { await api.remove(del.id); setItems((p) => p!.filter((x) => x.id !== del.id)); setOpen(null); toast("Deleted"); } catch (e) { toast((e as Error).message, "err"); }
    setDel(null);
  };

  const chips: ("All" | "Favourites" | Source)[] = ["All", "Favourites", ...SOURCES];
  const art = (c: Creation) => (c.thumb ? <img src={c.thumb} alt={c.title} loading="lazy" /> : <pre>{c.text}</pre>);

  return (
    <div className="wrap gallery">
      <div className="sec-h row-h"><div><h2>Your gallery</h2><p>{items ? `${items.length} saved ${items.length === 1 ? "creation" : "creations"}` : "Loading…"}</p></div><button className="btn pri" onClick={() => go("studio", "Demo")}>+ New creation</button></div>

      <div className="toolbar glass">
        <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name…" aria-label="Search" />
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="name">Name A-Z</option></select>
        <div className="chips full">{chips.map((c) => <button key={c} className={"chip" + (filter === c ? " on" : "")} onClick={() => setFilter(c)}>{c === "Favourites" ? "♥ Favourites" : c}</button>)}</div>
      </div>

      {error && <p className="form-err">Could not load your gallery: {error}</p>}
      {items === null && <div className="cards">{[0, 1, 2, 3, 4, 5].map((n) => <div key={n} className="skel tall" />)}</div>}
      {items && !items.length && !error && (
        <div className="empty glass"><pre>{"  /\\_/\\\n ( o.o )  so empty\n  > ^ <"}</pre><p>Nothing saved yet. Make something and press <b>Save</b> in the studio.</p><button className="btn pri" onClick={() => go("studio", "Demo")}>Open the studio</button></div>
      )}
      {!!items?.length && !shown.length && <p className="hint center">No creations match your filters.</p>}

      <div className="cards">
        {shown.map((c) => (
          <article key={c.id} className="gcard glass">
            <button className="art" onClick={() => setOpen(c)} aria-label={`Open ${c.title}`}>{art(c)}</button>
            <footer>
              <div className="meta"><b title={c.title}>{c.title}</b><span>{c.source} · {fmtDate(c.createdAt)}</span></div>
              <div className="row">
                <button className={"icon-btn" + (c.favorite ? " fav" : "")} onClick={() => fav(c)} aria-label="Favourite" aria-pressed={c.favorite}>{c.favorite ? "♥" : "♡"}</button>
                <button className="icon-btn" onClick={() => copy(c)} aria-label="Copy text" title="Copy text">⧉</button>
                <button className="icon-btn" onClick={() => txt(c)} aria-label="Download text" title="Download .txt">⤓</button>
                <button className="icon-btn" onClick={() => setDel(c)} aria-label="Delete" title="Delete">🗑</button>
              </div>
            </footer>
          </article>
        ))}
      </div>

      {open && (
        <Modal title={open.title} onClose={() => setOpen(null)} wide>
          <div className="viewer">{open.thumb ? <img src={open.thumb} alt={open.title} /> : <pre>{open.text}</pre>}</div>
          <p className="hint">{open.source} · {open.ramp} · {open.color} · {fmtDate(open.createdAt)}</p>
          <div className="modal-actions wrap-actions">
            <button className="btn" onClick={() => fav(open)}>{open.favorite ? "♥ Favourited" : "♡ Favourite"}</button>
            <button className="btn" onClick={() => copy(open)}>Copy text</button>
            <button className="btn" onClick={() => txt(open)}>.txt</button>
            {open.thumb && <button className="btn" onClick={() => png(open)}>Image</button>}
            <button className="btn danger" onClick={() => setDel(open)}>Delete</button>
          </div>
        </Modal>
      )}
      {del && (
        <Modal title="Delete this creation?" onClose={() => setDel(null)}>
          <p className="sub">"{del.title}" will be removed permanently.</p>
          <div className="modal-actions"><button className="btn" onClick={() => setDel(null)}>Keep it</button><button className="btn danger" onClick={remove}>Delete</button></div>
        </Modal>
      )}
    </div>
  );
}
