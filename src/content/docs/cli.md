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
| `jumby dev` | Start the game dev server and v1 shell emulator. Use `--no-shell` for standalone mode. |
| `jumby validate` | Inspect SDK wiring, project configuration, entry point, assets, output, and file limits. It does not exercise the v1 handshake. |
| `jumby build` | Produce the configured production browser build. |
| `jumby publish` | Validate, build, and upload a release as an authenticated creator. This is the only publishing entry point in v1. |

## Scaffold options

- The default scaffold is minimal Vite and TypeScript, with no rendering engine selected.
- For non-interactive use, `jumby init` supports `--yes` and `--name`.
- `--template` accepts `minimal`, `react`, `phaser`, and `pixi`. The default scaffold uses the v1 SDK singleton, lifecycle methods, and shell event handlers.

## Test and validate v1

- The local emulator supports the v1 handshake, lifecycle, pause/resume/mute, and simulated feature responses. Verify the hosted player's [loading](/loading-and-splash/#loading-screens), [ad](/rewarded-ads/#ads-api), and [mobile](/game-sdk/#mobile-play) behavior separately.
- Run `jumby build` before `jumby validate` when checking production output. Use `jumby validate --skip-build-check` for an early source/config check, `--strict` to treat warnings as errors, or `--json` for a structured report.
- CLI builds with [splash theme support](/loading-and-splash/#splash-theme) validate the optional `splash` object in `jumby.config.json` and sync it to the game during `jumby publish`.
- The source scan recognizes v1 calls such as `jumby.ready()` and the namespaced shell events. A passing scan does not exercise the bridge.
- Use `jumby publish --dry-run` to build, validate, and package without uploading.

See the [Quickstart](/quickstart/) for the end-to-end sequence and the [publishing requirements](/publishing/) for the checks to run before shipping.
