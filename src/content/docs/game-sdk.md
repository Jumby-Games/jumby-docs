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

### Loading screens

After initialization, call `loadingStart()` to start an optional loading cycle, `loadingProgress(progress: number)` to report progress, and `loadingFinished()` to end the cycle. Progress is a finite number from 0 to 1 inclusive, not a percentage. Progress may be reported repeatedly; progress and finish require an active cycle, and you cannot start another until the active cycle ends.

Loading is independent of the run lifecycle. While the default platform splash is visible, valid progress updates move its progress bar forward; finishing fills the bar but does not remove the splash. Only `ready()` hands off to the game. For a platform loader, load the essentials, finish loading, then call `ready()`. Optional assets can load later. The shell also supports a [custom splash mode](/publishing/#splash-theme) that lets your own loader take over early.

For a custom loader, put its initial markup and critical CSS inline in `index.html`; don't wait for a large script, font, or image to show a usable loading screen. After mounting the loader, give the browser a frame to paint it before calling `ready()`. Two nested `requestAnimationFrame` callbacks put the handoff after an intervening frame opportunity:

```ts
await jumby.initialize({ gameId });
jumby.loadingStart();
await new Promise<void>((resolve) => {
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
});
jumby.ready(); // Reveal the game's loader, not an empty frame.
// Continue loading and update your own progress UI.
// Call jumby.loadingFinished() when loading ends.
// Call jumby.start() when play actually begins.
```

After the handoff, update and remove your own loader; the platform splash does not return for later loading cycles. Call `ready()` only once per session.

### Mobile play

On mobile, the public game page gives the stage a full-bleed, flexible viewport with compact shell controls rather than a fixed-aspect card. The shell hides the normal pause button; a resume control can still appear if the shell is already paused. Handle pause, resume, and mute events even when the pause button is hidden, including during rewarded ads.

Size the game to the iframe viewport, not the outer browser or a fixed desktop resolution. Include a viewport meta tag (for example, `width=device-width, initial-scale=1, viewport-fit=cover`), and respond to resize and orientation changes. Provide touch or pointer controls without requiring a keyboard, hover, or fullscreen. Keep essential controls away from edges and system gestures: the shell accounts for safe areas around the stage and controls, and your frame can use `env(safe-area-inset-*)` where available plus its own padding for the HUD. Disable scrolling or gestures only on interactive gameplay surfaces that need it; test on a narrow portrait screen and in landscape.

## Optional features

Optional bridge methods fail open when not advertised or when unavailable, including timeout and send failures. Invalid inputs, authorization errors, and other service failures can still reject. The low-level `request(method, params, { onStart?, timeoutMs? }?)` follows the [bridge contract](/iframe-bridge/#capability-methods) and rejects if the capability is missing. `use({ create(sdk) { … } })` constructs a custom module against the same instance.

### Saves

| Method | Returns |
| --- | --- |
| `jumby.save.get(key: string)` | `Promise<JsonValue \| undefined>`; missing keys return `undefined`. |
| `jumby.save.set(key: string, value: JsonValue)` | `Promise<void>` |
| `jumby.save.delete(key: string)` | `Promise<void>` |
| `jumby.save.getAll()` | `Promise<Record<string, JsonValue>>` |

Saves are explicit; the SDK does not patch localStorage or IndexedDB. Use 1–80 letters, digits, underscores, dots, or hyphens for cloud-save keys. Pass `save: { schemaVersion, migrate }` to `initialize` (version defaults to 1). On `get` and `getAll`, `migrate(value, fromVersion, toVersion)` can return a new JSON value or a promise of one. The SDK migrates older entries and persists the result before returning. Do not call the save API inside the migration callback.

The SDK caps each serialized value at **1 MB (1,000,000 gzip bytes)**. The backend also caps the sum of compressed value sizes at 1 MB per signed-in player and game. Postgres stores entries in `player_game_saves`, keyed by `(user_id, game_id, key)`, with `value` (`jsonb`), `schema_version`, `size_bytes` (gzip bytes), and `updated_at`.

Cloud storage requires all four save capabilities. Otherwise, or if the server explicitly reports saves unavailable before any remote operation succeeds, the SDK uses game/player-scoped localStorage. It falls back to memory if storage is blocked or full, including in the opaque production iframe for guests. Local data is not automatically uploaded or merged after sign-in. Once cloud storage is active, failures propagate rather than silently switching stores.

### Economy

`jumby.economy.getState(): Promise<EconomyState>` and `jumby.economy.setState(state): Promise<void>` read and write `{ currencies, items, upgrades }`, each a map of IDs to nonnegative safe integers. Extra JSON fields are preserved. The state lives under the reserved `_jumby_economy` save key.

- `changeCurrency(currency: string, delta: number): Promise<number>` applies an integer delta and returns the new balance.
- `purchaseItem({ itemId, currency, price, quantity? }): Promise<boolean>` defaults to quantity 1. It returns `false` for insufficient funds; otherwise it writes the debit and item grant together. The helper emits `currency_change` and, on purchase, `item_purchased` on a best-effort basis.

This helper manages game save data, not real-money purchases, an authoritative economy, or transactions across tabs or devices.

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

### Ads

- `jumby.ads.isAvailable(kind?: "commercial" | "rewarded"): boolean` checks advertised capabilities, not ad inventory.
- `jumby.ads.showCommercial({ onStart }?): Promise<{ completed: boolean }>` requests a midroll.
- `jumby.ads.showRewarded({ placement, onStart }?): Promise<{ completed: boolean }>` requests a rewarded ad. Grant the reward only when `completed` is true.

`placement` is an optional string (the current house ad does not use it); `onStart` is an optional `() => void` callback invoked once when the shell acknowledges the start. Offer a rewarded ad as a player choice during play or on the game-over screen:

```ts
const { completed } = await jumby.ads.showRewarded();
if (completed) grantReward();
```

The current shell shows a five-second house ad for rewarded requests in the running or game-over phase. It pauses and mutes gameplay as needed, blocks interaction with the game during the overlay, and restores play and audio as appropriate when it closes. The countdown awards completion; skipping, an overlapping ad, or an unavailable feature returns `completed: false`. Grant a reward only for a completed result. The 60-second cooldown applies to **commercial** requests, which require the running phase. A commercial request can show a Jumby promo when no commercial provider is available, without marking it complete. **Never include AdSense or other ad-network code in a game build.**

### Player identity

`jumby.player.login(): Promise<boolean>` opens shell-owned sign-in when needed and supported. It returns false on cancellation or unavailability, and true immediately if the session already has a profile. Successful new sign-in reloads the game so it can initialize with signed-in capabilities. Do not collect credentials inside the game.

`jumby.player.getProfile(): Promise<PlayerProfile | null>` returns only `{ playerId, displayName, avatarUrl }`, or null for guests. `avatarUrl` may be null. The opaque `playerId` is scoped to the game and is not an account ID, email address, or login token. Do not use it to correlate users across games.

### Sharing

`jumby.share.createUrl(params?: Record<string, string>): Promise<string | null>` creates a public game-page link with the supplied query parameters. `jumby.share.getParam(name: string): Promise<string | null>` reads from the shell page, not the iframe URL. Standalone mode uses the local page URL; an embed without the feature returns null. The shell accepts up to 20 parameters, names of 1–64 letters, digits, underscores, dots, or hyphens, and values up to 256 characters. Treat parameters as untrusted and never put secrets in share URLs.

### Leaderboards

Leaderboards are headless: the shell does not show a leaderboard sidebar. Fetch scores with `jumby.leaderboards.getTopScores("high_scores")` and render them in your own menu, HUD, or game-over screen. Handle empty results and keep the game playable for guests who cannot submit scores.

| `jumby.leaderboards` method | Result when available | Unavailable |
| --- | --- | --- |
| `submitScore(leaderboardId, score, periodKey?)` | `true` if accepted; the backend keeps the player's best score. | `false` |
| `getTopScores(leaderboardId, { periodKey, limit }?)` | Array of `{ rank, score, player }` entries, highest score first. | `[]` |
| `getPlayerRank(leaderboardId, periodKey?)` | The player's entry, or `null` if unranked. | `null` |

Top scores are available to guests; submission and player rank require sign-in and the corresponding capabilities. Entries contain the privacy-safe player profile. `leaderboardId` and `periodKey` are strings, and `score` and `limit` are numbers. A board ID uses the same character and length rules as a cloud-save key. The default limit is 10 (maximum 100), and scores must be finite with magnitude at most `1e12`.

Postgres groups boards by game, board ID, and `period_key`. Omit `periodKey` for `"all"`, or pass `"daily"` or `"weekly"` for the active UTC day or Monday-start week. Read a dated bucket with `daily:YYYY-MM-DD` or `weekly:YYYY-MM-DD` (the UTC Monday date). Writes only accept all-time or the current daily/weekly bucket.
