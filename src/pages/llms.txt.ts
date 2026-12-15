import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { compareDocs } from "../docs-navigation.mjs";
import referenceHtml from "../examples/orb-dash/index.html?raw";
import referenceJs from "../examples/orb-dash/main.js?raw";

const SHELL_ORIGIN = "https://jumby-web.spryntworks-support.workers.dev";
const SDK_BUNDLE = "https://jumby-runtime.spryntworks-support.workers.dev/sdk/v1/jumby-sdk.global.js";
const MCP_URL = "https://jumby-mcp.spryntworks-support.workers.dev/mcp";

const fence = (lang: string, code: string) => ["```" + lang, code.trimEnd(), "```"].join("\n");

const guide = (site: URL | undefined) => {
  const md = (id: string) => new URL(`/markdown/${id}.md`, site).href;
  return `# Jumby: build and publish a browser game

> Jumby runs HTML5 games inside a player shell (a sandboxed iframe). A game is a static web build, index.html plus relative assets, that talks to the shell through the Jumby Game SDK. This file is the complete recipe for an AI coding agent: follow it top to bottom and you ship a playable game, not a placeholder.

## 1. Choose how to publish, not a different game stack

Both routes use the same zero-build plain HTML and JavaScript game and load the hosted SDK from ${SDK_BUNDLE} as \`window.JumbySDK\`. Do not add Vite, TypeScript, a package install, or a build step for the game unless the user asks for a different stack.

- **MCP (no installs):** connect ${MCP_URL} (OAuth; setup in ${md("mcp")}). Call \`get_game_requirements\` for the SDK bundle URL and shell origin, then \`create_game\` with \`{ name, slug }\` (lowercase letters, digits and hyphens for the slug) if you need a game UUID.
- **CLI (local project):** install the CLI from source (Node 20+). Only the CLI itself needs to be built.

${fence("sh", `git clone https://github.com/Jumby-Games/jumby-cli
(cd jumby-cli && npm ci && npm run build && npm link)
jumby init my-game --yes --name "My Game"
cd my-game`)}

  \`jumby init\` puts the game in \`game/\`; no SDK clone is needed. Vite + TypeScript is opt-in through \`--template minimal\` or an engine template; those templates already set \`resolveJsonModule: true\` to import \`jumby.config.json\`. See the [CLI guide](${md("cli")}) for details.

## 2. The contract every Jumby game must meet

1. **Entry and assets:** \`index.html\` at the build root; every asset URL is relative (\`./assets/hit.mp3\`, never \`/assets/hit.mp3\`). No ad-network or tracking scripts: ads go through \`jumby.ads\`.
2. **Initialize once:** \`await jumby.initialize({ gameId, shellOrigin })\` before reporting lifecycle events or using SDK features.
   - \`gameId\` is the UUID Jumby assigned to the game (\`create_game\` result, Studio → Builds → Connect your project, or the \`gameId\` that \`jumby publish\` writes to \`jumby.config.json\`). The live shell rejects any other ID with \`INCOMPATIBLE_GAME\`. Under \`jumby dev\`, the local shell expects \`gameId\` from \`jumby.config.json\`, or the slug if there is none.
   - \`shellOrigin\` is \`${SHELL_ORIGIN}\` for the live player and the local shell's origin under \`jumby dev\` (read it from \`document.referrer\`). Always pass it: the SDK default (\`https://jumby.gg\`) is not the current player.
3. **Lifecycle, in this order:** \`ready()\` once the first frame is drawn and the title screen accepts input (it dismisses the platform splash); \`start()\` on the first play; \`over()\` when a run ends; \`restart()\` on every replay. Calling \`start()\` twice, or any out-of-order call, throws \`INVALID_LIFECYCLE\`.
4. **Shell events:** \`jumby.on("game.pause")\` freezes simulation, timers and audio; \`"game.resume"\` continues; \`"game.audioMute"\` gives \`{ muted }\` and must silence all sound. The shell sends them for its pause button and around ads.
5. **Input and layout:** fill the viewport, resize the canvas with \`devicePixelRatio\`, support pointer events (touch and mouse) and keyboard, set \`touch-action: none\` on the canvas, and create or resume the \`AudioContext\` inside a game tap or key press.
6. **Progress:** keep best scores and unlocks with \`jumby.save.get(key)\` / \`jumby.save.set(key, json)\`; submit runs with \`jumby.leaderboards.submitScore(id, score)\` when a leaderboard is declared. Saves fall back to local storage outside the shell. In TypeScript with [SDK PR #7](https://github.com/Jumby-Games/jumby-sdk/pull/7) or newer, \`jumby.save.get<T>(key)\` returns \`Promise<T | undefined>\`; the type argument does not validate saved data.

## 3. Reference game (complete and verified)

Orb Dash: drag or use the arrow keys to dodge falling orbs; score rises with survival time. Keep the SDK wiring and the structure (title → playing → over, clamped delta-time loop, resize, input, audio), and replace the gameplay and art with the game you are asked to build.

- **CLI:** replace \`game/index.html\` and \`game/main.js\` with the files below. Keep the scaffold's \`game/jumby-game-id.js\`; the CLI updates it on publish.
- **MCP:** use the same files at the release root. Add \`jumby-game-id.js\` containing \`window.JumbyGameId = "YOUR_GAME_UUID";\` with your assigned UUID, and use the shell origin and SDK URL from \`get_game_requirements\` if they differ from the example.

**index.html**

${fence("html", referenceHtml)}

**main.js**

${fence("js", referenceJs)}

Start and restart respond to \`click\`, so a synthetic DOM click on \`#game\` works in \`jumby dev\` without a \`pointerdown\`. Dragging still uses pointer events; test real input and audio manually if your automation cannot access the cross-origin game frame.

## 4. Make it a real game

- Ship a title screen, the core loop, a clear fail or win state, a score or progress readout, and an instant restart. Difficulty should ramp within the first minute.
- Draw at the canvas's device-pixel size and scale everything from the viewport, so phones and desktops both work; test portrait and landscape.
- Give every action feedback: sound, a flash or shake, a score pop. Keep audio short and generated or bundled locally.
- Keep the build small (aim for under 5 MiB total) and make no network calls besides the SDK.

## 5. Test and fix

CLI route:

${fence("sh", `jumby dev                 # open http://127.0.0.1:4173 (local player shell)
jumby validate --strict   # must pass with no errors or warnings`)}

In the local shell, play a full run and check the **SDK v1 Bridge Events** log shows \`sdk.initialize\`, \`game.ready\`, \`game.start\`, and \`game.over\`; click **Pause** (the game must freeze), **Resume**, and **Mute** (all sound stops). Fix every \`jumby validate\` issue; codes and fixes are in the [CLI guide](${md("cli")}).

MCP route: call \`validate_game\` with the same \`files\` you will publish and fix every error.

## 6. Publish

CLI route:

1. Sign in: \`jumby login\` prints a URL and code for the user to approve in a browser. In CI, set \`JUMBY_TOKEN\` instead.
2. Run \`jumby publish\`. If no \`gameId\` is configured, it creates the game record and saves the assigned UUID to \`jumby.config.json\` before any build. It updates the scaffold's \`jumby-game-id.js\` for static games, uploads the release, and prints the play URL.

MCP route:

1. Call \`publish_game\` with the same \`{ gameId, files: [{ path, content, encoding? }] }\` you validated: \`index.html\` at the root, UTF-8 for source, \`"encoding": "base64"\` for binary assets, at most 250 files and 5 MiB decoded.
2. Optionally call \`update_game\` (description, category, tags, splash colors) and \`set_game_cover\`.

Then open the game's page on ${SHELL_ORIGIN}, confirm it gets past the splash and plays, and report the URL. If it hangs on the splash, the \`gameId\` or \`shellOrigin\` is wrong.

## 7. Optional features

- Levels and the \`"progression": "levels"\` contract: ${md("levels")}
- Leaderboards: ${md("leaderboards")}
- Saves and coins: ${md("saves-and-economy")}
- Rewarded ads: ${md("rewarded-ads")}
- Real-time multiplayer: ${md("multiplayer")}
- Custom loading screens and the splash handoff: ${md("loading-and-splash")}
- Every SDK method and error code: ${md("game-sdk")}
- Everything in one file: ${new URL("/llms-full.txt", site).href}
`;
};

export const GET: APIRoute = async ({ site }) => {
  const docs = await getCollection("docs");
  const links = docs
    .sort(compareDocs)
    .map(({ id, data }) => {
      const url = new URL(`/markdown/${id}.md`, site);
      return `- [${data.title}](${url}): ${data.description}`;
    });

  return new Response(
    [guide(site), "## Documentation", "", ...links, ""].join("\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
};
