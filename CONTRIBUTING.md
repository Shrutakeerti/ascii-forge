# Contributing to ASCII Forge

Thanks for wanting to help! ASCII Forge is a small, friendly project, and every kind of contribution is welcome: bug reports, ideas, docs, new character sets, new scenes, code.

## The quickest ways to help

| I want to... | Do this |
| --- | --- |
| Report a bug | [Open a bug report](../../issues/new?template=bug_report.yml). Tell us your device and browser. |
| Suggest a feature | [Open a feature request](../../issues/new?template=feature_request.yml). |
| Ask a question or show off your art | Use [Discussions](../../discussions). |
| Write some code | Pick a [good first issue](../../issues?q=is%3Aopen+is%3Aissue+label%3A%22good+first+issue%22). |

If an issue interests you, comment "I'll take this" so nobody else duplicates the work. No need to wait for permission on small fixes.

## Set up in 2 minutes

You need Node.js 20 or newer.

```bash
# 1. Fork the repo on GitHub, then:
git clone https://github.com/<your-username>/ascii-forge.git
cd ascii-forge
npm install
npm run dev
```

The app opens at <http://localhost:5173>. You don't need a database or any environment variables locally, because data is kept in a `data/` folder.

Before you open a pull request, run:

```bash
npm run typecheck
npm run build
```

Both must pass. GitHub runs the same two checks on every pull request.

## Where things live

| Path | What's in it |
| --- | --- |
| `src/lib/convert.ts` | The conversion engine, plus the character sets (`RAMPS`) and palettes (`PALETTES`). |
| `src/lib/scenes.ts` | The animated demo scenes. |
| `src/lib/sources.ts` | Text banners and demo sources. |
| `src/pages/Studio.tsx` | The Studio screen and its controls. |
| `src/components/` | Canvas rendering, the draw pad, the sign-in form. |
| `server/app.ts` | The Express API (auth, sessions, creations). |
| `server/db.ts` | Storage: JSON files locally, Upstash Redis in production. |
| `shared/schema.ts` | Zod schemas shared by client and server. |

## Easy first contributions

These are each a small change in one file, and the app picks them up automatically.

**Add a character set.** Add one line to `RAMPS` in `src/lib/convert.ts`, with characters ordered from darkest to lightest (the first one is usually a space):

```ts
Hex: " 0123456789ABCDEF",
```

It shows up in the Studio dropdown by itself.

**Add a palette.** In `src/lib/convert.ts`, add the name to the `PaletteName` type and an entry to `PALETTES` with a label, a background colour, a text colour and a swatch.

**Add a demo scene.** In `src/lib/scenes.ts`, write a function that takes `(u, v, t)` (position from 0 to 1, and time in seconds) and returns an `[r, g, b]` colour. Then add it to the `SCENES` object. Look at the existing scenes for patterns.

You don't need to change the server for any of these. Saved creations store the ramp and palette as plain strings.

## Making a pull request

1. Create a branch: `git checkout -b add-hex-charset`
2. Make your change. Keep it focused on one thing.
3. Run `npm run typecheck` and `npm run build`.
4. Commit with a clear message, for example `Add Hex character set`.
5. Push and open a pull request. Fill in the template, and add a screenshot or GIF if you changed how something looks.

A good pull request is small, does one thing, and explains why. Big changes are welcome too, but please open an issue first so we can agree on the approach before you spend your time.

## Code style

- TypeScript in strict mode. Please avoid `any`.
- Match the style of the surrounding code.
- Validate anything that comes from a request with a Zod schema in `shared/schema.ts`.
- Keep the conversion engine on the client. Images, video and webcam frames are never uploaded, and that privacy promise matters.

## Reporting security problems

Please don't open a public issue. See [SECURITY.md](SECURITY.md).

## Be kind

This project follows a short [Code of Conduct](CODE_OF_CONDUCT.md). Everyone is learning, so be patient and generous.

## License

By contributing, you agree that your contributions will be licensed under the project's [MIT License](LICENSE).
