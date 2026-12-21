---
title: Iframe bridge protocol
description: v1 postMessage envelopes, handshake, lifecycle controls, and capability request schemas.
---

```js
// Inspect the v1 envelopes in the game frame's console.
window.addEventListener("message", ({ data }) => {
  if (data?.channel === "jumby" && data.protocolVersion === 1) {
    console.debug(data.type, data.method);
  }
});
```

## Participants and validation

| Topic | Contract |
| --- | --- |
| Published frame | On production, the shell loads `https://<slug>.jumby.app/g/<gameId>/<buildId>/index.html` with `sandbox="allow-scripts allow-same-origin"` and allows fullscreen. Each slug has its own origin, separate from `https://jumby.games`. The shell accepts messages from the current iframe's `contentWindow` and exact game origin, and targets that origin in replies. |
| Shared runtime | Hosted playtest drafts use `https://runtime.jumby.app`. The preview frame and shared-runtime fallback use `sandbox="allow-scripts"`, without `allow-same-origin`. The shell checks the iframe window and opaque origin (`event.origin === "null"`), then replies to that window with `postMessage(message, "*")`. |

The wildcard exception applies only to replies to an opaque frame. The SDK always targets the exact configured **shell** origin and accepts messages only from that origin and `window.parent`.

The SDK defaults to `shellOrigin: "https://jumby.games"`, not the game origin. The hosted SDK script stays on `https://runtime.jumby.app/sdk/v1/jumby-sdk.global.js`.

Keep build assets release-relative so the same files work under either runtime origin.

Signed-in live SDK saves are scoped to the player and game; guest browser storage is scoped to an origin and browser partition. See [Playtest vs. live storage](/saves-and-economy/#playtest-vs-live-storage).

| Topic | Contract |
| --- | --- |
| Guards | Both ends validate messages with `@jumby/protocol` guards. The shell checks the published game ID, SDK compatibility, session, and method capability. |

It limits concurrent and repeated requests. The API validates the published game and enforces account authorization and rate limits.

## Message envelopes and handshake

All messages contain `channel: "jumby"`, `protocolVersion: 1`, and `type`. The shell accepts stable SDK versions `1.x.y`, not prereleases.

| Direction | Type | Other fields |
| --- | --- | --- |
| Game → shell | `sdk.initialize` | `requestId`, `gameId`, `sdkVersion` |
| Shell → game | `shell.initialize.result` | `requestId`, then `ok: true` with `session` and `capabilities: string[]`, or `ok: false` with `error`. |
| Game → shell | `sdk.lifecycle` | `sessionId`, `event: GameLifecycleEvent` |
| Shell → game | `shell.lifecycle` | `sessionId`, `event: ShellControlEvent` |
| Game → shell | `sdk.request` | `requestId`, `sessionId`, `method`, `params` |
| Shell → game | `shell.request.progress` | Same `requestId`, `sessionId`, and `method` as an ad request, with `stage: "started"`. |
| Shell → game | `shell.response` | Same `requestId`, `sessionId`, and `method`, then `ok: true` with `result`, or `ok: false` with `error`. |
| Game → shell | `sdk.playtest.state` | `sessionId`, `state: PlaytestState` (`{ levels?, economy? }`; sent only when `"playtest"` is granted). |
| Game → shell | `sdk.playtest.result` | `commandId`, `sessionId`, `command`, then `ok: true` with optional `state`, or `ok: false` with `error`. |
| Shell → game | `shell.playtest` | `commandId`, `sessionId`, `command` (`playtest.getState`, `playtest.jumpToLevel`, `playtest.unlockAll`, `playtest.resetProgress`, or `playtest.grantCurrency`). |

| Topic | Contract |
| --- | --- |
| Response matching | The SDK matches the initialize reply by `requestId` and verifies the returned `gameId`. The negotiated `sessionId` is required on later messages. |
| Request correlation | Responses and ad progress must also match the outstanding request ID and method. The shell returns `INCOMPATIBLE_GAME` for an SDK version or game ID mismatch and ignores malformed or misrouted messages. |
| Session | `session` includes `gameId` and `sessionId`. The protocol permits optional `locale`, `profile`, and `player: { id, displayName? }`; the current shell sends only the two IDs and the optional signed-in `profile`. `PlayerProfile` is `{ playerId: string, displayName: string, avatarUrl: string \| null }`, using an opaque per-game player ID, not credentials. Errors have `{ code: string, message: string }`. |

## Lifecycle and controls

| Topic | Contract |
| --- | --- |
| Lifecycle | Game-to-shell events have `{ type }` with one of `game.ready`, `game.start`, `game.pause`, `game.resume`, `game.over`, or `game.restart`. A `game.error` event has `{ type: "game.error", error: { code, message } }`. |

See [Lifecycle and shell callbacks](/game-sdk/#lifecycle-and-shell-callbacks) for valid outgoing transitions.

| Topic | Contract |
| --- | --- |
| Loading events | Loading events also travel in `sdk.lifecycle`: `{ type: "game.loadingStart" }`, `{ type: "game.loadingProgress", progress: number }`, and `{ type: "game.loadingFinished" }`. Progress must be finite and in the inclusive interval `[0, 1]`. |
| Stall timeout | While awaiting `game.ready`, loading start and progress reset the shell's 15-second stall timer. Only `game.ready` dismisses the splash; finishing the loading cycle does not. |
| Control events | Shell controls are `{ type: "game.pause" }`, `{ type: "game.resume" }`, and `{ type: "game.audioMute", muted: boolean }`. The schema also permits `game.error` in this direction. |
| Deduplication | The SDK suppresses repeated pause/resume and unchanged mute states. Apply controls locally without echoing them. |
| Ad progress | For a rewarded break, the shell sends pause and mute as needed, then `shell.request.progress` with `stage: "started"`. It restores the controls as appropriate before returning the final `shell.response`. |

A commercial break instead sends progress and pause on start and resume at the end.

## Capability methods

Capabilities are method strings. These are wire-level parameters and successful results, not necessarily the SDK wrapper's return types.

`key`, `name`, and `leaderboardId` are strings. `SaveEntry` is `{ value: JsonValue, schemaVersion: number }`; `LeaderboardEntry` is `{ rank: number, score: number, player: PlayerProfile }`.

| Method | `params` | `result` |
| --- | --- | --- |
| `analytics.track` | `{ name, properties?: Record<string, JsonValue> }` | `null` |
| `ads.showCommercial` | `null` | `{ completed: boolean }` |
| `ads.showRewarded` | `null` or `{ placement?: string }` | `{ completed: boolean }` |
| `save.get` | `{ key }` | `{ found: false }` or `{ found: true, value: JsonValue, schemaVersion?: number }` |
| `save.set` | `{ key, value: JsonValue, schemaVersion?: number }` | `null` |
| `save.delete` | `{ key }` | `null` |
| `save.getAll` | `null` | `Record<string, SaveEntry>` |
| `player.login` | `null` | `{ signedIn: boolean }` |
| `player.getProfile` | `null` | `PlayerProfile` or `null` |
| `share.createUrl` | `{ params: Record<string, string> }` | `{ url: string }` |
| `share.getParam` | `{ name }` | `{ value: string \| null }` |
| `leaderboards.submitScore` | `{ leaderboardId, periodKey?: string, score: number }` | `null` |
| `leaderboards.getTopScores` | `{ leaderboardId, periodKey?: string, limit?: number }` | `LeaderboardEntry[]` |
| `leaderboards.getPlayerRank` | `{ leaderboardId, periodKey?: string }` | `LeaderboardEntry` or `null` |

The current shell reserves the four save methods, score submission, and player rank for signed-in sessions. An advertised method is not a promise that an ad or backend operation will succeed.

Economy and analytics helpers compose existing methods; they have no extra wire message types.

## Multiplayer bridge requests

The [Multiplayer preview](/multiplayer/) uses the v1 `sdk.request` and `shell.response` envelopes for room entry and discovery. The shell advertises these four capabilities to both guests and signed-in players.

`MultiplayerState` is `Record<string, JsonValue>`.

| Method | SDK-emitted `params` | Successful `result` |
| --- | --- | --- |
| `multiplayer.createRoom` | `{ maxPlayers?: number, isPublic?: boolean, metadata?: MultiplayerState }` | Room ticket |
| `multiplayer.joinRoom` | `{ codeOrRoomId: string }` | Room ticket |
| `multiplayer.quickMatch` | `{ maxPlayers?: number, metadata?: MultiplayerState }` | Room ticket |
| `multiplayer.listRooms` | `null` | `{ rooms: RoomListing[] }` |

A room ticket is `{ roomId, code, wsUrl, token, shareUrl, playerId }`, all strings. The hosted code is six characters and the hosted room ID is 64 hex characters.

The SDK encodes `quickMatch`'s `mode` option as `metadata.mode`. The shell's preview validator also permits top-level `mode` and null create/quick-match params, but the SDK does not send those forms.

`RoomListing` is `{ id: string, code: string, playerCount: number, maxPlayers: number, metadata: MultiplayerState }`. Here `id` is the room ID, and `metadata` is always an object (`{}` when unset).

## Multiplayer WebSocket frames

After room entry, the SDK opens the ticket's `wsUrl` with `token` in the query string and waits for `welcome`. Share only `shareUrl`, never the ticket token.

Room traffic consists of JSON text frames on the socket, not iframe bridge envelopes.

| Client `type` | Additional fields |
| --- | --- |
| `send` | `event: string, payload: JsonValue, targetId?: string` |
| `set_state` | `patch: MultiplayerState` |
| `set_player_state` | `patch: MultiplayerState` |
| `lock` | None |
| `ping` | None |

| Server `type` | Additional fields |
| --- | --- |
| `welcome` | `roomId: string, code: string, selfId: string, hostId: string, players: MultiplayerPlayer[], state: MultiplayerState` |
| `message` | `event: string, payload: JsonValue, fromId: string` |
| `state_changed` | `state: MultiplayerState, patch: MultiplayerState` |
| `players_changed` | `players: MultiplayerPlayer[]` |
| `host_changed` | `hostId: string` |
| `error` | `code: string, message: string` |
| `pong` | None |

`MultiplayerPlayer` is `{ id: string, displayName: string, avatarUrl: string | null, isHost: boolean, state: MultiplayerState }`.

A shared-state write broadcasts `state_changed`; a player-state write broadcasts `players_changed`. The SDK handles heartbeat pings and reconnect attempts.

**Next step:** [Use the SDK instead of posting frames](/game-sdk/).
