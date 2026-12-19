---
title: Studio Analytics
description: Measure loading, playtime, replays, ads, score challenges, and runtime errors in the hosted player.
---

```text
https://jumby.games/studio/games/<gameId>/analytics?days=7
```

Open [Studio](https://jumby.games/studio), select your game, and switch from **Overview** to **Analytics**. Choose 7, 30, or 90 days (default: 7); the first and current days in the daily activity chart can be partial.

## What the shell records

The public player observes existing SDK lifecycle and feature calls; you don't need a tracking script or custom events. Local playtests and hosted preview feedback are separate from live analytics.

| Metric | What counts |
| --- | --- |
| Loaded | A session that reaches `jumby.ready()`. |
| Started | A session that reports `jumby.start()`. Conversion to play is the share of loaded sessions that also started. |
| Average playtime | Time in active runs. Paused time, ads, and time while the page is hidden are excluded. |
| Replay rate | The share of started sessions that report `jumby.restart()`. |
| Ads | Request, fill, and completion for commercial and rewarded ads. A request is not a completed ad. |
| Score challenges | Links created via `jumby.share.createUrl({ challengeScore })` with a numeric score, and player sessions opening a URL with a numeric `challengeScore`. This does not verify the score. |
| Runtime health | Runtime errors (including a reported `game.error` or loading timeout), affected sessions, and session error rate. |

## Diagnose a drop-off

1. **Loaded is low or runtime errors increase:** reproduce in the hosted player. Check the first playable frame, missing assets, game ID, [shell origin](/iframe-bridge/#participants-and-validation), and where the game calls `ready()`.
2. **Loaded is healthy but Started is low:** check that players can see and use the start control, and call `start()` when play begins.
3. **Playtime or replay rate is low:** play the first minute on a phone and a desktop. Check the opening challenge, feedback, and how quickly players can retry.

Use [`get_game_analytics`, `get_level_funnel`, and `get_runtime_errors`](/mcp/#tool-catalog) for deeper inspection, or the `debug-game-funnel` MCP prompt to guide an investigation. For level drop-off, use [SDK level events](/game-sdk/#analytics) or the [levels module](/levels/).

**Next step:** [Inspect a game with MCP](/mcp/#tool-catalog).
