---
title: CLI commands
description: Install @jumby/cli from source and use it to initialize, run, validate, build, and publish games.
---

```sh
git clone https://github.com/Jumby-Games/jumby-sdk
(cd jumby-sdk && npx -y pnpm@9 install --frozen-lockfile && npx -y pnpm@9 build)
git clone https://github.com/Jumby-Games/jumby-cli
(cd jumby-cli && npm ci && npm run build && npm link)
jumby init my-game --yes --sdk-path ./jumby-sdk/packages/game-sdk
```

| Topic | Contract |
| --- | --- |
| Install | The CLI requires Node.js 20 or later. `@jumby/cli` and `@jumby/game-sdk` are not on npm yet: build both from source as above and pass `--sdk-path` (or set `JUMBY_SDK_PATH`) to `jumby init`. |
| Working directory | Run project commands from the project's root directory. |
| Command | Purpose |
| --- | --- |
| `jumby login` | Sign in to Jumby for authenticated operations. |
| `jumby logout` | Sign out of the CLI. |
| `jumby whoami` | Check which account the CLI is using. |
| `jumby init my-game` | Create a game project with the SDK and Jumby configuration. |
| `jumby init` | Add Jumby configuration and the SDK to an existing project without touching its game code. |
| `jumby dev` | Start the game dev server and v1 shell emulator. Use `--no-shell` for standalone mode. |
| `jumby validate` | Inspect SDK wiring, project configuration, entry point, assets, output, and file limits. It does not exercise the v1 handshake. |
| `jumby build` | Produce the configured production browser build. |
| `jumby publish` | Validate, build, and upload a release as an authenticated creator. For plain HTML and JavaScript without a build step, see [MCP publishing](/mcp/#publish-plain-html-and-javascript). |

## Scaffold options

- The default scaffold is minimal Vite and TypeScript, with no rendering engine selected.
- For non-interactive use, `jumby init` supports `--yes` and `--name`.
- `--template` accepts `minimal`, `react`, `phaser`, `pixi`, `three`, and `multiplayer`. The default scaffold uses the v1 SDK singleton, lifecycle methods, and shell event handlers.

## Test and validate v1

- The local emulator supports the v1 handshake, lifecycle, pause/resume/mute, and simulated feature responses. Verify hosted loading, ads, and mobile behavior separately.
- Run `jumby build` before `jumby validate` when checking production output. Use `jumby validate --skip-build-check` for an early source/config check, `--strict` to treat warnings as errors, or `--json` for a structured report.
- CLI builds with [splash theme support](/loading-and-splash/#splash-theme) validate the optional `splash` object in `jumby.config.json` and sync it to the game during `jumby publish`.
- The source scan recognizes v1 calls such as `jumby.ready()` and the namespaced shell events. A passing scan does not exercise the bridge.
- Use `jumby publish --dry-run` to build, validate, and package without uploading.

## Release requirements

| Item | Requirement |
| --- | --- |
| Manifest | `schemaVersion: 1`, `name`, `slug`, `engine`, `entry`, `sdk: { package, version }`, `build: { command, output }`; add assigned `gameId` for production. |
| Build | Valid HTML inside output; bundle required assets with release-relative paths. Use SDK v1 and the assigned ID, not the slug. |
| Cover | JPEG, PNG or WebP; max 5 MiB; square recommended, not required. |
| Listing | Description up to 1,000 characters; up to 10 tags of 24 characters each. |
| Upload | Signed R2 artifact URLs with ZIP fallback; dry run does not upload. |
| Release | Immutable; status includes `uploaded`, `validating`, `published`. No server-side container validation dependency. |

## Progression validation

| Topic | Contract |
| --- | --- |
| `progression` | Optional top-level field in `jumby.config.json` in CLI builds with progression support. Accepted values are `"none"` and `"levels"`; omitting the field leaves the check off, like `"none"`. |
| `SDK_LEVELS_MISSING` | `jumby validate` reports an error if `"progression": "levels"` is set and its static scan finds no recognized `jumby.levels` method call in `src/` or the configured build output. |

## Splash configuration

| Topic | Contract |
| --- | --- |
| Metadata | Add top-level `splash` in `jumby.config.json` with a [supporting CLI build](https://github.com/Jumby-Games/jumby-cli/pull/3). Validation checks it; publishing syncs it, except on dry runs. Omitting it leaves the theme unchanged. |
| Studio | Studio manages the game's listing metadata but does not have a splash theme editor. To set the theme without publishing a build, an authenticated creator can send the same `splash` object directly to `PATCH /v1/games/:id` on `api.jumby.gg`, replacing `:id` with the game's ID. |

Use this shape in the API request body or merge it into your project config:

```json
{
  "splash": {
    "mode": "platform",
    "backgroundColor": "#171429",
    "accentColor": "#d4f45e",
    "showCover": true
  }
}
```

| Field | Behavior |
| --- | --- |
| `mode` | `"platform"` (default) shows the title, art or initial, and progress indicator. `"custom"` shows a plain background with a delayed spinner and still shows an error if loading fails. Use [early ready handoff](/loading-and-splash/#loading-screens) to reveal your game's loader. |
| `backgroundColor` | Optional six-digit hex color (`#RRGGBB`); defaults to a color derived from the game's slug. |
| `accentColor` | Optional six-digit hex color for the platform progress bar. |
| `showCover` | Defaults to `true`. Set to `false` to omit the cover from the platform splash, without removing it from the listing. The custom placeholder does not use cover art. |

| Topic | Contract |
| --- | --- |
| Validation | All four fields are optional; unknown fields are rejected. To reset the saved theme to the platform defaults, send `"splash": null` in an API request. |
| CLI config | The CLI config accepts an object, not `null`; update or remove that object before publishing again if you want to keep the reset. |

**Next step:** [Connect and publish a game](/publishing/).
