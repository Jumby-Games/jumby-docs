# Jumby developer docs

Creator guides and references for [docs.jumby.games](https://docs.jumby.games), built with Astro Starlight.

## Develop locally

Use Node.js 24 (`nvm use` if installed with nvm).

```sh
npm ci
npm run dev
```

Edit [`src/content/docs/`](src/content/docs/) using Markdown or MDX with a title and description. When adding a page, update the sidebar, landing page, and smoke-test page list. Text exports are generated from the same content: `/markdown/<slug>.md`, `/llms.txt`, and `/llms-full.txt`.

## Build and verify

```sh
npm run build
npm test
```

The smoke tests read `dist/` and check the pages, dark theme, and text exports. CI runs the same build and tests; deployment is separate.
