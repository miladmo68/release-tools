![Driftline Journeys desktop route composer](public/screenshots/desktop.png)

# Driftline Journeys

[Live Demo](https://miladmo68.github.io/driftline-journeys/) · [Source](https://github.com/miladmo68/driftline-journeys)

![React](https://img.shields.io/badge/React-19-172923) ![TypeScript](https://img.shields.io/badge/TypeScript-5-172923) ![Express](https://img.shields.io/badge/Express-4-172923) ![MongoDB](https://img.shields.io/badge/Mongoose-8-172923)

An editorial trip composer for exploring a fictional journey through Iceland. Arrange landscapes into a route, set nights and an optional arrival date, and see a dated timeline, straight-line map span, illustrative stay guide and pacing notes respond. The content and prices are fictional planning data. No booking, payment, reservation or actual quote is made.

![Driftline Journeys phone route composer](public/screenshots/mobile.png)

## Features

- Explore seven destination stories with eight bundled, credited Iceland photographs.
- Add, remove and reorder up to six stops; Reykjavík remains the arrival point.
- Adjust one to four nights per stop and optionally date the itinerary, including leap years.
- Review map-span estimates and pacing suggestions without confusing straight-line distance with road directions.
- Keep the route locally in the browser; export a readable trip brief or a portable JSON backup. Restore both current and legacy backup formats, with clear invalid-file feedback.
- Use keyboard-accessible controls, visible focus, live feedback and reduced-motion support on desktop and phone layouts.

## Architecture

The interface is React 19, TypeScript and Vite with self-hosted Fraunces and Space Grotesk. The domain layer contains validated route, date, backup, timeline and pacing rules. An Express API exposes destination search, route summary, dated plan and journey draft endpoints. Its repository boundary supports Mongoose models or deterministic JSON adapters.

**The public GitHub Pages demo is static:** it uses the bundled JSON catalog and browser-local route persistence. It does not connect to MongoDB or save trips to a server. The Express/Mongoose implementation is available for a separately hosted Node environment; no database is required for the public demo.

## Run locally

Requires Node.js 20 or newer. From this repository:

```sh
npm install
npm run dev
```

The Vite preview opens at `/driftline-journeys/`. To exercise the optional Express API with the JSON adapter, run `npm start` in a separate terminal. It binds to `127.0.0.1:3001` by default. Set `MONGODB_URI` only for a MongoDB environment you operate yourself.

### Optional local API

`GET /api/destinations` accepts `kind` and `search`; `GET /api/destinations/:id` returns a destination. `POST /api/routes/summary` returns the stay and map-span guide, while `POST /api/routes/plan` returns dated chapters from `{ "route": [...], "arrivalDate": "YYYY-MM-DD" }`.

`GET /api/journeys`, `POST /api/journeys`, `GET /api/journeys/:id`, `PUT /api/journeys/:id` and `DELETE /api/journeys/:id` exercise editable draft storage. With no MongoDB URI, this local API holds drafts in memory and loses them on restart; the public Pages interface instead persists the current route in the browser. The example draft API has no accounts or access control and is for local development, not a public multi-user service.

## Validate and deploy

```sh
npm run validate
npm run qa:browser
GITHUB_PAGES=true npm run build
```

`validate` runs lint, TypeScript, domain/API tests and a production build. Browser QA requires Playwright Chromium; `npx playwright install chromium` installs it in a disposable development environment. It checks desktop and phone interactions and captures the two screenshots above. The static `dist/` output is configured for the repository's GitHub Pages path.

Photos and font licenses are documented in [ATTRIBUTIONS.md](ATTRIBUTIONS.md). The intended product direction is in [DESIGN.md](DESIGN.md).
