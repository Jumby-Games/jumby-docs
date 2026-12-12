# Jumby developer docs

Static documentation for [docs.jumby.gg](https://docs.jumby.gg), built with Astro Starlight.

## Develop locally

Use Node.js 24 (with nvm, run `nvm install` and `nvm use`), then:

```sh
npm ci
npm run dev
```

Edit the plain Markdown files in [`src/content/docs/`](src/content/docs/). Use YAML front matter for page titles and descriptions, and keep guide content in Markdown rather than MDX so the hosted MCP `get_sdk_documentation` tool can read the source directly. The build also serves verbatim copies at `/markdown/<filename>.md` and indexes them in `/llms.txt`.

## Build and verify

```sh
npm run build
npm test
npm run preview
```

The build writes to `dist/`. The smoke tests verify the required pages render and the generated Markdown exports match their source files. GitHub Actions runs the build and tests on pull requests and pushes to `main`.

## Deploy to Cloudflare Pages

Connect this repository to a Cloudflare Pages project with these settings:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | Repository root |
| Build command | `npm ci && npm run build` |
| Build output directory | `dist` |
| Build environment variable | `NODE_VERSION=24` |
| Build environment variable | `SKIP_DEPENDENCY_INSTALL=true` |

Add `docs.jumby.gg` as the production custom domain in Pages. No Astro server adapter or Pages Functions are required.
