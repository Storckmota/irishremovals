# Irish Removals — Website Redesign

Modern editorial redesign of [irishremovals.ie](https://irishremovals.ie/), combining warm stone surfaces, committed Irish emerald accents, kinetic condensed typography, 9 bespoke editorial WebP photographs, interactive service showcase, live packaging storefront & cart, room-by-room volume estimator, and Firebase Auth + Firestore persistence deployed on Google Cloud Run.

## Project Structure

- `index.html` — Semantic markup for all 12 editorial sections plus Quote/Survey/Booking and Packaging Cart drawers
- `styles.css` — Custom CSS design system, responsive desktop/mobile layouts, and motion curves
- `src/app.js` — Client interactivity, Firebase Auth (Google Sign-In on save), and owner-scoped Firestore real-time sync
- `dist/app.bundle.js` — Minified browser bundle built via `bun run build`
- `server.js` — Zero-dependency Node.js HTTP server for Cloud Run (`PORT` / `K_SERVICE` aware)
- `assets/` — 9 optimized editorial WebP photographs
- `firestore.rules` & `firebase-blueprint.json` — Least-privilege owner-scoped Firestore Security Rules and schema blueprint
- `DESIGN.md` — Color, typography, and motion documentation

## Local Development

```bash
bun install   # or npm install
bun run build
npm start
```
