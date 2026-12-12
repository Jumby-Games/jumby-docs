---
title: CLI commands
description: Install @jumby/cli and use it to initialize, run, validate, build, and publish games.
---

```sh
npm install -g @jumby/cli
```

Run project commands from the project's root directory.

| Command | Purpose |
| --- | --- |
| `jumby login` | Sign in to Jumby for authenticated operations. |
| `jumby logout` | Sign out of the CLI. |
| `jumby whoami` | Check which account the CLI is using. |
| `jumby init my-game` | Create a game project with the SDK and Jumby configuration. |
| `jumby init` | Add Jumby configuration and the SDK to an existing project without touching its game code. |
| `jumby dev` | Start local development with a compatible runtime for SDK testing. |
| `jumby validate` | Check SDK integration, project configuration, entry point, assets, output, supported runtime features, and file limits. |
| `jumby build` | Produce the configured production browser build. |
| `jumby publish` | Validate, build, and upload a release as an authenticated creator. This is the only publishing entry point in v1. |

## Scaffold options

- The default scaffold is minimal Vite and TypeScript, with no rendering engine selected.
- For non-interactive use, `jumby init` supports `--yes` and `--name`.
- `--template` selects a template where available. React, Phaser, and PixiJS template options are planned; the default scaffold does not require them.

See the [Quickstart](/quickstart/) for the end-to-end sequence and the [publishing requirements](/publishing/) for the checks to run before shipping.
