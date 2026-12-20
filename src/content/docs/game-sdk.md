---
title: Game SDK reference
description: Initialize @jumby/game-sdk v1, report lifecycle events, and use optional platform features.
---

```ts
import jumby from "@jumby/game-sdk";
// The named export { jumby } is the same singleton as the default export.

const session = await jumby.initialize({ gameId: "your-game-id" });
console.log(jumby.mode, session.gameId);
```

## Imports and initialization

| Topic | Contract |
| --- | --- |
| Package | ESM or CommonJS; the [hosted browser bundle](https://runtime.jumby.app/sdk/v1/jumby-sdk.global.js) exposes the singleton as `window.JumbySDK` and the class as `window.JumbySDK.Jumby`. |
| Instance | Use one per frame; import `{ Jumby }` and call `new Jumby()` for a separate instance. |
| `initialize({ gameId, shellOrigin?, timeoutMs?, save?, strict?, diagnostics?, onDiagnostic? }): Promise<SessionContext>` | Use the assigned game ID in production. `shellOrigin` defaults to `https://jumby.games`; under `jumby dev`, pass the local shell's exact HTTP(S) origin, including the port and without a trailing slash. |
| `timeoutMs` | Defaults to 5,000 ms for the handshake and ordinary requests. Pass a positive 32-bit integer in milliseconds. |
| Standalone | A top-level game initializes in `"standalone"` mode with session ID `local:<gameId>` and no shell capabilities. An iframe must complete the [v1 handshake](/iframe-bridge/): failure rejects initialization rather than falling back. |
| Retry | You can retry a failed handshake. An existing connection or successful initialization rejects a second call with `ALREADY_INITIALIZED`. After success, `mode`, `gameId`, `session`, `capabilities`, and `hasCapability(method)` expose the established context. |
| Disposal | `dispose()` removes the listener and scroll lock, rejects pending work, and clears the session. Use a new instance after disposal. |

## Diagnostics and typed errors

| Initialization option | Behavior |
| --- | --- |
| `strict: true` | Rejects optional bridge calls that would otherwise fall back, and prevents switching to local saves after a shell-backed save fails. Saves still start in local storage when the shell does not grant the save capabilities. |
| `diagnostics: true` | Logs optional bridge fallbacks with `console.warn` when no callback is supplied. It does not change fallback behavior. |
| `onDiagnostic(diagnostic)` | Receives a `JumbyDiagnostic` with `method`, `code`, `message`, and `mode`. Takes precedence over console warnings and works without the `diagnostics` flag. |

The SDK and platform API share `@jumby/protocol` validation for inputs such as analytics events, saves, and leaderboard queries. Invalid inputs can reject even in standalone mode, without strict mode.

Use the exported `JumbyErrorCode` type and either `JumbyError.is(error, code?)` or `isJumbyError(error, code?)` to narrow a caught error. Omit the code to match any `JumbyError`.

```ts
import jumby, { isJumbyError } from "@jumby/game-sdk";

await jumby.initialize({ gameId, strict: true });
try {
  await jumby.leaderboards.submitScore("high-score", score);
} catch (error) {
  if (!isJumbyError(error, "UNSUPPORTED_CAPABILITY")) throw error;
  showLeaderboardUnavailable();
}
```

## Lifecycle and shell callbacks

After initialization, call these methods or pass the corresponding event to `report(event)`.

| Method | Event | Valid transition |
| --- | --- | --- |
| `ready()` | `game.ready` | loading → ready |
| `start()` | `game.start` | ready → running |
| `pause()` | `game.pause` | running → paused |
| `resume()` | `game.resume` | paused → running |
| `over()` | `game.over` | running or paused → over |
| `restart()` | `game.restart` | over → running |
| `error({ code, message })` | `game.error` with an `error` object | SDK state unchanged; the shell shows its error state. |

| Topic | Contract |
| --- | --- |
| `INVALID_LIFECYCLE` | Invalid transitions and consecutive duplicate run lifecycle reports (including errors) throw `JumbyError` with code `INVALID_LIFECYCLE`. Call `ready()` to hand off from the shell splash to the first usable game screen, then `start()` when play begins. |
| Restart | `restart()` starts the next run directly. |
| Listeners | Register your engine callbacks with `on(type, listener)`, which returns an unsubscribe function. The SDK does not expose separate `onPause`, `onResume`, or `onAudioMute` methods: |

```ts
jumby.on("game.pause", onPause);
jumby.on("game.resume", onResume);
jumby.on("game.audioMute", ({ muted }) => onAudioMute(muted));
```

| Topic | Contract |
| --- | --- |
| Initial mute | Register before initialization to receive the initial mute state if the shell is already muted. Apply shell controls to the engine without reporting them back. |
| Direction | Shell controls do not change the outgoing lifecycle state, and pause/resume listeners also receive local game reports. In shell mode the SDK automatically prevents default Space, Arrow, and wheel scrolling inside the frame. |
| Input exceptions | It preserves interactive-field key behavior and Ctrl+wheel zoom. |

### Mobile play

| Mobile stage | Shell controls |
| --- | --- |
| Full-bleed flexible viewport | Pause hidden; Resume can appear while paused. Honor pause, resume, and mute including during ads. |

## Loading events

| Method | Event | Constraints |
| --- | --- | --- |
| `loadingStart(): void` | `game.loadingStart` | After initialization; no active loading cycle. |
| `loadingProgress(progress: number): void` | `game.loadingProgress` | Active cycle; finite 0–1, repeatable. |
| `loadingFinished(): void` | `game.loadingFinished` | Active cycle; fills the bar without dismissing the splash. |

`ready()` alone dismisses the splash; call it once. Loading cycles are independent of the run lifecycle and later cycles do not restore the splash.

## Optional features

| Topic | Contract |
| --- | --- |
| Unavailable | Optional bridge methods fail open when not advertised or when unavailable, including timeout and send failures. Invalid inputs, authorization errors, and other service failures can still reject. |
| Raw request | The low-level `request(method, params, { onStart?, timeoutMs? }?)` follows the [bridge contract](/iframe-bridge/#capability-methods) and rejects if the capability is missing. `use({ create(sdk) { … } })` constructs a custom module against the same instance. |

## Analytics

The hosted shell collects gameplay and runtime metrics from your lifecycle and feature calls without custom analytics code. Use the methods below for game-specific events, not to duplicate [automatic shell telemetry](/analytics/).

| Topic | Contract |
| --- | --- |
| Analytics | `jumby.analytics` methods return `Promise<void>` and no-op if `analytics.track` is unavailable. Use JSON-valued properties without personal data. |

| Method | Event |
| --- | --- |
| `track(name, properties?)` | Your event name. |
| `levelStart(level, properties?)` | `level_start` |
| `levelComplete(level, properties?)` | `level_complete` |
| `levelFail(level, properties?)` | `level_fail` |
| `currencyChange(currency, delta, properties?)` | `currency_change` |
| `itemUsed(itemId, properties?)` | `item_used` |

| Topic | Contract |
| --- | --- |
| Analytics fields | `level` is a string or number, `currency` and `itemId` are strings, and `delta` is a number. The helpers set their standard fields even if `properties` includes the same keys. |

## Player identity

| Topic | Contract |
| --- | --- |
| Sign-in | `jumby.player.login(): Promise<boolean>` opens shell-owned sign-in when needed and supported. It returns false on cancellation or unavailability, and true immediately if the session already has a profile. Successful new sign-in reloads the game so it can initialize with signed-in capabilities. Do not collect credentials inside the game. |
| Profile | `jumby.player.getProfile(): Promise<PlayerProfile \| null>` returns only `{ playerId, displayName, avatarUrl }`, or null for guests. `avatarUrl` may be null. The opaque `playerId` is scoped to the game and is not an account ID, email address, or login token. Do not use it to correlate users across games. |

## Sharing

| Topic | Contract |
| --- | --- |
| Share link | `jumby.share.createUrl(params?: Record<string, string>): Promise<string \| null>` creates a public game-page link with the supplied query parameters. `jumby.share.getParam(name: string): Promise<string \| null>` reads from the shell page, not the iframe URL. Standalone mode uses the local page URL; an embed without the feature returns null. The shell accepts up to 20 parameters, names of 1–64 letters, digits, underscores, dots, or hyphens, and values up to 256 characters. Treat parameters as untrusted and never put secrets in share URLs. |

## Saves and economy

| Method | Returns |
| --- | --- |
| `jumby.save.get<T = JsonValue>(key: string)` | `Promise<T \| undefined>`; missing keys return `undefined`. The optional type argument does not validate stored data. |
| `jumby.save.set(key: string, value: JsonValue)` | `Promise<void>` |
| `jumby.save.delete(key: string)` | `Promise<void>` |
| `jumby.save.getAll()` | `Promise<Record<string, JsonValue>>` |

| Topic | Contract |
| --- | --- |
| Save keys | Saves are explicit; the SDK does not patch localStorage or IndexedDB. Use 1–80 letters, digits, underscores, dots, or hyphens for cloud-save keys. |
| Migration options | Pass `save: { schemaVersion, migrate }` to `initialize` (version defaults to 1). On `get` and `getAll`, `migrate(value, fromVersion, toVersion)` can return a new JSON value or a promise of one. |
| Migration timing | The SDK migrates older entries and persists the result before returning. Do not call the save API inside the migration callback. |
| Save quota | The SDK caps each serialized value at **1 MB (1,000,000 gzip bytes)**. The backend also caps the sum of compressed value sizes at 1 MB per signed-in player and game. |
| Persistence | Postgres stores entries in `player_game_saves`, keyed by `(user_id, game_id, key)`, with `value` (`jsonb`), `schema_version`, `size_bytes` (gzip bytes), and `updated_at`. |
| Cloud fallback | Without all four save capabilities, the SDK uses game/player-scoped localStorage. In non-strict mode it can also switch to localStorage if the shell reports saves unavailable before any remote operation succeeds. |
| Memory fallback | It falls back to memory if storage is blocked or full, including in the opaque production iframe for guests. Local data is not automatically uploaded or merged after sign-in. |
| Remote failures | Once cloud storage is active, failures propagate rather than silently switching stores. |

### Economy

| Topic | Contract |
| --- | --- |
| State | `jumby.economy.getState(): Promise<EconomyState>` and `jumby.economy.setState(state): Promise<void>` read and write `{ currencies, items, upgrades }`, each a map of IDs to nonnegative safe integers. Extra JSON fields are preserved. The state lives under the reserved `_jumby_economy` save key. |

- `changeCurrency(currency: string, delta: number): Promise<number>` applies an integer delta and returns the new balance.
- `purchaseItem({ itemId, currency, price, quantity? }): Promise<boolean>` defaults to quantity 1. It returns `false` for insufficient funds; otherwise it writes the debit and item grant together. The helper emits `currency_change` and, on purchase, `item_purchased` on a best-effort basis.

| Topic | Contract |
| --- | --- |
| Scope | This helper manages game save data, not real-money purchases, an authoritative economy, or transactions across tabs or devices. |

## Levels

| `jumby.levels` method | Behavior |
| --- | --- |
| `configure(options?: LevelsOptions): void` | Replaces configuration without rewriting saved progress. Available on the singleton and each `Jumby` instance. |
| `current(): Promise<string \| undefined>` | First unlocked, unfinished ID in progression order; `undefined` if none, except daily mode always returns today. |
| `get(id: string): Promise<LevelRecord>` | Reads a record, including locked levels. |
| `start(id: string): Promise<LevelRecord>` | Increments attempts before play; completed levels can replay. |
| `complete(id: string, metrics?: LevelMetrics): Promise<LevelRecord>` | Marks completion, preserves the first completion time, merges metrics, and clears the checkpoint. |
| `fail(id: string): Promise<void>` | Reports failure without changing attempts, progression, or checkpoint. |
| `unlock(id: string): Promise<boolean>` | Manual only; returns `true` only for a new grant with satisfied prerequisites. |
| `getStreak(): Promise<DailyStreak>` | Daily only; returns `{ currentStreak: number, bestStreak: number }`. |
| `saveCheckpoint(id: string, checkpoint: JsonValue): Promise<void>` | Stores JSON for a playable ID; starting again preserves it. |
| `getCheckpoint(id: string): Promise<JsonValue \| undefined>` | Returns the saved checkpoint or `undefined`. |
| `clearCheckpoint(id: string): Promise<void>` | Removes the checkpoint, if present. |
| `unlockHint(id: string, options?: LevelRewardedOptions): Promise<boolean>` | Wraps a rewarded ad; `true` lets the game reveal its hint, without persisting a hint grant. |
| `skip(id: string, options?: LevelRewardedOptions): Promise<boolean>` | A completed ad completes an unfinished playable level and clears its checkpoint, without adding attempts or metrics. |

| Option or type | Contract |
| --- | --- |
| Project progression | `jumby.config.json` can declare `"progression": "levels"` for [CLI validation](/cli/#progression-validation); it does not configure the SDK at runtime. |
| `LevelsOptions.mode`, `levels` | Discriminated options: sequential allows an omitted manifest, chapter/open/manual require one, daily forbids one. |
| `LevelDefinition` | `{ id: string, name?: string, chapter?: string, requires?: readonly string[] }`; manifest is readonly, IDs are unique and nonblank, prerequisites must be other manifest IDs. Choose a reachable order; optional `name` labels the level in Jumby Playtest. |
| `LevelsOptions.metrics` | `Readonly<Record<string, "higher" \| "lower">>`; directed metrics keep the best finite number; others keep the latest supplied JSON value. Unspecified keys keep prior values. |
| `LevelRecord` | `{ status: "locked" \| "unlocked" \| "completed", attempts: number, completedAt: string \| null, metrics?: LevelMetrics }`; the date is the first completion's ISO UTC timestamp or `null`. |
| `LevelMetrics` | `Record<string, JsonValue>`; no built-in rating or scoring schema. |
| `LevelRewardedOptions` | `{ placement?: string, onStart?: () => void }`, as in [rewarded ads](#ads). Both reward methods return `false` if the ad does not complete or configuration changes during the request; skip also returns `false` for completed levels. |

| Mode | Eligibility |
| --- | --- |
| `sequential` (default) | In a manifest, each level after the first requires its immediate predecessor. Without a manifest, positive safe integer IDs in decimal string form unlock in order. |
| `chapter` | Every level needs a chapter ID. Chapters follow first appearance; each chapter waits on every level in the preceding chapter. |
| `open` | All levels are eligible except where blocked by explicit prerequisites. |
| `manual` | Starts locked; grant access explicitly after prerequisites are completed. |
| `daily` | IDs are UTC dates (`YYYY-MM-DD`); archives are playable, future dates are not. Only first-time completions or skips of today's level count toward the streak; missing a UTC day resets the current streak, not the best. |

Manifest `requires` adds completion prerequisites in every manifest mode. Saved completions stay replayable even if prerequisites change.

| Save key | Scope |
| --- | --- |
| `_jumby_levels` | Reserved save value with internal `version: 1` and records keyed by stable ID; uses the SDK's [save storage and quota](#saves-and-economy). Do not write or migrate this key directly. |
| Persistence | Reordering, adding, or removing manifest entries does not erase saved records; updates serialize within a page, not across devices. This is client-side progression, not an authoritative server. |

| Analytics event | Trigger |
| --- | --- |
| `level_start` | Attempt recorded. |
| `level_complete` | Completion recorded or replay completed. |
| `level_fail` | Failure reported. |
| `level_unlock` | Manual access newly granted. |
| `level_hint_unlocked` | Rewarded hint earned. |
| `level_skip` | Rewarded skip completed. |

All events send `{ level, mode, attempts }`; telemetry is best-effort.

| `JumbyError.code` | Cause |
| --- | --- |
| `INVALID_LEVELS_CONFIG` | Invalid mode, manifest, prerequisite, or metric direction. |
| `UNKNOWN_LEVEL` | ID not valid in the configured mode. |
| `LEVEL_LOCKED` | Play, completion, failure, checkpoint write, or reward requested for a locked level. |
| `INVALID_LEVEL_MODE` | `unlock` outside manual mode or `getStreak` outside daily mode. |
| `INVALID_LEVEL_METRICS` | Non-JSON metrics, non-object metrics, or a nonnumeric directed metric. |
| `INVALID_LEVEL_CHECKPOINT` | Checkpoint not JSON-compatible. |
| `INVALID_LEVELS_STATE` | Invalid or unsupported saved state, or attempt count overflow. |

Save and ad errors can also propagate.

## Leaderboards

| `jumby.leaderboards` method | Result when available | Unavailable |
| --- | --- | --- |
| `submitScore(leaderboardId, score, periodKey?)` | `true` if accepted; the backend keeps the player's best score. | `false` |
| `getTopScores(leaderboardId, { periodKey, limit }?)` | Array of `{ rank, score, player }` entries, highest score first. | `[]` |
| `getPlayerRank(leaderboardId, periodKey?)` | The player's entry, or `null` if unranked. | `null` |

| Topic | Contract |
| --- | --- |
| Board access | Top scores are available to guests; submission and player rank require sign-in and the corresponding capabilities. Entries contain the privacy-safe player profile. |
| Board types | `leaderboardId` and `periodKey` are strings, and `score` and `limit` are numbers. A board ID uses the same character and length rules as a cloud-save key. |
| Score limits | The default limit is 10 (maximum 100), and scores must be finite with magnitude at most `1e12`. |

## Period buckets

| Topic | Contract |
| --- | --- |
| Period defaults | Postgres groups boards by game, board ID, and `period_key`. Omit `periodKey` for `"all"`, or pass `"daily"` or `"weekly"` for the active UTC day or Monday-start week. |
| Historical buckets | Read a dated bucket with `daily:YYYY-MM-DD` or `weekly:YYYY-MM-DD` (the UTC Monday date). Writes only accept all-time or the current daily/weekly bucket. |

## Ads

- `jumby.ads.isAvailable(kind?: "commercial" | "rewarded"): boolean` checks advertised capabilities, not ad inventory.
- `jumby.ads.showCommercial({ onStart }?): Promise<{ completed: boolean }>` requests a midroll.
- `jumby.ads.showRewarded({ placement, onStart }?): Promise<{ completed: boolean }>` requests a rewarded ad. Grant the reward only when `completed` is true.

| Topic | Contract |
| --- | --- |
| Options | `placement` is an optional string (the current house ad does not use it); `onStart` is an optional `() => void` callback invoked once when the shell acknowledges the start. |
| Rewarded availability | The current shell shows a five-second house ad for rewarded requests in the running or game-over phase. It pauses and mutes gameplay as needed, blocks interaction with the game during the overlay, and restores play and audio as appropriate when it closes. |
| Completed result | The countdown awards completion; skipping, an overlapping ad, or an unavailable feature returns `completed: false`. Grant a reward only for a completed result. |
| Commercial cooldown | The 60-second cooldown applies to **commercial** requests, which require the running phase. A commercial request can show a Jumby promo when no commercial provider is available, without marking it complete. |
| Ad networks | **Never include AdSense or other ad-network code in a game build.** |

## Multiplayer

Use a preview SDK build with multiplayer support; hosted play supports guests and signed-in players.

| Method | Return type | Behavior |
| --- | --- | --- |
| `createRoom(options?: MultiplayerCreateRoomOptions)` | `Promise<MultiplayerRoom \| null>` | Creates a room. Options: `maxPlayers?: number`, `isPublic?: boolean`, and `metadata?: MultiplayerState`. Defaults to four players and private. |
| `joinRoom(codeOrRoomId: string)` | `Promise<MultiplayerRoom \| null>` | Joins an existing room by its six-character code or room ID. |
| `quickMatch(options?: MultiplayerQuickMatchOptions)` | `Promise<MultiplayerRoom \| null>` | Joins an eligible public room or creates one immediately. Options: `maxPlayers?: number`, `mode?: string`, and `metadata?: MultiplayerState`. The hosted matchmaker filters by room size and mode when provided. Use `mode` or `metadata.mode`, not both. |
| `listRooms()` | `Promise<MultiplayerRoomListing[]>` | Lists public, unlocked rooms with space. Each listing has `{ id, code, playerCount, maxPlayers, metadata }`. Use `id` or `code` to join; `metadata` is an empty object if none was set. |

| Topic | Contract |
| --- | --- |
| State type | `MultiplayerState` is `Record<string, JsonValue>`. Missing capabilities and some bridge failures (such as timeouts) return `null` for room entry or `[]` for listings. Invalid input, room errors, and connection failures can reject. |

### Messages and state

| Topic | Contract |
| --- | --- |
| Snapshots | The connected room exposes read-only snapshots: `id`, `code`, `shareUrl`, `selfId`, `isHost`, `players`, and `state`. Each player has `{ id, displayName, avatarUrl, isHost, state }`. |
| Room method | Behavior |
| --- | --- |
| `send(event: string, payload: JsonValue): void` | Broadcast an event to the other players; the sender does not receive an echo. |
| `sendTo(playerId: string, event: string, payload: JsonValue): void` | Send an event to one player by their room player ID. |
| `setState(patch: MultiplayerState): void` | Shallow-merge a patch into shared room state. |
| `setPlayerState(patch: MultiplayerState): void` | Shallow-merge a patch into your own player state. |
| `lock(): void` | The hosted room allows only the host to block new joins. |
| `leave(): void` | Close this room connection and release SDK listeners. Call it when exiting the lobby or game. |

| Topic | Contract |
| --- | --- |
| Callbacks | Room writes return no acknowledgment. Read updated snapshots and subscribe using these listeners; each returns an unsubscribe function: |

- `onMessage((event, payload, fromPlayerId) => …)`
- `onStateChange((state, patch) => …)` for shared state
- `onPlayersChange((players) => …)` for membership and per-player state
- `onHostChange((newHostId, amIHost) => …)`
- `onDisconnect((reason) => …)`

### Host and reconnect

| Topic | Contract |
| --- | --- |
| Host role | Use `room.isHost` for the initial role and `onHostChange` to switch game logic when the host changes. For a host-led game, send inputs to the host and keep enough information in shared state for a replacement to resume. |
| Authority | Host-only simulation is a game convention: the hosted server accepts shared-state patches from any room member. |
| Failover | In hosted play, a dropped connection gets a 10-second reconnect grace period before its seat is pruned. When the host is removed, the server promotes a connected player. |
| Reconnect | After an established hosted connection drops, the SDK re-joins by room ID to refresh the room ticket and checks that it is for the same room and player. Suspend sends during the disconnect and rebuild your UI from room snapshots on reconnect. |

### Limits

- **2–16 players** per room; the default is four.
- **4 KiB (4,096 bytes)** per encoded client frame, including the event name, JSON structure, and any target ID. The usable payload is smaller.
- **30 frames per second** per hosted connection, with a burst allowance of 60. This includes state updates and heartbeat frames; batch updates and leave headroom.
- **32 KiB (32,768 bytes)** each for accumulated hosted shared state and each player's state. Patches still have to fit in a single 4 KiB frame.

| Topic | Contract |
| --- | --- |
| Invites | Invite URLs carry `?room=<code>`; capacity and locking still apply. Local discovery uses `BroadcastChannel` and does not filter quick match by mode or room size. |

## Playtest

Optional Playtest bridge hooks let Jumby Playtest (`jumby dev` and hosted `/playtest/<token>` drafts) inspect declared levels and economy state and drive playtest actions without affecting live gameplay.

```ts
const off = jumby.playtest.register({
  onJumpToLevel: (levelId) => loadLevel(levelId),
  onUnlockAll: () => refreshLevelSelect(),
  onResetProgress: (scope) => resetUi(scope),
  onGrantCurrency: ({ currency, balance }) => updateHud(currency, balance),
});
```

| `jumby.playtest` member | Behavior |
| --- | --- |
| `active: boolean` | `true` only when the shell granted `PLAYTEST_CAPABILITY` (`"playtest"`). In live gameplay and standalone mode, `active` is `false`, no playtest messages are posted, and incoming `shell.playtest` commands are ignored. |
| `register(handlers: PlaytestHandlers): () => void` | Registers any combination of `onJumpToLevel`, `onUnlockAll`, `onResetProgress`, and `onGrantCurrency`; returns one unsubscribe function. |
| `onJumpToLevel(handler)` | Invoked with `(levelId: string)` after the SDK applies an in-memory unlock override for that level. |
| `onUnlockAll(handler)` | Invoked after the SDK enables in-memory unlock overrides for all levels. |
| `onResetProgress(handler)` | Invoked with `scope` (`"all"`, `"levels"`, or `"economy"`) after clearing the matching save keys. |
| `onGrantCurrency(handler)` | Invoked with `{ currency, amount, balance }` after updating `_jumby_economy` without emitting production analytics. |
| `getState(): Promise<PlaytestState>` | Builds the current `{ levels?, economy? }` playtest snapshot. |
| `reportState(): Promise<void>` | Pushes an `sdk.playtest.state` snapshot to the Playtest shell when active. |

| Topic | Contract |
| --- | --- |
| Automatic snapshots | `jumby.levels` and `jumby.economy` automatically publish coalesced `sdk.playtest.state` snapshots when configured or used in a Playtest session. |
| Live safety | Level jump and unlock-all overrides stay in memory and never mutate live save schemas; currency grants skip production analytics. |

### Playtest Inspector diagnostics

In a hosted Playtest draft, open **Inspector** from the health indicator. Malformed Jumby bridge messages, rejected SDK requests, and failed Playtest commands appear under **SDK diagnostics** with a code, message, and method or command when available.

The indicator changes from **Healthy** to **Diagnostics** when entries appear. Use **Reload** in the Inspector to restart the draft and clear them; this is separate from the SDK's `diagnostics` option.

**Next step:** [Inspect the wire protocol](/iframe-bridge/).
