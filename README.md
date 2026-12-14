# ChrisExpert

A lightweight, static portfolio built with [Astro](https://astro.build/).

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

The production site is generated in `dist/`. GitHub Actions builds and deploys the site to GitHub Pages whenever changes are pushed to `main`.

## Project structure

- `src/pages/index.astro` — homepage and page styles
- `public/favicon.svg` — site icon
- `astro.config.mjs` — Astro and GitHub Pages configuration
- `.github/workflows/deploy.yml` — build and deployment workflow
