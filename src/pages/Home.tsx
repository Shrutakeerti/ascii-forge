import { useEffect, useMemo, useState } from "react";
import AsciiBackdrop from "../components/AsciiBackdrop";
import { api } from "../api";
import { fmtDate, greeting, type View } from "../ui";
import type { Creation, Source, User } from "../../shared/schema";

const TOOLS: { m: Source; art: string; title: string; text: string }[] = [
  { m: "Image", art: " ▄▀▀▀▄\n█ ◉ ◉ █\n ▀▄▄▄▀", title: "Image to ASCII", text: "Drop any photo and watch it turn into text, with 8 character sets and true colour." },
  { m: "Video", art: "┌────────┐\n│ ▶ ░▒▓█ │\n└────────┘", title: "Video to ASCII", text: "Upload a clip and watch it play back as colourful moving text." },
  { m: "Camera", art: "┌──────┐\n│ ●  ▒ │\n└─┬──┬─┘", title: "Live camera", text: "See yourself in characters in real time, fully on your device." },
  { m: "Text", art: "▄▀█ █▀ █▀▀\n█▀█ ▄█ █▄▄", title: "Text banners", text: "Type a word and get giant lettering in five different fonts." },
  { m: "Draw", art: "  /\\_/\\\n ( o.o )\n  > ^ <", title: "Hand drawing", text: "Paint on a glyph grid with fill, undo and mirror symmetry." },
  { m: "Demo", art: "░▒▓██▓▒░\n▒▓████▓▒\n░▒▓██▓▒░", title: "Live scenes", text: "Starry Night, Aurora, Ocean Sunset, Galaxy, Matrix, Fire and Plasma." },
];
const PROMPTS = [
  "Convert a portrait with the Dots set and Ink on paper.",
  "Type your name in Script and save it with the Aurora palette.",
  "Point the camera at a lamp and switch to Braille for a ghostly glow.",
  "Draw a symmetrical butterfly with Mirror symmetry on.",
  "Try the Matrix scene with Phosphor colour at 120 columns.",
  "Convert a landscape photo using Shades and increase the contrast.",
  "Make a one-word poster in Impact with Blocks and True colour.",
];
const TIPS: [string, string][] = [
  ["Drop files anywhere", "In the studio, drag an image or video onto the window to load it instantly."],
  ["More columns, more detail", "Push columns to 200-300 for photos. Lower them for chunky retro art."],
  ["Export your way", "Copy the text, download a .txt, or save a crisp PNG of the coloured render."],
];

export default function Home({ user, go }: { user: User; go: (v: View, m?: Source) => void }) {
  const [items, setItems] = useState<Creation[] | null>(null);
  useEffect(() => { api.list().then(setItems).catch(() => setItems([])); }, []);

  const stats = useMemo(() => {
    const list = items ?? [];
    const counts = new Map<string, number>();
    list.forEach((c) => counts.set(c.source, (counts.get(c.source) ?? 0) + 1));
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "None yet";
    return [
      { k: "Creations", v: String(list.length) },
      { k: "Favourites", v: String(list.filter((c) => c.favorite).length) },
      { k: "Go-to tool", v: top },
      { k: "Member since", v: fmtDate(user.createdAt) },
    ];
  }, [items, user.createdAt]);

  const prompt = PROMPTS[Math.floor(Date.now() / 86_400_000) % PROMPTS.length]!;

  return (
    <div className="home">
      <section className="hero">
        <AsciiBackdrop scene="Starry Night" cell={10} />
        <div className="hero-shade" />
        <div className="hero-in">
          <span className="pill">{greeting()}, {user.name.split(" ")[0]}</span>
          <h1 className="big">What will you<br />forge today?</h1>
          <p>Photos, video, your webcam, words and doodles, all turned into living character art. Pick a tool to begin.</p>
          <div className="cta">
            <button className="btn pri big" onClick={() => go("studio", "Demo")}>Launch the studio →</button>
            <button className="btn ghost big" onClick={() => go("gallery")}>Open my gallery</button>
          </div>
        </div>
      </section>

      <div className="wrap">
        <section className="stats">
          {stats.map((s) => <div className="stat glass" key={s.k}><span>{s.k}</span><b>{s.v}</b></div>)}
        </section>

        <div className="sec-h"><h2>Pick a tool</h2><p>Six ways to make ASCII art. Click any card to jump straight in.</p></div>
        <section className="tools">
          {TOOLS.map((t) => (
            <button key={t.m} className="tool glass" onClick={() => go("studio", t.m)}>
              <pre>{t.art}</pre>
              <h3>{t.title}</h3>
              <p>{t.text}</p>
              <span className="go">Open →</span>
            </button>
          ))}
        </section>

        <div className="sec-h row-h"><div><h2>Recent creations</h2><p>Your latest saves, ready to revisit.</p></div>{!!items?.length && <button className="btn" onClick={() => go("gallery")}>See all</button>}</div>
        {items === null ? <div className="recent">{[0, 1, 2, 3].map((n) => <div key={n} className="skel" />)}</div>
          : items.length === 0 ? (
            <div className="empty glass">
              <pre>{"  /\\_/\\\n ( -.- )  nothing here yet\n  > ^ <"}</pre>
              <p>Make something in the studio and press <b>Save</b>. It will show up here.</p>
              <button className="btn pri" onClick={() => go("studio", "Demo")}>Make your first piece</button>
            </div>
          ) : (
            <div className="recent">
              {items.slice(0, 4).map((c) => (
                <button key={c.id} className="mini glass" onClick={() => go("gallery")}>
                  {c.thumb ? <img src={c.thumb} alt={c.title} /> : <pre>{c.text}</pre>}
                  <span><b>{c.title}</b><em>{c.source}</em></span>
                </button>
              ))}
            </div>
          )}

        <section className="duo">
          <div className="prompt glass">
            <span className="tag">Today's prompt</span>
            <h3>{prompt}</h3>
            <button className="btn pri" onClick={() => go("studio", "Demo")}>Try it now</button>
          </div>
          <div className="tips glass">
            <span className="tag">Pro tips</span>
            {TIPS.map(([h, t]) => <div key={h}><b>{h}</b><p>{t}</p></div>)}
          </div>
        </section>
      </div>
    </div>
  );
}
