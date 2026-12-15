# Jumby developer docs

Static documentation for [jumby-docs.spryntworks-support.workers.dev](https://jumby-docs.spryntworks-support.workers.dev), built with Astro Starlight.

## Develop locally

Use Node.js 24 (with nvm, run `nvm install` and `nvm use`), then:

```sh
npm ci
npm run dev
```

Edit the docs in [`src/content/docs/`](src/content/docs/) and use YAML front matter for titles and descriptions. Use Markdown by default; the prompt and stack tabs use MDX and export as plain Markdown with labeled code blocks. **Copy page** copies `/markdown/<filename>.md`. Find individual pages in `/llms.txt` or read all guides in `/llms-full.txt`.

## Build and verify

```sh
npm run build
npm test
npm run preview
```

The build writes to `dist/`. The smoke tests verify required pages, their copy targets, the full-text export, and that every raw Markdown export matches its source file. GitHub Actions runs the build and tests on pull requests and pushes to `main`.

## Deploy to Cloudflare Workers

The [Wrangler config](wrangler.jsonc) serves `dist/` as static assets for the `jumby-docs` Worker. No server adapter is required. With `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` set in your environment, run:

```sh
npm ci
npm run build
npm test
npm run deploy
```

Wrangler prints the deployment URL. The target is [jumby-docs.spryntworks-support.workers.dev](https://jumby-docs.spryntworks-support.workers.dev). Deployment is manual; CI does not deploy.
