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

Provision the board before testing and run after initialization. Show an empty state or retry UI if scores cannot be loaded.

**Next step:** [Check period keys and score limits](/game-sdk/#leaderboards).
