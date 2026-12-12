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

Invalid transitions and consecutive duplicate reports (including errors) throw `JumbyError` with code `INVALID_LIFECYCLE`. Call `ready()` once the game can be played, then `start()` when play begins. `restart()` starts the next run directly.

Register your engine callbacks with `on(type, listener)`, which returns an unsubscribe function. The SDK does not expose separate `onPause`, `onResume`, or `onAudioMute` methods:

```ts
jumby.on("game.pause", onPause);
jumby.on("game.resume", onResume);
jumby.on("game.audioMute", ({ muted }) => onAudioMute(muted));
```

Register before initialization to receive the initial mute state if the shell is already muted. Apply shell controls to the engine without reporting them back. Shell controls do not change the outgoing lifecycle state, and pause/resume listeners also receive local game reports. In shell mode the SDK automatically prevents default Space, Arrow, and wheel scrolling inside the frame. It preserves interactive-field key behavior and Ctrl+wheel zoom.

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

`placement` is an optional string; `onStart` is an optional `() => void` callback. It runs once after the shell confirms the ad began. The shell pauses and resumes the game around a break. It accepts requests only while the game is running, with one active break and a shared 60-second cooldown between attempts. An unavailable ad returns `{ completed: false }`; when no ad provider is present a commercial request can show a Jumby promo without marking it complete. **Never include AdSense or other ad networks in a game build.** The player shell owns the AdSense H5 Games Ads integration.

### Player identity

`jumby.player.login(): Promise<boolean>` opens shell-owned sign-in when needed and supported. It returns false on cancellation or unavailability, and true immediately if the session already has a profile. Successful new sign-in reloads the game so it can initialize with signed-in capabilities. Do not collect credentials inside the game.

`jumby.player.getProfile(): Promise<PlayerProfile | null>` returns only `{ playerId, displayName, avatarUrl }`, or null for guests. `avatarUrl` may be null. The opaque `playerId` is scoped to the game and is not an account ID, email address, or login token. Do not use it to correlate users across games.

### Sharing

`jumby.share.createUrl(params?: Record<string, string>): Promise<string | null>` creates a public game-page link with the supplied query parameters. `jumby.share.getParam(name: string): Promise<string | null>` reads from the shell page, not the iframe URL. Standalone mode uses the local page URL; an embed without the feature returns null. The shell accepts up to 20 parameters, names of 1–64 letters, digits, underscores, dots, or hyphens, and values up to 256 characters. Treat parameters as untrusted and never put secrets in share URLs.

### Leaderboards

| `jumby.leaderboards` method | Result when available | Unavailable |
| --- | --- | --- |
| `submitScore(leaderboardId, score, periodKey?)` | `true` if accepted; the backend keeps the player's best score. | `false` |
| `getTopScores(leaderboardId, { periodKey, limit }?)` | Array of `{ rank, score, player }` entries, highest score first. | `[]` |
| `getPlayerRank(leaderboardId, periodKey?)` | The player's entry, or `null` if unranked. | `null` |

Top scores are available to guests; submission and player rank require sign-in and the corresponding capabilities. Entries contain the privacy-safe player profile. `leaderboardId` and `periodKey` are strings, and `score` and `limit` are numbers. A board ID uses the same character and length rules as a cloud-save key. The default limit is 10 (maximum 100), and scores must be finite with magnitude at most `1e12`.

Postgres groups boards by game, board ID, and `period_key`. Omit `periodKey` for `"all"`, or pass `"daily"` or `"weekly"` for the active UTC day or Monday-start week. Read a dated bucket with `daily:YYYY-MM-DD` or `weekly:YYYY-MM-DD` (the UTC Monday date). Writes only accept all-time or the current daily/weekly bucket.
