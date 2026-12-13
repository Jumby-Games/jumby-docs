---
title: Quickstart
description: Scaffold a Jumby game, test it locally, and publish with the CLI.
---

## 1. Install the CLI and scaffold a game

Use [Node.js 20 or later and npm](https://nodejs.org/). When the CLI package is available from your registry, install it with `npm install -g @jumby/cli`. For an unreleased checkout, see the [CLI source repository](https://github.com/Jumby-Games/jumby-cli). Then scaffold the game:

```sh
jumby init my-game
cd my-game
```

The default template is Vite and TypeScript with no rendering engine. The current CLI scaffolds the v1 SDK and the main lifecycle calls. Use an SDK build that includes the loading hooks if you want to report progress.

For an existing project, run `jumby init` from its root and wire up the SDK calls in your game. Initialize once and report lifecycle from your engine's own loading and gameplay callbacks:

```ts
import { jumby } from "@jumby/game-sdk";

// A local ID works standalone. Use the platform-assigned ID in production.
await jumby.initialize({ gameId: "my-game" });

// Run when the game can be played:
jumby.report({ type: "game.ready" });
// Run when the player starts:
jumby.report({ type: "game.start" });
```

You can also call `jumby.ready()` and `jumby.start()`. Register your engine's pause, resume, and mute callbacks as shown in the [SDK reference](/game-sdk/#lifecycle-and-shell-callbacks). For larger builds, [report loading progress or hand off early to your own loader](/loading-and-splash/#loading-screens).

## 2. Run and validate

```sh
jumby dev
```

Open the local shell URL printed by the CLI to exercise the [v1 bridge](/iframe-bridge/) and shell controls. Use `jumby dev --no-shell` and open the game URL directly to test standalone play. Check splash, ads, and [mobile layout](/game-sdk/#mobile-play) in the actual player shell; the emulator is not a substitute for those checks. Then build and validate from the project root:

```sh
jumby build
jumby validate
```

Address any errors about the SDK, configuration, entry point, or assets before publishing. See the [publishing checklist](/publishing/).

## 3. Sign in and publish

Create the game in [Studio](/publishing/#studio-and-game-metadata), add a square cover and listing details, and copy the connection fields into your local config. Pass the assigned game ID to the SDK instead of the example slug above before publishing.

```sh
jumby login
jumby publish
```

Publishing runs validation and creates the production build for upload. Once the release is published, use its public game URL to play and share it. Use Studio to review build history and publishing status.

Using a coding agent? Give it the [Jumby Agent Skills](/agent-skills/) for the local workflow and connect [Jumby MCP](/mcp/) for platform lookups.
