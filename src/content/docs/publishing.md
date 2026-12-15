---
title: Publishing requirements
description: Check the project manifest, SDK integration, assets, and runtime before publishing through the v1 CLI.
---

```sh
jumby login
jumby publish --dry-run
jumby publish
```

## Studio and game metadata

1. If you already created the game in [Studio](https://jumby-web.spryntworks-support.workers.dev/studio), copy `gameId`, `name`, and `slug` from **Builds → Connect your project** into `jumby.config.json`. Otherwise, `jumby publish` creates the record and saves the assigned ID before building.
2. In **Game details**, upload a cover, set the category and tags, and save the description. Listing changes don't require a new build.
3. Verify relative asset paths, the entry point, guest behavior, and shell controls in the hosted player.
4. Publish from the project root and select **Builds → Open live game**.

Keep credentials out of the browser build; Studio recommends square cover art.

**Next step:** [Check release requirements](/cli/#release-requirements).
