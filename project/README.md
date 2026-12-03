![Axis Form training planner on desktop](public/screenshots/desktop.png)

# Axis Form

[![Live Demo](https://img.shields.io/badge/Live_Demo-Plan_your_week-3755D8)](https://miladmo68.github.io/axis-form-training/) [![Next.js](https://img.shields.io/badge/Next.js-16.4.6-202427)](https://nextjs.org/) [![TypeScript](https://img.shields.io/badge/TypeScript-5.8.2-202427)](https://www.typescriptlang.org/)

**[Live Demo](https://miladmo68.github.io/axis-form-training/)** · **[GitHub Source](https://github.com/miladmo68/axis-form-training)**

Axis Form is an editorial strength-training planner for people who want a repeatable week. Choose a goal, available equipment, session length and training frequency; the planner builds a balanced split with real movement descriptions and adjustable exercises. A private set-by-set ledger records reps and optional load, keeps progress on this device, and exports a session CSV.

Axis Form is a fictional studio. The plans and records are illustrative, not individualized coaching or real customer data. Nothing is submitted to a server.

![Axis Form training planner on a phone](public/screenshots/mobile.png)

## Features

- Build a three, four or five day week with strength or muscle-building prescriptions and 35, 50 or 65 minute sessions.
- Switch between essentials and full-gym equipment; the exercise catalog and weekly balance respond to the choice.
- Open movement notes, swap a movement for another in its muscle group, and use arrow keys to move between session tabs.
- Log each set's reps, load and completion; inspect session progress, resume after a reload, and export a labelled CSV.
- Confirm before clearing recorded work when changing the plan or swapping a logged movement.
- Responsive layouts, real licensed training-space photography, self-hosted fonts, visible focus, a skip link and reduced-motion support.

## Technology

Next.js 16 App Router, React 19, TypeScript, custom CSS, Fontsource and Playwright. The static GitHub Pages export has no database, account, paid API or runtime secret. Pure plan, storage and logging functions have unit tests; Chromium checks desktop and mobile interactions.

Photograph and font sources are documented in [ATTRIBUTIONS.md](ATTRIBUTIONS.md). The visual direction is in [DESIGN.md](DESIGN.md).

## Run locally

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Run code and browser checks:

```sh
npm run validate
GITHUB_PAGES=true npm run build
npm run qa:browser
```

The browser suite checks the static export at 1440 and 390 pixels and writes real captures to `public/screenshots/`.

## Deploy

The included GitHub Pages workflow installs the locked dependencies, validates the source, builds a static export with the `/axis-form-training` base path and deploys `out/` from the public repository's `main` branch.
