---
title: Game SDK reference
description: Initialize @jumby/game-sdk v1, report lifecycle events, and use optional platform features.
---

Every published game uses the engine-agnostic `@jumby/game-sdk` core. No optional module is required for publishing.

## Imports and initialization

```ts
import jumby from "@jumby/game-sdk";
// The named export { jumby } is the same singleton as the default export.

const session = await jumby.initialize({ gameId: "your-game-id" });
console.log(jumby.mode, session.gameId);
```

Import `{ Jumby }` and call `new Jumby()` if you need a separate instance. The package supports ESM and CommonJS. Without a bundler, copy `dist/jumby-sdk.global.js` from the package and load it as a classic script. `window.JumbySDK` is the singleton and also exposes named exports such as `window.JumbySDK.Jumby`. Use one instance per game frame.

`initialize({ gameId, shellOrigin?, timeoutMs?, save? }): Promise<SessionContext>` requires a nonblank game ID. In production use the platform-assigned ID, not the slug. The default `shellOrigin` is `https://jumby.gg`; override it only with an exact trusted HTTP(S) origin (including any port, no trailing slash). The handshake and ordinary request timeout defaults to 5,000 ms.

A top-level game initializes in `"standalone"` mode with session ID `local:<gameId>` and no shell capabilities. An iframe must complete the [v1 handshake](/iframe-bridge/): failure rejects initialization rather than falling back. You can retry a failed handshake. After success, `mode`, `gameId`, `session`, `capabilities`, and `hasCapability(method)` expose the established context. `dispose()` removes the listener and scroll lock, rejects pending work, and clears the session. Use a new instance after disposal.

## Lifecycle and shell callbacks

Await initialization before reporting lifecycle. Use the following methods or pass the corresponding event to `report(event)`.

| Method | Event | Valid transition |
| --- | --- | --- |
| `ready()` | `game.ready` | loading → ready |
| `start()` | `game.start` | ready → running |
| `pause()` | `game.pause` | running → paused |
| `resume()` | `game.resume` | paused → running |
| `over()` | `game.over` | running or paused → over |
| `restart()` | `game.restart` | over → running |
| `error({ code, message })` | `game.error` with an `error` object | SDK state unchanged; the shell shows its error state. |

Invalid transitions and consecutive duplicate run lifecycle reports (including errors) throw `JumbyError` with code `INVALID_LIFECYCLE`. Call `ready()` to hand off from the shell splash to the first usable game screen, then `start()` when play begins. `restart()` starts the next run directly.

Register your engine callbacks with `on(type, listener)`, which returns an unsubscribe function. The SDK does not expose separate `onPause`, `onResume`, or `onAudioMute` methods:

```ts
jumby.on("game.pause", onPause);
jumby.on("game.resume", onResume);
jumby.on("game.audioMute", ({ muted }) => onAudioMute(muted));
```

Register before initialization to receive the initial mute state if the shell is already muted. Apply shell controls to the engine without reporting them back. Shell controls do not change the outgoing lifecycle state, and pause/resume listeners also receive local game reports. In shell mode the SDK automatically prevents default Space, Arrow, and wheel scrolling inside the frame. It preserves interactive-field key behavior and Ctrl+wheel zoom.

See [Loading screens & splash](/loading-and-splash/) for progress updates and early handoff to a custom loader.

### Mobile play

On mobile, the public game page gives the stage a full-bleed, flexible viewport with compact shell controls rather than a fixed-aspect card. The shell hides the normal pause button; a resume control can still appear if the shell is already paused. Handle pause, resume, and mute events even when the pause button is hidden, including during rewarded ads.

Size the game to the iframe viewport, not the outer browser or a fixed desktop resolution. Include a viewport meta tag (for example, `width=device-width, initial-scale=1, viewport-fit=cover`), and respond to resize and orientation changes. Provide touch or pointer controls without requiring a keyboard, hover, or fullscreen. Keep essential controls away from edges and system gestures: the shell accounts for safe areas around the stage and controls, and your frame can use `env(safe-area-inset-*)` where available plus its own padding for the HUD. Disable scrolling or gestures only on interactive gameplay surfaces that need it; test on a narrow portrait screen and in landscape.

## Optional features

Optional bridge methods fail open when not advertised or when unavailable, including timeout and send failures. Invalid inputs, authorization errors, and other service failures can still reject. The low-level `request(method, params, { onStart?, timeoutMs? }?)` follows the [bridge contract](/iframe-bridge/#capability-methods) and rejects if the capability is missing. `use({ create(sdk) { … } })` constructs a custom module against the same instance.

- [Saves & economy](/saves-and-economy/) — versioned storage, currencies, items, and upgrades.
- [Leaderboards](/leaderboards/) — submit scores and render rankings in your game.
- [Rewarded ads](/rewarded-ads/) — request shell-owned ads and handle completion.
- [Multiplayer](/multiplayer/) — join rooms, invite players, and synchronize game state using `jumby.multiplayer` in an SDK build with multiplayer support.

### Analytics

`jumby.analytics` methods return `Promise<void>` and no-op if `analytics.track` is unavailable. Optional properties are JSON-valued fields. Do not send personal data.

| Method | Event |
| --- | --- |
| `track(name, properties?)` | Your event name. |
| `levelStart(level, properties?)` | `level_start` |
| `levelComplete(level, properties?)` | `level_complete` |
| `levelFail(level, properties?)` | `level_fail` |
| `currencyChange(currency, delta, properties?)` | `currency_change` |
| `itemUsed(itemId, properties?)` | `item_used` |

`level` is a string or number, `currency` and `itemId` are strings, and `delta` is a number. The helpers set their standard fields even if `properties` includes the same keys.

### Player identity

`jumby.player.login(): Promise<boolean>` opens shell-owned sign-in when needed and supported. It returns false on cancellation or unavailability, and true immediately if the session already has a profile. Successful new sign-in reloads the game so it can initialize with signed-in capabilities. Do not collect credentials inside the game.

`jumby.player.getProfile(): Promise<PlayerProfile | null>` returns only `{ playerId, displayName, avatarUrl }`, or null for guests. `avatarUrl` may be null. The opaque `playerId` is scoped to the game and is not an account ID, email address, or login token. Do not use it to correlate users across games.

### Sharing

`jumby.share.createUrl(params?: Record<string, string>): Promise<string | null>` creates a public game-page link with the supplied query parameters. `jumby.share.getParam(name: string): Promise<string | null>` reads from the shell page, not the iframe URL. Standalone mode uses the local page URL; an embed without the feature returns null. The shell accepts up to 20 parameters, names of 1–64 letters, digits, underscores, dots, or hyphens, and values up to 256 characters. Treat parameters as untrusted and never put secrets in share URLs.
