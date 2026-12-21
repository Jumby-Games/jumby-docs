---
title: Saves & economy
description: Store versioned player saves and manage in-game currencies, items, and upgrades.
---

```ts
const day = Math.floor(Date.now() / 86_400_000);
const value = await jumby.save.get("daily_streak");
const prior = value && typeof value === "object" && !Array.isArray(value)
  ? value : {};
const count = typeof prior.count === "number" ? prior.count : 0;
if (typeof prior.day !== "number" || prior.day < day) {
  await jumby.save.set("daily_streak",
    { day, count: prior.day === day - 1 ? count + 1 : 1 });
}
```

## Saves

Run after initialization, one check-in at a time; catch failures so players can retry. UTC days are not a trusted clock or an atomic reward claim.

Save calls are best-effort, with bounded timeouts on shell requests (5 seconds per request by default). Keep gameplay and result screens independent of save success.

With save batching, rapid cloud writes to the same key can be coalesced or debounced. Save at meaningful milestones, not on every input or frame.

In TypeScript, `await jumby.save.get<number>("best")` returns `number | undefined`. The type argument does not validate stored data; check values when the stored shape may differ.

## Economy

Update the inventory UI only if `jumby.economy.purchaseItem({ itemId: "shield", currency: "coins", price: 10 })` returns true. In Jumby Playtest, economy state is reported automatically and currency grants or resets can update your HUD through [Playtest hooks](/game-sdk/#playtest).

## Playtest vs. live storage

| Where you play | What happens to saves |
| --- | --- |
| Published game, signed in | SDK saves are stored on Jumby for that player and game when cloud-save capabilities are available. |
| Published game, guest | The game's isolated origin allows browser storage. SDK saves normally survive a reload in the same browser and storage partition; if storage is blocked or full, they last only in memory. Guest saves do not merge into cloud saves at sign-in. |
| Hosted private Playtest | The opaque iframe cannot use its own browser storage. The shell simulates SDK saves in memory: reloading only the frame can retain them, but refreshing or closing the Playtest page resets them. |

**Reset Save** clears simulated progress. When the game owner uses it in hosted Playtest, it can also clear that owner's cloud saves for the same game.

Test reload and sign-in separately on the live player; hosted Playtest is not a persistence test.

### Guest saves

If a save is missing after sign-in or reload, check the game ID, key, and storage scope. Don't treat a failed read as an empty save.

**Next step:** [Check save and economy contracts](/game-sdk/#saves-and-economy).
