---
title: Rate limits
description: Request quotas for live scores, saves, and uploads.
---

## Live saves and scores

| Operation | Limit |
| --- | --- |
| Signed-in save calls and leaderboard writes/rank reads | 120 requests per minute per player and game, shared across these operations. This includes save reads and deletes. |
| Score submissions | 30 per minute per player and game, within the shared limit. The API also has a 60-per-minute per-IP edge limit shared with analytics writes. |
| Leaderboard top-score queries | 120 per minute per game, per signed-in player or guest IP. |
| Player shell bridge | 250 requests per minute and at most 12 in flight per frame session. |

Guest local saves and hosted Playtest's simulated saves do not use the live save API. [Save quotas](/game-sdk/#keys-migrations-and-quota) also apply to payload size.

## Uploads

| Route | Limit |
| --- | --- |
| MCP inline uploads | Part of the shared 120 HTTP requests per minute per approved creator, including non-upload MCP calls. |
| Creator API and CLI signed per-file uploads | No separate per-minute upload quota is defined by the signing endpoint. One signing request can include up to 250 paths. |

See [build size and file limits](/publishing/#build-size-and-file-limits) for payload limits by route.

## Retry after a limit

On `RATE_LIMITED` or HTTP 429, honor `Retry-After` when present; otherwise back off before retrying. Coalesce save writes at meaningful checkpoints and submit scores once per completed run, not every frame.

**Next step:** [Check validation and SDK errors](/troubleshooting/).
