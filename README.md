# ChrisExpert

A React single-page application (SPA) built with [React](https://react.dev/) and [Vite](https://vite.dev/), deployed on Vercel.

## Development

```sh
npm install
npm run dev
```

## Production build

```sh
npm run build
npm run preview
```

The production site is generated in `dist/`. Vercel detects Vite automatically and can deploy every push to `main`.

## Stack

- React — interactive component-based UI
- Vite — fast development server and production bundler
- CSS — responsive styling, motion and reveal effects

## Project structure

- `index.html` — SPA document shell and metadata
- `src/main.jsx` — React entry point
- `src/App.jsx` — homepage components and interactions
- `src/styles.css` — responsive design system and animations
- `public/favicon.svg` — site icon

## Vercel settings

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install --no-package-lock`
