---
title: Troubleshooting
description: Find causes and fixes for CLI validation, MCP inline builds, and SDK errors.
---

```sh
jumby build
jumby validate --strict --json
```

For static projects without a build command, run validation directly. For runtime problems, open the Playtest **Inspector** and check the browser console for errors from the game frame.

## Keep SDK calls in an unminified file

If MCP says “Call jumby.initialize({ gameId, shellOrigin }) in your game source” or “Report the game lifecycle through the SDK, starting with jumby.ready()”, inspect the files you actually sent. MCP scans uploaded inline HTML scripts and `.js`/`.mjs` files for calls on `jumby`, `sdk`, or `JumbySDK`; it doesn't execute the build.

A bundler can rename the receiver or rewrite the call even when the game works. Local `jumby validate` accepts a broader `.initialize(...)` pattern and reports missing lifecycle calls as warnings unless you enable `--strict`.

Keep your real SDK calls in a small standalone file copied to the build output unchanged. Load the hosted SDK first and run that file from `index.html`, rather than importing it into the minified bundle:

```html
<script src="https://runtime.jumby.app/sdk/v1/jumby-sdk.global.js"></script>
<script type="module" src="./jumby-bootstrap.js"></script>
```

```js
import { getGameId, loadGame } from "./game.js";
const jumby = window.JumbySDK;
await jumby.initialize({ gameId: getGameId(), shellOrigin: "https://jumby.games" });
await loadGame();
jumby.ready();
```

Replace the imports with your game's actual entry points. Keep lifecycle calls wired to real game events and make sure only the bootstrap initializes the SDK.

## CLI validation

### Configuration and SDK wiring

| Code | Cause and fix |
| --- | --- |
| `CONFIG_MISSING`, `CONFIG_INVALID` | The project config is missing or invalid. Run `jumby init` or fix the field in the report. |
| `PACKAGE_JSON_MISSING`, `PACKAGE_JSON_INVALID` | The module project has no usable package manifest. Create or repair `package.json`; plain HTML projects can load the hosted SDK instead. |
| `SDK_VERSION_OUTDATED` | The config or dependency does not target SDK v1. Use the hosted v1 script or a compatible local source build. |
| `SDK_DEPENDENCY_MISSING`, `SDK_IN_DEV_DEPENDENCIES` | An importing project has no runtime SDK dependency. Add the local SDK source build under dependencies, not devDependencies. |
| `SDK_IMPORT_MISSING`, `SDK_INITIALIZE_MISSING` | The scanner didn't find the SDK or initialization. Load the SDK and await `jumby.initialize({ gameId, shellOrigin })` on startup. |
| `SDK_LIFECYCLE_MISSING`, `SDK_SHELL_HOOKS_MISSING` | Lifecycle or shell hooks are missing. Call `ready()` when usable and `start()` when play starts; listen for pause, resume, and mute. |
| `SDK_LEVELS_MISSING` | The manifest declares levels without SDK level calls. Implement [levels](/levels/) or use `"progression": "none"` for a game without levels. |

### Build output and assets

| Code | Cause and fix |
| --- | --- |
| `BUILD_OUTPUT_MISSING`, `BUILD_OUTPUT_EMPTY` | Nothing was built or the configured folder is wrong. Run the build and check `build.output`. |
| `ENTRY_OUTSIDE_OUTPUT`, `ENTRY_MISSING`, `ENTRY_NOT_ROOT_INDEX`, `ENTRY_HTML_INVALID` | The configured entry isn't a usable HTML document named `index.html` at the output root. Fix `entry` and the emitted file. |
| `ENTRY_ABSOLUTE_ASSET_PATH` | HTML references paths from the origin root. Emit relative paths such as `./assets/game.js`. |
| `SYMLINK_ESCAPE`, `INVALID_ASSET_PATH`, `FORBIDDEN_FILE` | An output path escapes the build, uses unsupported characters, or contains a forbidden file. Copy only required assets into the output and exclude secrets and source files. |
| `FILE_COUNT_EXCEEDED`, `ARTIFACT_FILE_COUNT_EXCEEDED` | The output has too many files. Remove unused files or bundle assets to get under the [250-file hosted limit](/publishing/#build-size-and-file-limits). |
| `BUNDLE_TOO_LARGE`, `SINGLE_FILE_TOO_LARGE` | The total or one file exceeds the limit. Compress assets and check the [build size limits](/publishing/#build-size-and-file-limits). |
| `SOURCEMAP_IN_BUILD` | The build includes source maps. Disable public map generation or remove maps before uploading. |
| `ASSET_MISSING`, `ASSET_UNSUPPORTED_FORMAT`, `COVER_TOO_LARGE` | A configured asset is missing, unsupported, or oversized. Correct its path or convert the cover to a JPEG, PNG, or WebP no larger than 5 MiB. |

MCP also rejects duplicate or unsafe paths, invalid base64 or UTF-8, a missing or empty root `index.html`, an invalid config or progression value, or [too many decoded bytes](/publishing/#build-size-and-file-limits). For a levels game, include real calls to the levels SDK in the uploaded output.

## SDK errors

Use the error's `code`, not its message, when handling a rejected call. Turn on `diagnostics: true` during Playtest to see when optional calls fall back.

### Initialization, lifecycle, and requests

| Code | Cause and fix |
| --- | --- |
| `INVALID_GAME_ID`, `GAME_MISMATCH`, `INCOMPATIBLE_GAME` | Game identity or SDK version doesn't match the shell. Use the assigned game UUID and stable v1 SDK. |
| `INVALID_ORIGIN`, `INVALID_TIMEOUT` | The origin or timeout option is malformed. Use the shell's exact HTTP(S) origin with no trailing slash, and a positive 32-bit integer timeout in milliseconds. |
| `NOT_INITIALIZED`, `ALREADY_INITIALIZED`, `DISPOSED` | The instance isn't usable at this point. Await one initialization, and create a new instance after disposal. |
| `INVALID_LIFECYCLE` | The transition is out of order or duplicated. Follow the [lifecycle](/game-sdk/#lifecycle-and-shell-callbacks) and avoid [echoing pause and resume](/game-sdk/#pause-resume-and-mute). |
| `LOAD_TIMEOUT`, `TIMEOUT`, `SEND_FAILED` | The shell didn't finish loading, reply, or accept a message. Check the assigned UUID, shell origin, missing assets, and the Inspector, then retry once the shell is ready. |
| `UNSUPPORTED_CAPABILITY`, `NOT_IMPLEMENTED`, `UNAVAILABLE`, `NOT_SUPPORTED`, `RUNTIME_UNAVAILABLE` | The shell or build doesn't provide the feature. Check the session capabilities, register required Playtest hooks, or fall back without the feature. |
| `INVALID_EVENT`, `INVALID_MESSAGE`, `INVALID_REQUEST`, `INVALID_SHARE_PARAMS` | An event, request, or share payload is malformed. Check the method's inputs in the [SDK reference](/game-sdk/). |
| `CALLBACK_FAILED`, `PLAYTEST_COMMAND_FAILED` | A game callback or Playtest handler threw. Check the frame console and fix the callback. |
| `SIGN_IN_REQUIRED`, `UNAUTHORIZED` | The request needs an authorized session. Use shell sign-in and check eligibility for the feature. |
| `RATE_LIMITED` | Too many calls. [Batch, back off, and retry](/rate-limits/). |
| `MESSAGE_TOO_LARGE`, `PAYLOAD_TOO_LARGE`, `STATE_TOO_LARGE` | The request or state exceeds a size limit. Send smaller payloads and check the feature quota. |
| `NOT_FOUND`, `SERVICE_ERROR` | The requested resource isn't visible or the service failed. Check the identifier or release state; retry transient failures with backoff. |

### Saves, levels, and scores

| Code | Cause and fix |
| --- | --- |
| `INVALID_SAVE_KEY`, `INVALID_SAVE_VALUE`, `INVALID_SAVE_VERSION` | The key, JSON value, or schema version is invalid. Check the [save contract](/game-sdk/#keys-migrations-and-quota). |
| `SAVE_TOO_LARGE`, `SAVE_SCOPE_CHANGED` | The save exceeded quota or its scope changed during an operation. Reduce the data, or re-read under the current session before retrying. |
| `INVALID_ECONOMY_AMOUNT`, `INVALID_ECONOMY_ID`, `INVALID_ECONOMY_STATE` | The amount, identifier, or persisted economy state is invalid. Check the [economy contract](/game-sdk/#economy) and migrate older saves. |
| `INVALID_LEVEL_CHECKPOINT`, `INVALID_LEVEL_METRICS`, `INVALID_LEVEL_MODE`, `INVALID_LEVELS_CONFIG`, `INVALID_LEVELS_STATE`, `LEVEL_LOCKED`, `UNKNOWN_LEVEL` | Check the [level configuration, state, and error rules](/game-sdk/#levels), then correct the input or unlock the level. |
| `INVALID_BOARD`, `INVALID_PERIOD`, `INVALID_SCORE`, `INVALID_LIMIT` | The board ID, period, score, or query limit is invalid. Use [supported buckets and score limits](/game-sdk/#leaderboards). |

### Multiplayer

| Code | Cause and fix |
| --- | --- |
| `MULTIPLAYER_UNAVAILABLE`, `WEBSOCKET_REQUIRED` | The session doesn't support multiplayer or the client lacks WebSocket support. Check the [multiplayer requirements](/multiplayer/). |
| `INVALID_TICKET`, `ROOM_CONNECTION_FAILED`, `ROOM_DISCONNECTED` | The ticket or connection failed. Rejoin the room and let the SDK refresh the ticket; resync from the room snapshot. |
| `ROOM_EXISTS`, `ROOM_FULL`, `ROOM_LEFT`, `ROOM_LOCKED`, `ROOM_NOT_FOUND`, `NOT_HOST` | The room or role doesn't permit the action. Check the invite, capacity, and host role, or join another room. |

## Player symptoms

### Web Audio does not play

[Resume audio from a click inside the game](/player-integration/#web-audio-does-not-play), not from a shell button.

### Scrollbars inside the iframe

[Size the canvas to the iframe](/player-integration/#scrollbars-inside-the-iframe), not the outer page.

### Mobile touch and safe areas

[Check pointer handling and safe areas](/player-integration/#mobile-touch-and-safe-areas) on a real device.

### Saves differ between guest and signed-in play

[Check which storage your session uses](/saves-and-economy/#playtest-vs-live-storage) before retrying or resetting a save.

### The splash stalls or never disappears

Check failed asset requests, game ID and shell origin, and whether initialization reaches [`ready()`](/loading-and-splash/#inline-custom-loader).

**Next step:** [Test your game in the player](/player-integration/).
