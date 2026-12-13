---
title: Multiplayer
description: Create and join rooms, invite players, and synchronize game state with the Jumby multiplayer SDK.
---

Multiplayer v1 is in preview. This guide tracks [SDK PR #4](https://github.com/Jumby-Games/jumby-sdk/pull/4) and [player shell and backend PR #14](https://github.com/Jumby-Games/jumby-core/pull/14). Use an SDK build that includes `jumby.multiplayer`; do not assume every player deployment supports it.

## Find or create a room

After [initialization](/game-sdk/#imports-and-initialization), use `jumby.multiplayer`. Hosted multiplayer supports guests and signed-in players.

| Method | Return type | Behavior |
| --- | --- | --- |
| `createRoom(options?: MultiplayerCreateRoomOptions)` | `Promise<MultiplayerRoom \| null>` | Creates a room. Options: `maxPlayers?: number`, `isPublic?: boolean`, and `metadata?: MultiplayerState`. Defaults to four players and private. |
| `joinRoom(codeOrRoomId: string)` | `Promise<MultiplayerRoom \| null>` | Joins an existing room by its six-character code or room ID. |
| `quickMatch(options?: MultiplayerQuickMatchOptions)` | `Promise<MultiplayerRoom \| null>` | Joins an eligible public room or creates one immediately. Options: `maxPlayers?: number`, `mode?: string`, and `metadata?: MultiplayerState`. The hosted matchmaker filters by room size and mode when provided. Use `mode` or `metadata.mode`, not both. |
| `listRooms()` | `Promise<MultiplayerRoomListing[]>` | Lists public, unlocked rooms with space. The SDK listing shape is `{ id, code, playerCount, maxPlayers, metadata }`. |

`MultiplayerState` is `Record<string, JsonValue>`. Missing capabilities and some bridge failures (such as timeouts) return `null` for room entry or `[]` for listings. Invalid input, room errors, and connection failures can reject. The preview hosted listing response does not yet match the SDK's validator; see the [wire compatibility note](/iframe-bridge/#multiplayer-bridge-requests).

## Invite another player

Display `room.code` for manual entry and offer `room.shareUrl` for sharing. The link opens the public game page with `?room=<code>`; the game must read the parameter and join. An invite does not bypass room capacity or locking.

```ts
const invite = await jumby.share.getParam("room");
const room = invite
  ? await jumby.multiplayer.joinRoom(invite)
  : await jumby.multiplayer.createRoom({ maxPlayers: 2 });

if (room) {
  console.log(room.code, room.shareUrl);
}
```

## Messages and state

The connected room exposes read-only snapshots: `id`, `code`, `shareUrl`, `selfId`, `isHost`, `players`, and `state`. Each player has `{ id, displayName, avatarUrl, isHost, state }`.

| Room method | Behavior |
| --- | --- |
| `send(event: string, payload: JsonValue): void` | Broadcast an event to the other players; the sender does not receive an echo. |
| `sendTo(playerId: string, event: string, payload: JsonValue): void` | Send an event to one player by their room player ID. |
| `setState(patch: MultiplayerState): void` | Shallow-merge a patch into shared room state. |
| `setPlayerState(patch: MultiplayerState): void` | Shallow-merge a patch into your own player state. |
| `lock(): void` | The hosted room allows only the host to block new joins. |
| `leave(): void` | Close this room connection and release SDK listeners. Call it when exiting the lobby or game. |

Room writes return no acknowledgment. Read updated snapshots and subscribe using these listeners; each returns an unsubscribe function:

- `onMessage((event, payload, fromPlayerId) => …)`
- `onStateChange((state, patch) => …)` for shared state
- `onPlayersChange((players) => …)` for membership and per-player state
- `onHostChange((newHostId, amIHost) => …)`
- `onDisconnect((reason) => …)`

## Host and reconnect

Use `room.isHost` for the initial role and `onHostChange` to switch game logic when the host changes. For a host-led game, send inputs to the host and keep enough information in shared state for a replacement to resume. Host-only simulation is a game convention: the hosted server accepts shared-state patches from any room member.

In hosted play, a dropped connection gets a 10-second reconnect grace period before its seat is pruned. When the host is removed, the server promotes a connected player. Suspend sends during a disconnect and rebuild your UI from room snapshots on reconnect. Local handoff can be tested by having the host call `leave()`.

## Test in two browser tabs

1. Open the same local game URL directly, outside the iframe shell, in two tabs in the same browser profile. Initialize both with the same `gameId`.
2. In one tab, create a room. In the other, join by code or open the first tab's `room.shareUrl`. Both tabs need the same origin and compatible browser storage partition for `BroadcastChannel`.
3. Send a message, patch state, then leave from the host tab to check the remaining tab's `onHostChange` handler.

Standalone mode uses `BroadcastChannel`, not the hosted room service. Local quick match tries discoverable rooms without filtering by mode or size. Test hosted matchmaking, reconnect behavior, and rate limits separately.

## Limits

- **2–16 players** per room; the default is four.
- **4 KiB (4,096 bytes)** per encoded client frame, including the event name, JSON structure, and any target ID. The usable payload is smaller.
- **30 frames per second** per hosted connection, with a burst allowance of 60. This includes state updates and heartbeat frames; batch updates and leave headroom.
- **32 KiB (32,768 bytes)** each for accumulated hosted shared state and each player's state. Patches still have to fit in a single 4 KiB frame.

See the [quick-match and bot fallback recipe](/cookbook/#quick-match-with-a-bot-fallback) and the [multiplayer wire frames](/iframe-bridge/#multiplayer-websocket-frames).
