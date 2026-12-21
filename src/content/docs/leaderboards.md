---
title: Leaderboards
description: Submit scores and render headless leaderboards by period in your game.
---

```ts
const board = "high_scores";
await jumby.leaderboards.submitScore(board, 250).catch(console.warn);
const scores = await jumby.leaderboards.getTopScores(board);
const list = document.createElement("ol");
document.body.append(list);
for (const { rank, score, player } of scores) {
  const row = list.appendChild(document.createElement("li"));
  row.value = rank;
  row.textContent = `${player.displayName}: ${score}`;
}
```

## Create a live board

1. Choose a board ID such as `high_scores` (1–80 letters, digits, underscores, dots, or hyphens) and use the same ID and period for writes and reads.
2. After SDK initialization, submit a score from a signed-in player's completed run. No setup in Studio is required: the first accepted submission creates the board for that game and period.
3. Open the published game, sign in, finish a run, and check that the entry appears. A private Playtest uses simulated scores and does not create a live board.

`submitScore` returns `true` when accepted, even if the score did not beat the player's best. Before any entry, reads return an empty list and a signed-in player's rank is `null`.

Guests can read top scores but cannot submit.

## Periods and ranking

The CLI accepts a `leaderboards` config entry, but publishing does not sync it. The live service only supports `all` (default), `daily`, and `weekly` (UTC Monday).

Live boards keep each player's highest score and sort descending. For a fastest-time game, submit negative elapsed milliseconds and negate the score again for display.

## What scores can you trust?

Jumby checks sign-in, the game and board ID, the period (current daily or weekly buckets only for writes), finite scores within ±1 trillion, and [request limits](/rate-limits/#live-saves-and-scores). It does not verify the run that produced the score.

Sanity-check scores in your game to catch bugs, but don't treat client-submitted scores as proof for prizes. If you see suspicious scores, [contact support](https://jumby.games/contact) with the game, board ID, period, and affected entries.

**Next step:** [Check period keys and score limits](/game-sdk/#leaderboards).
