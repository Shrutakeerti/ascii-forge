# ASCII Forge

An all-in-one ASCII art studio with accounts. React + TypeScript + Vite on the front, Node + Express + Zod on the back.

Turn images, video, your webcam, words and hand-drawn doodles into live character art, then keep your favourites in a private gallery.

## Run it
```bash
npm install
npm run dev        # client http://localhost:5173, API http://localhost:3001
```
Open the client URL. You land on **Sign in / Create account**, and after that on the **Home** page.

## Production
```bash
npm run build && npm start   # client and API both on http://localhost:3001
```
Set `SESSION_SECRET` (any long random string) in production so sessions survive restarts and deploys. If you serve over HTTPS also set `COOKIE_SECURE=1`. Without `SESSION_SECRET` a secret is generated once and kept in `data/secret.txt`.

## What's inside
- **Accounts**: sign up, sign in, sign out, rename, delete account. Passwords are salted and hashed with scrypt, sessions are signed HttpOnly cookies, sign-in is rate limited.
- **Home**: greeting, live ASCII hero, your stats, one-click tool cards, recent creations, a daily prompt and tips.
- **Studio**: Demo scenes (Starry Night, Aurora, Ocean Sunset, Galaxy, Matrix, Fire, Plasma), Image, Video, live Camera (with freeze), Text banners (5 fonts), and a Draw pad (pen, eraser, flood fill, undo, mirror symmetry). 8 character sets plus your own, 8 palettes, contrast and brightness, invert and mirror. Copy, export `.txt` and `.png`, fullscreen, drag and drop files anywhere.
- **Gallery**: coloured thumbnails, search, filters, sort, favourites, full-size viewer, copy, download, delete.
- **Profile**: dark and light theme, account management.

## Layout
- `src/pages/` AuthPage, Home, Studio, Gallery, Profile.
- `src/components/` AsciiCanvas, AsciiBackdrop, DrawPad.
- `src/lib/` `convert.ts` (image to ASCII engine), `scenes.ts` (procedural scenes), `sources.ts`.
- `server/index.ts` REST API. Auth: `POST /api/auth/signup|signin|signout`, `GET|PATCH|DELETE /api/auth/me`. Creations (signed-in only, scoped to you): `GET|POST /api/creations`, `PATCH|DELETE /api/creations/:id`. Data lives in `data/users.json` and `data/creations.json`.
- `shared/schema.ts` Zod schemas used by the server and typed by the client.

Note: creations saved with the previous version (no accounts) are not shown, because every creation now belongs to a user.

## Deploying to Vercel

The whole app (client and API) runs on Vercel. The API runs as a serverless function from `api/index.ts`.

1. Push the repo to GitHub and import it in Vercel (preset: Vite).
2. In the project, open **Storage**, add **Upstash Redis** from the Marketplace and connect it to the project. This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN` for you.
3. Under **Settings > Environment Variables**, add `SESSION_SECRET` with a long random value (for example the output of `openssl rand -hex 32`).
4. Redeploy.

Locally nothing changes: with no Redis variables set, data is kept in `data/*.json`.
