---
title: Saves & economy
description: Store versioned player saves and manage in-game currencies, items, and upgrades.
---

## Saves

| Method | Returns |
| --- | --- |
| `jumby.save.get(key: string)` | `Promise<JsonValue \| undefined>`; missing keys return `undefined`. |
| `jumby.save.set(key: string, value: JsonValue)` | `Promise<void>` |
| `jumby.save.delete(key: string)` | `Promise<void>` |
| `jumby.save.getAll()` | `Promise<Record<string, JsonValue>>` |

Saves are explicit; the SDK does not patch localStorage or IndexedDB. Use 1–80 letters, digits, underscores, dots, or hyphens for cloud-save keys. Pass `save: { schemaVersion, migrate }` to `initialize` (version defaults to 1). On `get` and `getAll`, `migrate(value, fromVersion, toVersion)` can return a new JSON value or a promise of one. The SDK migrates older entries and persists the result before returning. Do not call the save API inside the migration callback.

The SDK caps each serialized value at **1 MB (1,000,000 gzip bytes)**. The backend also caps the sum of compressed value sizes at 1 MB per signed-in player and game. Postgres stores entries in `player_game_saves`, keyed by `(user_id, game_id, key)`, with `value` (`jsonb`), `schema_version`, `size_bytes` (gzip bytes), and `updated_at`.

Cloud storage requires all four save capabilities. Otherwise, or if the server explicitly reports saves unavailable before any remote operation succeeds, the SDK uses game/player-scoped localStorage. It falls back to memory if storage is blocked or full, including in the opaque production iframe for guests. Local data is not automatically uploaded or merged after sign-in. Once cloud storage is active, failures propagate rather than silently switching stores.

## Economy

`jumby.economy.getState(): Promise<EconomyState>` and `jumby.economy.setState(state): Promise<void>` read and write `{ currencies, items, upgrades }`, each a map of IDs to nonnegative safe integers. Extra JSON fields are preserved. The state lives under the reserved `_jumby_economy` save key.

- `changeCurrency(currency: string, delta: number): Promise<number>` applies an integer delta and returns the new balance.
- `purchaseItem({ itemId, currency, price, quantity? }): Promise<boolean>` defaults to quantity 1. It returns `false` for insufficient funds; otherwise it writes the debit and item grant together. The helper emits `currency_change` and, on purchase, `item_purchased` on a best-effort basis.

This helper manages game save data, not real-money purchases, an authoritative economy, or transactions across tabs or devices.

See how the SDK handles [optional capabilities](/game-sdk/#optional-features). See the [daily streak save recipe](/cookbook/#daily-streak-save).
