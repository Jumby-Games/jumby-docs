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

## Commands and flags

Use `jumby --help`, `jumby --version`, or `jumby <command> --help`. Project commands use the current directory unless `init` is given a directory.

| Command | Purpose | Options |
| --- | --- | --- |
| `jumby login` | Approve a device code in Studio, or sign in non-interactively with a creator token. | `--token <token>`, `--api-url <url>`, `--no-verify` (skip remote token verification), `--json` |
| `jumby logout` | Remove stored credentials; environment tokens remain active. | `--json` |
| `jumby whoami` | Check which account the CLI is using. | `--api-url <url>`, `--offline` (do not call the API), `--json` |
| `jumby init [directory]` | Scaffold a new game or add Jumby configuration to an existing project. | `--name <name>`, `--slug <slug>`, `--template <name>`, `--sdk-path <path>`, `-y, --yes`, `--skip-install`, `--force` (allow overwrite), `--package-manager <npm\|pnpm\|yarn\|bun>`, `--json` |
| `jumby dev` | Start the game dev server and Jumby Playtest. | `-p, --port <port>` (5173), `--shell-port <port>` (4173), `--host <host>` (127.0.0.1), `--no-shell` (standalone) |
| `jumby validate` | Check config, SDK wiring, entry point, assets, and output; does not exercise the handshake. | `--strict` (warnings are errors), `--skip-build-check`, `--json` |
| `jumby build` | Run the configured build or check existing static output. | `--validate`, `--json` |
| `jumby publish` | Build, validate, and upload a release. Creates the game if needed and writes the UUID to the config. | `--api-url <url>`, `--version <semver>` (local result label), `--skip-build`, `--dry-run`, `--draft` (stop at `validating`, not a shareable playtest), `--archive`, `--strict`, `--json` |
| `jumby unpublish [gameId]` | Remove a game from public availability without deleting it. | `--game-id <id>`, `--api-url <url>` |
| `jumby delete [gameId]` | Permanently delete a game. | `--game-id <id>`, `--api-url <url>`, `-y, --yes` (skip confirmation) |

`unpublish` and `delete` resolve the game ID from `--game-id`, the positional argument, or the project config, in that order.

## Credentials and environment

- For CI, set `JUMBY_TOKEN` (or `JUMBY_API_KEY`). Environment tokens take precedence over stored credentials.
- The API URL is resolved from `--api-url`, `JUMBY_API_URL`, the stored credentials, or `https://api.jumby.games`, in that order.
- The credential file is `credentials.json` inside `JUMBY_CONFIG_DIR` if set, otherwise `$XDG_CONFIG_HOME/jumby` or `~/.config/jumby`. Keep tokens out of source, logs, and release files.

### Get a token for CI

1. On a trusted machine, run `jumby login` as an approved creator. Open the URL printed by the CLI, enter the device code, and approve access in Studio.
2. Transfer the `token` field from the local credentials file directly into your CI provider's secret store as `JUMBY_TOKEN`. Use a separate `JUMBY_CONFIG_DIR` for this login if you want to keep the CI session separate from your normal login.
3. Expose the secret only to the authenticated job and run `jumby whoami` to verify the account before publishing. Set `JUMBY_API_URL` as well if you signed in against a non-default environment.

If the token expires or is exposed, log in again and replace the secret. To revoke the old session, run `jumby logout` from the local config directory environment that stored it.

## Agent skills

Discover and read the same bundled skills as MCP's `list_skills` and `read_skill`. No login or game project is required.

```sh
jumby skills list --json
jumby skills read <slug> [file...] [--json]
jumby skills read jumby-game-validation player-funnel.md
```

Read prints the skill Markdown and any referenced files you request by path. Use `--json` to see the API's structured output, including each skill's `category` and `tags`.

Both commands accept `--api-url <url>` to override the API URL.

See [Agent Skills](/agent-skills/) for the catalog and MCP equivalents.

## Scaffold options

- The default scaffold loads the hosted `jumby-sdk.global.js` as `window.JumbySDK`; there is no SDK clone or package install. Start with the [Pulse Break reference](/llms.txt) and keep `game/jumby-game-id.js` so the CLI can update the ID.
- For non-interactive use, `jumby init` supports `--yes` and `--name`.
- Opt into Vite and TypeScript with `--template minimal`, `react`, `phaser`, `pixi`, `three`, or `multiplayer`. These templates set `"resolveJsonModule": true` and import `jumby.config.json` to read `gameId`. While the SDK is not on npm, [build it from source](https://github.com/Jumby-Games/jumby-sdk) and pass `--sdk-path` (or set `JUMBY_SDK_PATH`) for these templates only.

## Test and validate v1

- `jumby dev` opens the game-first **Jumby Playtest** stage with a slim top pill bar (Desktop/Mobile viewport, Mute, Pause, Reset Save) and a **Playtest notes** box with **Copy Notes** for pasting feedback to an AI agent.
- Adaptive controls (Level Picker + Play Level + Unlock All, Grant Currency, and Open 2nd Tab) appear only when the game reports levels, an economy, or multiplayer.
- Ad toggles, player sign-in, Open Game, and the SDK v1 bridge event log live in a collapsed **Inspector** drawer opened by the green/red health dot.
- The local stage advertises the `"playtest"` capability and supports the v1 handshake, lifecycle, pause/resume/mute, and simulated feature responses; older SDKs fall back to clearing saves and reloading on Reset Save. Verify hosted loading, ads, and mobile behavior separately.
- Run `jumby validate --strict` directly for static games. For a project with a build command, run `jumby build` first to check production output. Use `--skip-build-check` for an early source/config check or `--json` for a structured report.
- CLI builds with [splash theme support](/loading-and-splash/#splash-theme) validate the optional `splash` object in `jumby.config.json` and sync it to the game during `jumby publish`.
- A passing source scan does not exercise the bridge or guarantee that [MCP will accept a minified build](/troubleshooting/#keep-sdk-calls-in-an-unminified-file). See [troubleshooting](/troubleshooting/) for validation codes.
- Use `jumby publish --dry-run` to build, validate, and package without uploading.

## Release requirements

| Item | Requirement |
| --- | --- |
| Manifest | Required: `schemaVersion: 1`, `name`, `slug`, `sdk: { package, version }`, and `build: { command, output }`. Set `engine` and `entry` explicitly; they default to `"custom"` and `"dist/index.html"`. For the static scaffold, use `build.command: null`, `build.output: "game"`, and `entry: "game/index.html"`. |
| Release files | Valid HTML inside the configured output directory; include required assets with release-relative paths. Use SDK v1 and the assigned game ID, not the slug. |
| Cover | JPEG, PNG or WebP; max 5 MiB; square recommended, not required. |
| Listing | Description up to 1,000 characters; up to 10 tags of 24 characters each. |
| Limits | See [build size and file limits](/publishing/#build-size-and-file-limits) for the differences between local validation, per-file uploads, and MCP. |
| Upload | Use individual artifacts for hosted play. The CLI can fall back to ZIP, but a registered ZIP is not served by the hosted player. Dry runs do not sign in, create a game, or upload. |
| Release | See [Build states and uploads](/publishing/#build-states-and-uploads). |

## Progression validation

| Topic | Contract |
| --- | --- |
| `progression` | Optional top-level field in `jumby.config.json`. Accepted values are `"none"` and `"levels"`; omitting the field leaves the check off, like `"none"`. |
| `SDK_LEVELS_MISSING` | `jumby validate` reports an error if `"progression": "levels"` is set and its static scan finds no recognized `jumby.levels` method call in `src/` or the configured build output. |

## Splash configuration

| Topic | Contract |
| --- | --- |
| Metadata | Add top-level `splash` in `jumby.config.json`. Validation checks it; publishing syncs it, except on dry runs. Omitting it leaves the theme unchanged. |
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
