---
title: Cookbook
description: Copy-paste recipes for rewarded continues, custom loaders, headless leaderboards, and daily streaks.
---

Start with a [Vite TypeScript project](/quickstart/). Try one recipe at a time: replace the contents of `src/main.ts`, and replace `YOUR_GAME_ID` with your [Studio game ID](/publishing/#studio-and-game-metadata). Use an SDK build that includes the [loading methods](/loading-and-splash/#loading-screens) for the custom loader. Test shell features in the hosted player; standalone mode does not simulate ads or leaderboards.

## Rewarded-ad continue

This demo uses a single extra life. The run stays active while the player chooses, so the ad request can run without treating a continue as a new run. The shell owns the ad and its pause and mute controls.

```ts
import { jumby } from "@jumby/game-sdk";

const play = document.createElement("button");
const continueButton = document.createElement("button");
const end = document.createElement("button");
const status = document.createElement("p");
status.setAttribute("role", "status");
play.textContent = "Take a hit";
continueButton.textContent = "Watch ad to continue";
end.textContent = "End run";
document.body.append(play, continueButton, end, status);

let phase: "playing" | "choice" | "over" = "playing";
let paused = false;
let requesting = false;
let usedContinue = false;

function render() {
  play.hidden = phase !== "playing";
  play.disabled = paused;
  continueButton.hidden = phase !== "choice" || !jumby.ads.isAvailable("rewarded");
  continueButton.disabled = paused || requesting;
  end.hidden = phase !== "choice";
  end.disabled = paused || requesting;
}

function finish() {
  phase = "over";
  jumby.over();
  status.textContent = "Game over.";
  render();
}

await jumby.initialize({ gameId: "YOUR_GAME_ID" });
jumby.on("game.pause", () => { paused = true; render(); });
jumby.on("game.resume", () => { paused = false; render(); });
jumby.ready();
jumby.start();
render();

play.onclick = () => {
  if (usedContinue || !jumby.ads.isAvailable("rewarded")) {
    finish();
    return;
  }
  phase = "choice";
  status.textContent = "Out of lives. Continue with an ad or end the run.";
  render();
};
end.onclick = finish;
continueButton.onclick = async () => {
  requesting = true;
  render();
  try {
    const { completed } = await jumby.ads.showRewarded({ placement: "continue" });
    if (completed) {
      usedContinue = true;
      phase = "playing";
      status.textContent = "Extra life granted.";
    } else {
      status.textContent = "No reward earned. You can retry or end the run.";
    }
  } catch {
    status.textContent = "The ad could not play. Try again or end the run.";
  } finally {
    requesting = false;
    render();
  }
};
```

In a real game, stop simulation while the choice is open, apply `game.pause`, `game.resume`, and `game.audioMute` to your engine, and grant the extra life only after `completed: true`. See [SDK ads](/rewarded-ads/#ads-api).

## Inline custom loader

Merge `"splash": { "mode": "custom", "backgroundColor": "#12081f" }` into the top level of `jumby.config.json` and [sync it when publishing](/loading-and-splash/#splash-theme). Replace Vite's `index.html` with this file. The loader needs no fonts, images, or JavaScript to show its first frame.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>My Jumby game</title>
    <style>
      body {
        margin: 0; min-height: 100dvh; display: grid; place-items: center;
        background: #12081f; color: #d8ff43; font: 1rem system-ui, sans-serif;
      }
      [hidden] { display: none !important; }
    </style>
  </head>
  <body>
    <main>
      <p id="loading" role="status">Loading game…</p>
      <button id="start" hidden>Start game</button>
    </main>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

Use this `src/main.ts`. Put asset loading where the example waits; report measured progress as each batch completes.

```ts
import { jumby } from "@jumby/game-sdk";

const loading = document.querySelector<HTMLParagraphElement>("#loading")!;
const start = document.querySelector<HTMLButtonElement>("#start")!;

try {
  await jumby.initialize({ gameId: "YOUR_GAME_ID" });
  jumby.loadingStart();
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
  jumby.ready(); // Show the painted loader; gameplay has not started.
  jumby.loadingProgress(0);
  await new Promise<void>((resolve) => setTimeout(resolve, 500)); // Demo work.
  jumby.loadingProgress(1);
  jumby.loadingFinished();
  loading.hidden = true;
  start.hidden = false;
  start.addEventListener("click", () => {
    jumby.start();
    start.hidden = true;
    loading.hidden = false;
    loading.textContent = "Playing!";
  }, { once: true });
} catch {
  loading.textContent = "The game could not load. Reload the page to try again.";
}
```

## Headless leaderboard UI

Provision a board named `high_scores` for the game, or replace that ID with an existing board ID. This demo submits one sample score and renders the top ten in the game. Use the same board and [period bucket](/leaderboards/#period-buckets) for submission and display.

```ts
import { jumby } from "@jumby/game-sdk";

const board = "high_scores";
const submit = document.createElement("button");
const status = document.createElement("p");
const scores = document.createElement("ol");
status.setAttribute("role", "status");
scores.setAttribute("aria-label", "Top scores");
submit.textContent = "Finish run and submit 250";
submit.disabled = true;
document.body.append(submit, status, scores);

async function refresh() {
  try {
    const top = await jumby.leaderboards.getTopScores(board, { limit: 10 });
    scores.replaceChildren(...top.map(({ rank, player, score }) => {
      const row = document.createElement("li");
      row.value = rank;
      row.textContent = `${player.displayName ?? "Player"}: ${score}`;
      return row;
    }));
    if (!top.length) status.textContent += " No scores to display.";
  } catch {
    status.textContent += " Could not load scores.";
  }
}

await jumby.initialize({ gameId: "YOUR_GAME_ID" });
jumby.ready();
jumby.start();
submit.disabled = false;
submit.onclick = async () => {
  submit.disabled = true;
  jumby.over();
  try {
    const saved = await jumby.leaderboards.submitScore(board, 250);
    status.textContent = saved ? "Score submitted." : "Score not submitted.";
  } catch {
    status.textContent = "Score not submitted.";
  }
  await refresh();
};
await refresh();
```

## Daily streak save

This demo uses UTC calendar days, not a rolling 24-hour timer. Repeated visits on the same day do not add to the streak. This is client-side progress, not a trusted clock or an atomic reward claim across devices.

```ts
import { jumby } from "@jumby/game-sdk";

const claim = document.createElement("button");
const status = document.createElement("p");
status.setAttribute("role", "status");
claim.textContent = "Check in today";
claim.disabled = true;
document.body.append(claim, status);

await jumby.initialize({ gameId: "YOUR_GAME_ID", save: { schemaVersion: 1 } });
jumby.ready();
jumby.start();
claim.disabled = false;

claim.onclick = async () => {
  claim.disabled = true;
  try {
    const day = Math.floor(Date.now() / 86_400_000);
    const stored = await jumby.save.get("daily_streak");
    const record = stored && typeof stored === "object" && !Array.isArray(stored)
      ? stored : null;
    const lastDay = record?.day;
    const count = record?.count;
    if (typeof lastDay === "number" && lastDay > day) {
      status.textContent = "Check your device clock and try again.";
      return;
    }
    const prior = typeof count === "number" && Number.isSafeInteger(count) && count > 0
      ? count : 0;
    const streak = lastDay === day && prior > 0
      ? prior : lastDay === day - 1 ? prior + 1 : 1;
    if (lastDay !== day || prior === 0) {
      await jumby.save.set("daily_streak", { day, count: streak });
    }
    status.textContent = `Daily streak: ${streak}`;
  } catch {
    status.textContent = "Could not save your check-in. Please retry.";
  } finally {
    claim.disabled = false;
  }
};
```

The active [save scope](/saves-and-economy/#saves) determines where the streak is kept. Do not assume a guest streak follows a player when they sign in.

## Quick match with a bot fallback

Use an SDK build with [multiplayer support](/multiplayer/). After initializing the SDK, call this helper from a **Find match** button. It gives room entry and waiting for an opponent a single five-second budget. If multiplayer is unavailable or fails, it falls back immediately. Supply your game's human-match and bot-match start functions.

```ts
import jumby, { type MultiplayerRoom } from "@jumby/game-sdk";

function findOpponent(
  startHumanMatch: (room: MultiplayerRoom) => void,
  startBotMatch: () => void,
): void {
  let room: MultiplayerRoom | null = null;
  let unsubscribe = () => {};
  let finished = false;
  const timer = window.setTimeout(fallback, 5000);

  function finish() {
    finished = true;
    window.clearTimeout(timer);
    unsubscribe();
  }

  function fallback() {
    if (finished) return;
    finish();
    room?.leave();
    startBotMatch();
  }

  function checkPlayers(joined: MultiplayerRoom) {
    if (finished || joined.players.length < 2) return;
    finish();
    startHumanMatch(joined);
  }

  void jumby.multiplayer.quickMatch({ maxPlayers: 2, mode: "duel" }).then(
    (joined) => {
      if (finished) {
        joined?.leave();
        return;
      }
      if (!joined) {
        fallback();
        return;
      }
      room = joined;
      unsubscribe = joined.onPlayersChange(() => checkPlayers(joined));
      checkPlayers(joined);
    },
    fallback,
  );
}
```

Disable the match button while an attempt is in progress. The bot runs in your game, not in the room; call `room.leave()` when a human match ends. `quickMatch()` may return a room with only you in it, so use the player list rather than treating room entry as a completed match.
