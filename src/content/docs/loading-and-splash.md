---
title: Loading screens & splash
description: Report loading progress, customize the splash theme, and hand off to an in-game loader.
---

```ts
await jumby.initialize({ gameId: "YOUR_GAME_ID", shellOrigin: SHELL_ORIGIN });
jumby.loadingStart();
await new Promise<void>((done) =>
  requestAnimationFrame(() => requestAnimationFrame(() => done())));
jumby.ready();
await loadAssets((progress: number) => jumby.loadingProgress(progress));
jumby.loadingFinished();
document.querySelector("#loading")!.setAttribute("hidden", "");
document.querySelector("#start")!.removeAttribute("hidden");
```

## Loading screens

Mount your inline loader before this code; replace `loadAssets` with your measured loading work. For a platform-only loader, call `ready()` after finishing.

## Inline custom loader

```html
<style>body { margin: 0; background: #12081f; color: #d8ff43; }</style>
<p id="loading" role="status">Loading game…</p>
<button id="start" hidden>Start game</button>
<script type="module" src="/src/main.ts"></script>
```

Wire Start to `jumby.start()`. If the splash stalls, check the entry point, asset requests, and [handshake](/iframe-bridge/#message-envelopes-and-handshake).

## Splash theme

Set `"splash": { "mode": "custom" }` in `jumby.config.json` for an inline loader.

**Next step:** [Check splash options](/cli/#splash-configuration).
