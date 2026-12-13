---
title: Troubleshooting
description: Fix common audio, layout, input, save, and loading issues in the Jumby player.
---

## Web Audio does not play

Browsers can suspend an `AudioContext` until the player interacts with your game. Create or resume your context from a user gesture inside the iframe, such as a Start button click. Call `resume()` before awaiting initialization, fetching assets, or doing other async work in that handler. A gesture on the shell is not a substitute for a gesture inside the game.

```ts
let audio: AudioContext | undefined;

document.querySelector<HTMLButtonElement>("#start")!.addEventListener("click", () => {
  audio ??= new AudioContext();
  void audio.resume().catch((error) => console.warn("Audio still blocked", error));
});
```

If the context runs but remains silent, inspect your audio graph and apply shell `game.audioMute` messages through a master gain or your engine's mute control. Unlocking the context should not override the shell's mute state.

## Scrollbars inside the iframe

Inspect the iframe's viewport, not the outer page. Remove default body margins, make the play surface fit its container, and resize the canvas's drawing buffer separately from its CSS size. Fixed desktop dimensions or a canvas larger than its container will still overflow with [SDK scroll lock](/game-sdk/#lifecycle-and-shell-callbacks): the lock suppresses certain scrolling inputs, not layout overflow.

For a game that owns the whole iframe, this is a starting point. Leave menus that need to scroll in their own scrollable containers.

```css
html, body, #game { width: 100%; height: 100%; margin: 0; }
body { overflow: hidden; }
#game canvas { display: block; width: 100%; height: 100%; }
```

## Mobile touch and safe areas

- Use pointer events for the play surface. Handle `pointercancel` as well as `pointerup` so a system gesture does not leave controls stuck. Set `touch-action: none` only on surfaces where the game owns the gesture.
- Size to the iframe viewport and recompute the layout on resize or orientation change. Include a viewport meta tag and test portrait and landscape in the hosted player.
- Keep HUD controls inset from the edges and the shell's controls. The shell handles its own safe areas; use `env(safe-area-inset-*)` where exposed in the game viewport, with baseline padding when the insets are zero.
- Do not depend on the shell's normal pause button on mobile. Provide an in-game pause control if needed and still honor [shell pause and resume messages](/game-sdk/#lifecycle-and-shell-callbacks).

## Saves differ between guest and signed-in play

Guest and standalone saves use a local fallback when the shell does not provide save capabilities. If the sandbox blocks browser storage, the fallback may be in memory and vanish on reload. Signed-in sessions with save capabilities use the shell's game- and player-scoped backend storage; signing in does not automatically transfer a guest save.

Check that the game ID is correct and consistent across builds, that initialization has completed, and that you use the same key and [save schema version](/saves-and-economy/#saves). Test sign-in, reload, and a second device separately. Catch save errors instead of treating a failed read as an empty save.

## The splash stalls or never disappears

The hosted shell's loading stall timer is 15 seconds; valid loading start and progress messages reset it while the shell awaits `game.ready`. For long loads, call `loadingStart()` after initialization and report real progress from 0 to 1. `loadingFinished()` alone does not dismiss the splash.

If the timer expires before assets can start loading, inspect the browser console and network for a failed entry point, asset URL, or [bridge handshake](/iframe-bridge/). If the game can already show an inline loader, [paint it and call `ready()` early](/cookbook/#inline-custom-loader). Call `start()` only when gameplay begins.
