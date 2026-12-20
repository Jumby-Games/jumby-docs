---
title: Publishing requirements
description: Compare creator plans, connect a project to Studio, and publish or manage a release.
---

```sh
jumby login
jumby publish --dry-run
jumby publish
```

## Studio and game metadata

1. Sign in with an approved creator account. If you already created the game in [Studio](https://jumby.games/studio), copy `gameId`, `name`, and `slug` from **Builds → Connect your project** into `jumby.config.json`. Otherwise, `jumby publish` creates the record before building. Use a unique slug of at most 63 characters: lowercase letters and digits, separated by single hyphens. Service labels such as `runtime` and `api` are reserved.
2. In **Game details**, upload a cover, set the category and tags, and save the description. Listing changes don't require a new build. CLI publishes can also sync configured metadata and cover art.
3. Validate and playtest the game before release. Check relative asset paths, the entry point, guest behavior, and shell controls.
4. Publish from the project root and select **Open live game** in Studio or open the URL printed by the CLI. Play a full run on the live page.

Keep credentials out of the browser build. Cover art can be JPEG, PNG, or WebP (up to 5 MiB); square is recommended.

## Creator plans

| Plan | Price | Published games | Build size | Concurrent multiplayer players | Revenue split (creator / Jumby) |
| --- | --- | --- | --- | --- | --- |
| Starter | $0/mo | Up to 3 | 50 MB | Local Playtest only; no published rooms | 65/35 |
| Pro | $25/mo or $20/mo billed yearly | Up to 10 | 250 MB | Up to 500 | 70/30 |
| Studio | $99/mo + metered usage | Unlimited | 1 GB | Up to 2,500 | 80/20 |

- **Starter:** platform ads on.
- **Pro:** ad-free opt-out, custom domain embeds, and 90-day analytics retention.
- **Studio:** five team seats.

See [pricing](https://jumby.games/pricing) to compare plans, or open **Plan & usage** in [Jumby Studio](https://jumby.games/studio#plan) to see your tier, limits, and published-game count.

## Build states and uploads

| State | What it means |
| --- | --- |
| `uploaded` | The API registered an upload under a new build ID. |
| `validating` | The next step for a registered build. The CLI validates locally before upload; this state is not a server-side playtest or container build. |
| `published` | A completed release. The public player selects the most recently activated published artifact build for the game. Publishing clears the game's unpublished flag. |
| `preview` | An MCP playtest draft, not a public release. The owner can use **Promote to Live** in the playtest stage to publish that build without uploading again. |

The CLI requests signed per-file artifact URLs when the output includes a root `index.html` and at most 250 files. The CLI's ZIP fallback can register a build, but the runtime only serves per-file artifacts, even if a ZIP build is marked `published`.

Use [MCP playtests](/mcp/#playtest-drafts-before-publishing) for shareable drafts; the CLI's `--draft` flag stops a regular upload at `validating`.

Public play links use `https://jumby.games/games/<slug>`. The player loads the immutable build from `https://<slug>.jumby.app/g/<gameId>/<buildId>/index.html`; hosted drafts use the shared runtime instead.

Use the player or playtest link when sharing, not the raw bundle URL; see [runtime origins](/iframe-bridge/#participants-and-validation).

## Roll back, unpublish, or delete

- **Roll back** with MCP's `rollback_release` to reactivate a previously published artifact build. It does not rebuild the game.
- **Unpublish** in Studio, with `jumby unpublish`, or with MCP's `unpublish_game`. The game leaves the public catalogue but keeps builds, settings, and saves; previously published raw artifact URLs are not revoked. Publish or reactivate a release to make it live again.
- **Delete** only when you want to permanently remove the game, builds, saves, and uploaded assets. Use Studio, `jumby delete`, or MCP's `delete_game`.

## Creator API

The [CLI](/cli/) handles uploads. For server-side integrations, use `https://api.jumby.games` with an approved creator's `Authorization: Bearer <token>` header; game and build IDs are UUIDs, and the API checks ownership.

| Request | Purpose |
| --- | --- |
| `GET /v1/games`, `GET /v1/games/:gameId` | List your games or read one with its builds. |
| `POST /v1/games` | Create a game with `{ name, slug }`. |
| `PATCH /v1/games/:gameId` | Update description, category, tags, or [splash settings](/loading-and-splash/#splash-theme). |
| `PUT /v1/games/:gameId/cover` | Send raw image bytes with `Content-Type: image/jpeg`, `image/png`, or `image/webp`. |
| `POST /v1/games/:gameId/artifacts` | Send `{ files: ["index.html", ...] }` with unique relative paths. Save the returned `buildId` and PUT each file to its signed URL with the returned headers. |
| `POST /v1/games/:gameId/builds` | Register the uploaded release with `{ buildId }`. |
| `GET /v1/builds/:buildId`, `PATCH /v1/builds/:buildId` | Inspect a build or advance it with `{ "status": "validating" }`, then `{ "status": "published" }`. The API returns 409 if the build is not in the preceding state. |

**Next step:** [Read live player metrics in Studio](/analytics/).
