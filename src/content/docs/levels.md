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
if (id !== undefined) await levels.start(id);
```

## Finish a stage without blocking play

Paint the stage-clear screen first; never make it wait for `levels.complete()` or any other persistence call. Stop checkpointing and cancel scheduled saves once the stage is finishing.

```ts
function finishStage(id: string) {
  stopCheckpointing();
  showStageClear();
  requestAnimationFrame(() => {
    setTimeout(() => {
      void levels.complete(id).catch(reportLevelError);
    }, 0);
  });
}
```

Level persistence is best-effort: shell requests have bounded timeouts, and a save can still fail. Keep the result visible and handle save failures separately.

Successful completion already clears that level's checkpoint; don't call `clearCheckpoint()` afterward. On a failed attempt, show the result and call `levels.fail(id)` instead.

If the stage also ends the run, report `jumby.over()` after showing the result. It's a lifecycle notification, not a save acknowledgment.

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

Restore `checkpoint` in your game and wire the callbacks to checkpoints, an explicit reset, and separate opt-in buttons. Leave the level unchanged if the player cancels the ad.

Save checkpoints at meaningful milestones, not on every input. With save batching, rapid checkpoint writes can be coalesced, so not every intermediate snapshot is stored.

With a CLI build that supports [progression validation](/cli/#progression-validation), add the optional top-level `"progression": "levels"` field to `jumby.config.json` and run `jumby validate`. Keep `levels.configure()` in your game code to select the mode and manifest; add optional `name` fields and [Playtest hooks](/game-sdk/#playtest) so creators can jump between levels in Jumby Playtest.

**Next step:** [Check Levels signatures and limits](/game-sdk/#levels).
