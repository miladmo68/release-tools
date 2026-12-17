![Fieldnote care notebook on desktop](public/screenshots/desktop.png)

# Fieldnote

**[Live Demo](https://miladmo68.github.io/fieldnote-pet-care/)** · **[Source](https://github.com/miladmo68/fieldnote-pet-care)**

![Next.js](https://img.shields.io/badge/Next.js-16-382B42) ![TypeScript](https://img.shields.io/badge/TypeScript-5.8-382B42) ![React](https://img.shields.io/badge/React-19-E6ADB5)

Fieldnote is a private, browser-based care notebook for building a calm daily rhythm with a companion animal. Its editorial layout pairs a dated timeline with flexible care prompts and a place to remember small observations.

**Demo note:** Juniper, Fig, their care records and all schedules are fictional. Editorial animal photography is credited in [ATTRIBUTIONS.md](ATTRIBUTIONS.md). This is not a veterinary record, diagnosis or booking service.

![Fieldnote on a phone](public/screenshots/mobile.png)

## Features

- Plan meal, movement, play, rest and grooming moments for either companion.
- Find an open time near a preferred hour; prevent overlaps and out-of-range schedules.
- Edit, move, complete and remove moments with clear validation feedback.
- Move between dated pages and explore a seven-day strip that counts only saved care records.
- Keep a private notebook, record a day feeling and revisit recent saved pages.
- Copy a rhythm into tomorrow without carrying completed marks, a day feeling or private notes.
- Download a day as JSON, restore a matching file or return to its example plan.
- Use the complete experience by keyboard or touch at desktop and phone widths, with reduced-motion support.

![Fieldnote editorial cover](public/screenshots/cover.png)

## Technology

Next.js App Router, React, TypeScript, custom CSS, localStorage and self-hosted DM Serif Display / Plus Jakarta Sans fonts. The site exports to static HTML for GitHub Pages; it has no server or paid dependency. Data stays in the current browser unless downloaded by the visitor.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Run `npm run validate` for lint, type checking, domain tests and a static production build. `npm run qa:browser` exercises the built export in Chromium and writes desktop/phone screenshots.

## Deploy

Set `GITHUB_PAGES=true` and run `npm run build`. Publish the generated `out/` directory on GitHub Pages. The repository workflow deploys from `main`.
