---
title: Game SDK reference
description: Initialize @jumby/game-sdk, integrate the game lifecycle, and distinguish v1 core from optional modules.
---

The `@jumby/game-sdk` package is required for publication. Its core is engine-agnostic and versioned, with backward compatibility within supported major versions. Every game uses the core; optional modules are not publishing requirements.

## Installation

New CLI scaffolds already include the SDK. To add it to an existing project without scaffolding:

```sh
npm install @jumby/game-sdk
```

## Initialization

```ts
import { Jumby } from "@jumby/game-sdk";

const jumby = new Jumby();

await jumby.initialize({
  gameId: "game_123",
});
```

Replace the example `gameId` with the ID assigned to your game. `initialize` establishes the runtime context with the player shell. It checks runtime availability, validates game context and SDK compatibility, and establishes permitted session context and available capabilities. Handle initialization errors rather than continuing as if Jumby features were available.

## Lifecycle

Integrate the following standard events at the corresponding points in your game loop. These are lifecycle event names, not a wire-format or method signature.

| Event | When it applies |
| --- | --- |
| `game.ready` | The game has loaded and is ready for the player. |
| `game.start` | Gameplay starts. |
| `game.pause` | Gameplay pauses. |
| `game.resume` | Gameplay resumes after a pause. |
| `game.over` | The current game or run ends. |
| `game.restart` | The game restarts. |
| `game.error` | The game encounters a runtime error. |

Test the handshake and lifecycle in a compatible runtime. A package dependency or source check alone is not proof of working integration. See the [iframe bridge contract](/iframe-bridge/) for the runtime boundary.

## Optional modules

The v1 baseline is initialization, game identity, runtime communication, lifecycle events, and compatibility checks. The optional capabilities below are planned beyond the v1 core; don't rely on them for a v1 game. Use capability detection when integrating any optional feature.

| Module | Example API from the specification | Purpose |
| --- | --- | --- |
| Analytics | `jumby.analytics.track("level_completed", { level: 5, score: 1200 })` | Record gameplay events attributed to the current session. |
| Advertising | `await jumby.ads.showRewarded()` | Request a Jumby-managed rewarded ad. Grant a reward only when the result indicates completion. |
| Saves | `await jumby.save.set("high_score", 1200)`, `await jumby.save.get("high_score")` | Read and write authorized, per-game and per-player JSON-compatible saves. |
| Player identity | `await jumby.player.getProfile()` | Read only the player information the platform permits. |

Achievements, leaderboards, and multiplayer are future modules.
