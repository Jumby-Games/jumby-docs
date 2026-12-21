---
title: Multiplayer
description: Create and join rooms, invite players, and synchronize game state with the Jumby multiplayer SDK.
---

```html
<script src="https://runtime.jumby.app/sdk/v1/jumby-sdk.global.js"></script>
```

Load this script before your game code and use `window.JumbySDK`. `@jumby/game-sdk` is not on npm yet; for module imports, use a [local SDK source build](https://github.com/Jumby-Games/jumby-sdk#readme).

```ts
const jumby = window.JumbySDK;
const invite = await jumby.share.getParam("room");
const room = invite
  ? await jumby.multiplayer.joinRoom(invite)
  : await jumby.multiplayer.createRoom({ maxPlayers: 2 });

if (room) {
  console.log(room.code, room.shareUrl);
}
```

Open the same standalone game in two tabs with the same game ID, origin, and browser storage partition. Open the invite in the second tab, send a message, then have the host leave to test failover.

Starter supports local Playtest multiplayer only. Published rooms require Pro or Studio; see [creator plans](/publishing/#creator-plans) for concurrency limits.

## Quick match with a bot fallback

```ts
import jumby, { type MultiplayerRoom } from "@jumby/game-sdk";

function findOpponent(
  startHumanMatch: (room: MultiplayerRoom) => void,
  startBotMatch: () => void,
): void {
  let room: MultiplayerRoom | null = null;
  let unsubscribe = () => {};
  let finished = false;
  const timer = window.setTimeout(fallback, 5000);

  function finish() {
    finished = true;
    window.clearTimeout(timer);
    unsubscribe();
  }

  function fallback() {
    if (finished) return;
    finish();
    room?.leave();
    startBotMatch();
  }

  function checkPlayers(joined: MultiplayerRoom) {
    if (finished || joined.players.length < 2) return;
    finish();
    startHumanMatch(joined);
  }

  void jumby.multiplayer.quickMatch({ maxPlayers: 2, mode: "duel" }).then(
    (joined) => {
      if (finished) {
        joined?.leave();
        return;
      }
      if (!joined) {
        fallback();
        return;
      }
      room = joined;
      unsubscribe = joined.onPlayersChange(() => checkPlayers(joined));
      checkPlayers(joined);
    },
    fallback,
  );
}
```

Supply your own start functions and run one search at a time. Test rate limits and reconnect in hosted play.

**Next step:** [Check room contracts and limits](/game-sdk/#multiplayer).
