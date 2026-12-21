---
title: Levels
description: Start and finish levels, resume from checkpoints, and offer rewarded hints or skips.
---

```html
<script src="https://runtime.jumby.app/sdk/v1/jumby-sdk.global.js"></script>
```

Load this script before your game code and use `window.JumbySDK`. `@jumby/game-sdk` is not on npm yet; for module imports, use a [local SDK source build](https://github.com/Jumby-Games/jumby-sdk#readme).

```ts
const jumby = window.JumbySDK;
await jumby.initialize({ gameId: "YOUR_GAME_ID", shellOrigin: SHELL_ORIGIN });
const { levels } = jumby;
levels.configure({ levels: [{ id: "intro" }, { id: "canyon" }] });
const id = await levels.current();
if (id !== undefined) {
  await levels.start(id);
  const won = await playLevel(id); // Your game supplies this function.
  if (won) await levels.complete(id); else await levels.fail(id);
}
```

Run this flow from your level entry point and let your game handle loading, scoring, and UI.

## Pick a mode

| Game design | Configuration |
| --- | --- |
| Linear campaign | `configure()` for procedural IDs `"1"`, `"2"`, …; pass `levels` for a named sequence. This is the default `sequential` mode. |
| Worlds or chapters | Use `mode: "chapter"` and assign a `chapter` to each level. |
| Pick any stage | Use `mode: "open"` with a manifest; add `requires` where paths should branch. |
| Game-controlled gates | Use `mode: "manual"` with a manifest; call `unlock(id)` when the player earns access. |
| Daily challenge | Use `configure({ mode: "daily" })` and render `await levels.getStreak()` on your challenge screen. |

## Resume or offer help

```ts
const checkpoint = await levels.getCheckpoint(id);
const save = () => levels.saveCheckpoint(id, { section: 2 });
const reset = () => levels.clearCheckpoint(id);
const hint = async () => {
  if (await levels.unlockHint(id, { placement: "level-hint" })) showHint();
};
const skip = async () => {
  if (await levels.skip(id, { placement: "level-skip" })) showLevelSelect();
};
```

Restore `checkpoint` in your game and wire the callbacks to checkpoints, reset, and separate opt-in buttons. Leave the level unchanged if the player cancels the ad.

With a CLI build that supports [progression validation](/cli/#progression-validation), add the optional top-level `"progression": "levels"` field to `jumby.config.json` and run `jumby validate`. Keep `levels.configure()` in your game code to select the mode and manifest; add optional `name` fields and [Playtest hooks](/game-sdk/#playtest) so creators can jump between levels in Jumby Playtest.

**Next step:** [Check Levels signatures and limits](/game-sdk/#levels).
