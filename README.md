# Jumby developer docs

Static documentation for [docs.jumby.gg](https://docs.jumby.gg), built with Astro Starlight.

## Develop locally

Use Node.js 24 (with nvm, run `nvm install` and `nvm use`), then:

```sh
npm ci
npm run dev
```

Edit the plain Markdown files in [`src/content/docs/`](src/content/docs/). Use YAML front matter for page titles and descriptions, and keep guide content in Markdown rather than MDX so the hosted MCP `get_sdk_documentation` tool can read the source directly. **Copy Markdown** copies the verbatim source at `/markdown/<filename>.md`. Find individual pages in `/llms.txt` or read all guides in `/llms-full.txt`.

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
