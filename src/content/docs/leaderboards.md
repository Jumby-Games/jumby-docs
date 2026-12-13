---
title: Leaderboards
description: Submit scores and render headless leaderboards by period in your game.
---

## Scores and ranks

Leaderboards are headless: the shell does not show a leaderboard sidebar. Fetch scores with `jumby.leaderboards.getTopScores("high_scores")` and render them in your own menu, HUD, or game-over screen. Handle empty results and keep the game playable for guests who cannot submit scores.

| `jumby.leaderboards` method | Result when available | Unavailable |
| --- | --- | --- |
| `submitScore(leaderboardId, score, periodKey?)` | `true` if accepted; the backend keeps the player's best score. | `false` |
| `getTopScores(leaderboardId, { periodKey, limit }?)` | Array of `{ rank, score, player }` entries, highest score first. | `[]` |
| `getPlayerRank(leaderboardId, periodKey?)` | The player's entry, or `null` if unranked. | `null` |

Top scores are available to guests; submission and player rank require sign-in and the corresponding capabilities. Entries contain the privacy-safe player profile. `leaderboardId` and `periodKey` are strings, and `score` and `limit` are numbers. A board ID uses the same character and length rules as a cloud-save key. The default limit is 10 (maximum 100), and scores must be finite with magnitude at most `1e12`.

## Period buckets

Postgres groups boards by game, board ID, and `period_key`. Omit `periodKey` for `"all"`, or pass `"daily"` or `"weekly"` for the active UTC day or Monday-start week. Read a dated bucket with `daily:YYYY-MM-DD` or `weekly:YYYY-MM-DD` (the UTC Monday date). Writes only accept all-time or the current daily/weekly bucket.

See how the SDK handles [optional capabilities](/game-sdk/#optional-features). See the [headless leaderboard recipe](/cookbook/#headless-leaderboard-ui).
