---
title: CLI commands
description: Install @jumby/cli and use it to initialize, run, validate, build, and publish games.
---

```sh
npm install -g @jumby/cli
```

The CLI requires Node.js 20 or later. The install command applies when the package is available from your registry; see [jumby-cli](https://github.com/Jumby-Games/jumby-cli) for the source. Run project commands from the project's root directory.

| Command | Purpose |
| --- | --- |
| `jumby login` | Sign in to Jumby for authenticated operations. |
| `jumby logout` | Sign out of the CLI. |
| `jumby whoami` | Check which account the CLI is using. |
| `jumby init my-game` | Create a game project with the SDK and Jumby configuration. |
| `jumby init` | Add Jumby configuration and the SDK to an existing project without touching its game code. |
| `jumby dev --no-shell` | Start the game dev server. Open its URL directly for v1 SDK standalone mode. |
| `jumby validate` | Inspect SDK wiring, project configuration, entry point, assets, output, and file limits. It does not exercise the v1 handshake. |
| `jumby build` | Produce the configured production browser build. |
| `jumby publish` | Validate, build, and upload a release as an authenticated creator. This is the only publishing entry point in v1. |

## Scaffold options

- The default scaffold is minimal Vite and TypeScript, with no rendering engine selected.
- For non-interactive use, `jumby init` supports `--yes` and `--name`.
- `--template` accepts `minimal`, `react`, `phaser`, and `pixi`. Use `--skip-install` to update the dependency and generated config to SDK v1 before installing. Replace generated `jumby.lifecycle.*` calls with the [v1 lifecycle API](/game-sdk/#lifecycle-and-shell-callbacks).

## Test and validate v1

- Plain `jumby dev` also starts a legacy local shell. Use `--no-shell` for v1 standalone development and a v1-compatible player shell for embedded testing.
- Run `jumby build` before `jumby validate` when checking production output. Use `jumby validate --skip-build-check` for an early source/config check, `--strict` to treat warnings as errors, or `--json` for a structured report.
- The current validator may warn about missing lifecycle when a game only uses v1 shorthand calls such as `jumby.ready()`. Its source scan recognizes explicit event names such as `game.ready` in `jumby.report({ type: "game.ready" })`; do not use obsolete `jumby.lifecycle` calls to satisfy the scan.
- Use `jumby publish --dry-run` to build, validate, and package without uploading.

See the [Quickstart](/quickstart/) for the end-to-end sequence and the [publishing requirements](/publishing/) for the checks to run before shipping.
