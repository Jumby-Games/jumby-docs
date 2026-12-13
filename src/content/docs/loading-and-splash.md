---
title: Loading screens & splash
description: Report loading progress, customize the splash theme, and hand off to an in-game loader.
---

## Loading screens

After initialization, call `loadingStart()` to start an optional loading cycle, `loadingProgress(progress: number)` to report progress, and `loadingFinished()` to end the cycle. Progress is a finite number from 0 to 1 inclusive, not a percentage. Progress may be reported repeatedly; progress and finish require an active cycle, and you cannot start another until the active cycle ends.

Loading is independent of the run lifecycle. While the default platform splash is visible, valid progress updates move its progress bar forward; finishing fills the bar but does not remove the splash. Only `ready()` hands off to the game. For a platform loader, load the essentials, finish loading, then call `ready()`. Optional assets can load later. The shell also supports a [custom splash mode](#splash-theme) that lets your own loader take over early.

For a custom loader, put its initial markup and critical CSS inline in `index.html`; don't wait for a large script, font, or image to show a usable loading screen. After mounting the loader, give the browser a frame to paint it before calling `ready()`. Two nested `requestAnimationFrame` callbacks put the handoff after an intervening frame opportunity:

```ts
await jumby.initialize({ gameId });
jumby.loadingStart();
await new Promise<void>((resolve) => {
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
});
jumby.ready(); // Reveal the game's loader, not an empty frame.
// Continue loading and update your own progress UI.
// Call jumby.loadingFinished() when loading ends.
// Call jumby.start() when play actually begins.
```

After the handoff, update and remove your own loader; the platform splash does not return for later loading cycles. Call `ready()` only once per session.

## Splash theme

The player reads the splash theme from game metadata. With a CLI build that includes [splash configuration support](https://github.com/Jumby-Games/jumby-cli/pull/3), add `splash` at the top level of `jumby.config.json`. The CLI checks it during `jumby validate` and syncs it to game metadata during `jumby publish` (not during a dry run). Omitting `splash` leaves the saved theme unchanged.

Studio manages the game's listing metadata but does not have a splash theme editor. To set the theme without publishing a build, an authenticated creator can send the same `splash` object directly to `PATCH /v1/games/:id` on `api.jumby.gg`, replacing `:id` with the game's ID. Use this shape in the API request body or merge it into your project config:

```json
{
  "splash": {
    "mode": "platform",
    "backgroundColor": "#171429",
    "accentColor": "#d4f45e",
    "showCover": true
  }
}
```

| Field | Behavior |
| --- | --- |
| `mode` | `"platform"` (default) shows the title, art or initial, and progress indicator. `"custom"` shows a plain background with a delayed spinner and still shows an error if loading fails. Use [early ready handoff](#loading-screens) to reveal your game's loader. |
| `backgroundColor` | Optional six-digit hex color (`#RRGGBB`); defaults to a color derived from the game's slug. |
| `accentColor` | Optional six-digit hex color for the platform progress bar. |
| `showCover` | Defaults to `true`. Set to `false` to omit the cover from the platform splash, without removing it from the listing. The custom placeholder does not use cover art. |

All four fields are optional; unknown fields are rejected. To reset the saved theme to the platform defaults, send `"splash": null` in an API request. The CLI config accepts an object, not `null`; update or remove that object before publishing again if you want to keep the reset.

See the [inline custom loader recipe](/cookbook/#inline-custom-loader).
