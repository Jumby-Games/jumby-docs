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

In TypeScript, `await jumby.save.get<number>("best")` returns `number | undefined` with [SDK PR #7](https://github.com/Jumby-Games/jumby-sdk/pull/7) or newer. This is a type assertion, not runtime validation; keep checking values when the stored shape may differ.

## Economy

Update the inventory UI only if `jumby.economy.purchaseItem({ itemId: "shield", currency: "coins", price: 10 })` returns true. In Jumby Playtest, economy state is reported automatically and currency grants or resets can update your HUD through [Playtest hooks](/game-sdk/#playtest).

## Guest saves

If a save is missing after sign-in or reload, check the game ID, key, and storage scope. Don't treat a failed read as an empty save.

**Next step:** [Check save and economy contracts](/game-sdk/#saves-and-economy).
