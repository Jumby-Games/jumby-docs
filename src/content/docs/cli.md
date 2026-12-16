---
title: CLI commands
description: Install @jumby/cli from source and use it to initialize, run, validate, build, and publish games.
---

```sh
git clone https://github.com/Jumby-Games/jumby-cli
(cd jumby-cli && npm ci && npm run build && npm link)
jumby init my-game --yes --name "My Game"
```

| Topic | Contract |
| --- | --- |
| Install | The CLI requires Node.js 20 or later and is built from source. Only opt-in templates that use npm imports need a local SDK package. |
| Working directory | Run project commands from the project's root directory. |
| Command | Purpose |
| --- | --- |
| `jumby login` | Sign in to Jumby for authenticated operations. |
| `jumby logout` | Sign out of the CLI. |
| `jumby whoami` | Check which account the CLI is using. |
| `jumby init my-game` | Scaffold plain HTML and JavaScript in `game/` with the hosted SDK and no game dependencies or build step. |
| `jumby init` | Add Jumby configuration and the SDK to an existing project without touching its game code. |
| `jumby dev` | Start the game dev server and the Jumby Playtest stage. Use `--no-shell` for standalone mode. |
| `jumby validate` | Inspect SDK wiring, project configuration, entry point, assets, output, and file limits. It does not exercise the v1 handshake. |
| `jumby build` | Run the configured build command when there is one; for a static game, check the existing output files. |
| `jumby publish` | If needed, create the game and write its `gameId` to `jumby.config.json` before building. The CLI updates the static scaffold's `game/jumby-game-id.js` before upload, then prints the play URL. |

## Agent skills

Discover and read the same 12 bundled skills as MCP's `list_skills` and `read_skill`. No login or game project is required.

```sh
jumby skills list [--json]
jumby skills read <slug> [file...] [--json]
jumby skills read jumby-game-validation player-funnel.md
```

Read prints the skill Markdown and any referenced files you request by path. Both commands accept `--json` for structured output and `--api-url <url>` to override the API URL.

See [Agent Skills](/agent-skills/) for the catalog and MCP equivalents.

## Scaffold options

- The default scaffold loads the hosted `jumby-sdk.global.js` as `window.JumbySDK`; there is no SDK clone or package install. Start with the [Orb Dash reference](/llms.txt) and keep `game/jumby-game-id.js` so the CLI can update the ID.
- For non-interactive use, `jumby init` supports `--yes` and `--name`.
- Opt into Vite and TypeScript with `--template minimal`, `react`, `phaser`, `pixi`, `three`, or `multiplayer`. These templates set `"resolveJsonModule": true` and import `jumby.config.json` to read `gameId`. While the SDK is not on npm, [build it from source](https://github.com/Jumby-Games/jumby-sdk) and pass `--sdk-path` (or set `JUMBY_SDK_PATH`) for these templates only.

## Test and validate v1

- `jumby dev` opens the game-first **Jumby Playtest** stage with a slim top pill bar (Desktop/Mobile viewport, Mute, Pause, Reset Save) and a **Playtest notes** box with **Copy Notes** for pasting feedback to an AI agent.
- Adaptive controls (Level Picker + Play Level + Unlock All, Grant Currency, and Open 2nd Tab) appear only when the game reports levels, an economy, or multiplayer.
- Ad toggles, player sign-in, Open Game, and the SDK v1 bridge event log live in a collapsed **Inspector** drawer opened by the green/red health dot.
- The local stage advertises the `"playtest"` capability ([SDK PR #8](https://github.com/Jumby-Games/jumby-sdk/pull/8)) and supports the v1 handshake, lifecycle, pause/resume/mute, and simulated feature responses; older SDKs fall back to clearing saves and reloading on Reset Save. Verify hosted loading, ads, and mobile behavior separately.
- Run `jumby validate --strict` directly for static games. For a project with a build command, run `jumby build` first to check production output. Use `--skip-build-check` for an early source/config check or `--json` for a structured report.
- CLI builds with [splash theme support](/loading-and-splash/#splash-theme) validate the optional `splash` object in `jumby.config.json` and sync it to the game during `jumby publish`.
- The source scan recognizes v1 calls such as `jumby.ready()` and the namespaced shell events. A passing scan does not exercise the bridge.
- Use `jumby publish --dry-run` to build, validate, and package without uploading.

## Release requirements

| Item | Requirement |
| --- | --- |
| Manifest | `schemaVersion: 1`, `name`, `slug`, `engine`, `entry`, `sdk: { package, version }`, `build: { command, output }`. For the default static scaffold, `build.command` is `null` and `build.output` is `"game"`. |
| Release files | Valid HTML inside the configured output directory; include required assets with release-relative paths. Use SDK v1 and the assigned game ID, not the slug. |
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
| Studio | Studio manages the game's listing metadata but does not have a splash theme editor. To set the theme without publishing a build, an authenticated creator can send the same `splash` object directly to `PATCH /v1/games/:id` on `api.jumby.games`, replacing `:id` with the game's ID. |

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
