---
title: Quickstart
description: Scaffold a Jumby game, test it locally, and publish with the CLI.
---

## 1. Install the CLI and scaffold a game

Use [Node.js 20 or later and npm](https://nodejs.org/). When the CLI package is available from your registry, install it with `npm install -g @jumby/cli`. For an unreleased checkout, see the [CLI source repository](https://github.com/Jumby-Games/jumby-cli). Then scaffold the game:

```sh
jumby init my-game --skip-install
cd my-game
```

The default template is Vite and TypeScript with no rendering engine. The CLI's current scaffold starts with a pre-v1 SDK dependency and lifecycle calls. Before installing dependencies, update `@jumby/game-sdk` to `^1.0.0` in both `package.json` and `jumby.config.json` and update its game bootstrap. Install dependencies once the v1 SDK is available from your registry or supply a v1 build from [the SDK repository](https://github.com/Jumby-Games/jumby-sdk).

For an existing project, run `jumby init --skip-install` from its root, then add the v1 SDK and update the generated config. Initialize once and report lifecycle from your engine's own loading and gameplay callbacks:

```ts
import { jumby } from "@jumby/game-sdk";

// A local ID works standalone. Use the platform-assigned ID in production.
await jumby.initialize({ gameId: "my-game" });

// Run when the game can be played:
jumby.report({ type: "game.ready" });
// Run when the player starts:
jumby.report({ type: "game.start" });
```

You can also call `jumby.ready()` and `jumby.start()`. In the embedded build, register your engine's pause, resume, and mute callbacks as shown in the [SDK reference](/game-sdk/#lifecycle-and-shell-callbacks).

## 2. Run and validate

```sh
jumby dev --no-shell
```

Open the game dev URL directly to run in standalone mode. The current CLI emulator does not speak the [v1 bridge](/iframe-bridge/); a v1 SDK running in that iframe will not fall back to standalone. Standalone is useful for running the game and checking local saves, but test the handshake, controls, and negotiated features separately in a v1 player shell. Then build and validate from the project root:

```sh
jumby build
jumby validate
```

Address any errors about the SDK, configuration, entry point, or assets before publishing. See the [publishing checklist](/publishing/).

## 3. Sign in and publish

```sh
jumby login
jumby publish
```

Publishing runs validation and creates the production build for upload. Once the release is published, use its public game URL to play and share it. Use Studio to review build history and publishing status.

Using a coding agent? Give it the [Jumby Agent Skills](/agent-skills/) for the local workflow and connect [Jumby MCP](/mcp/) for platform lookups.
