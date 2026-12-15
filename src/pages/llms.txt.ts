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

## 1. Choose a route

- **MCP (no installs; best for agents):** connect ${MCP_URL} (OAuth; setup in ${md("mcp")}). Write plain HTML and JavaScript that loads the SDK from ${SDK_BUNDLE}, then publish with the \`create_game\` and \`publish_game\` tools. Use the reference game below as is.
- **CLI (a local repo, Vite + TypeScript):** \`@jumby/cli\` and \`@jumby/game-sdk\` are not on npm yet, so install both from source (Node 20+):

${fence("sh", `git clone https://github.com/Jumby-Games/jumby-sdk
(cd jumby-sdk && npx -y pnpm@9 install --frozen-lockfile && npx -y pnpm@9 build)
git clone https://github.com/Jumby-Games/jumby-cli
(cd jumby-cli && npm ci && npm run build && npm link)
jumby init my-game --yes --name "My Game" --sdk-path ./jumby-sdk/packages/game-sdk
cd my-game`)}

  Templates: \`--template minimal|react|phaser|pixi|three|multiplayer\` (default \`minimal\`: Vite + TypeScript with a placeholder \`src/main.ts\`).

## 2. The contract every Jumby game must meet

1. **Entry and assets:** \`index.html\` at the build root; every asset URL is relative (\`./assets/hit.mp3\`, never \`/assets/hit.mp3\`). No ad-network or tracking scripts: ads go through \`jumby.ads\`.
2. **Initialize once:** \`await jumby.initialize({ gameId, shellOrigin })\` before any other SDK call.
   - \`gameId\` is the UUID Jumby assigned to the game (\`create_game\` result, Studio → Builds → Connect your project, or the \`gameId\` that \`jumby publish\` writes to \`jumby.config.json\`). The live shell rejects any other ID with \`INCOMPATIBLE_GAME\`. Under \`jumby dev\`, the local shell expects \`gameId\` from \`jumby.config.json\`, or the slug if there is none.
   - \`shellOrigin\` is \`${SHELL_ORIGIN}\` for the live player and the local shell's origin under \`jumby dev\` (read it from \`document.referrer\`). Always pass it: the SDK default (\`https://jumby.gg\`) is not the current player.
3. **Lifecycle, in this order:** \`ready()\` once the first frame is drawn and the title screen accepts input (it dismisses the platform splash); \`start()\` on the first play; \`over()\` when a run ends; \`restart()\` on every replay. Calling \`start()\` twice, or any out-of-order call, throws \`INVALID_LIFECYCLE\`.
4. **Shell events:** \`jumby.on("game.pause")\` freezes simulation, timers and audio; \`"game.resume"\` continues; \`"game.audioMute"\` gives \`{ muted }\` and must silence all sound. The shell sends them for its pause button and around ads.
5. **Input and layout:** fill the viewport, resize the canvas with \`devicePixelRatio\`, support pointer events (touch and mouse) and keyboard, set \`touch-action: none\` on the canvas, and create or resume the \`AudioContext\` inside a game tap or key press.
6. **Progress:** keep best scores and unlocks with \`jumby.save.get(key)\` / \`jumby.save.set(key, json)\`; submit runs with \`jumby.leaderboards.submitScore(id, score)\` when a leaderboard is declared. Saves fall back to local storage outside the shell.

## 3. Reference game (complete and verified)

Orb Dash: drag or use the arrow keys to dodge falling orbs; score rises with survival time. These two files are the whole game. They pass the local shell bridge (initialize → ready → start → over, pause, resume, mute, save, leaderboard). Keep the SDK wiring and the structure (title → playing → over, clamped delta-time loop, resize, input, audio), and replace the gameplay and art with the game you are asked to build.

**index.html**

${fence("html", referenceHtml)}

**main.js**

${fence("js", referenceJs)}

On the CLI route, put this logic in \`src/main.ts\`, load \`./src/main.ts\` from \`index.html\` instead of the two script tags, and replace the first lines with:

${fence("ts", `import { jumby } from "@jumby/game-sdk";
import config from "../jumby.config.json"; // add "resolveJsonModule": true to tsconfig.json

const GAME_ID = (config as { gameId?: string }).gameId ?? config.slug;
const SHELL_ORIGIN = import.meta.env.DEV
  ? document.referrer ? new URL(document.referrer).origin : undefined
  : "${SHELL_ORIGIN}";`)}

## 4. Make it a real game

- Ship a title screen, the core loop, a clear fail or win state, a score or progress readout, and an instant restart. Difficulty should ramp within the first minute.
- Draw at the canvas's device-pixel size and scale everything from the viewport, so phones and desktops both work; test portrait and landscape.
- Give every action feedback: sound, a flash or shake, a score pop. Keep audio short and generated or bundled locally.
- Keep the build small (aim for under 5 MiB total) and make no network calls besides the SDK.

## 5. Test and fix

CLI route:

${fence("sh", `jumby dev                 # open http://127.0.0.1:4173 (local player shell)
jumby build
jumby validate --strict   # must pass with no errors or warnings`)}

In the local shell, play a full run and check the **SDK v1 Bridge Events** log shows \`sdk.initialize\`, \`game.ready\`, \`game.start\`, and \`game.over\`; click **Pause** (the game must freeze), **Resume**, and **Mute** (all sound stops). Fix every \`jumby validate\` issue; codes and fixes are in ${md("cli")}.

MCP route: call \`validate_game\` with the same \`files\` you will publish and fix every error.

## 6. Publish

CLI route:

1. Get the real game ID into the build first. Either copy it from Studio (Builds → Connect your project) into \`jumby.config.json\` as \`"gameId"\`, or run \`jumby publish --draft\` once: it creates the game and writes \`gameId\` to the config. \`jumby publish\` builds before it creates a game, so a first publish without a \`gameId\` ships the slug and the live shell rejects it.
2. Sign in: \`jumby login\` prints a URL and code for the user to approve in a browser. In CI, set \`JUMBY_TOKEN\` instead.
3. \`jumby publish --dry-run\`, then \`jumby publish\`. It rebuilds, validates, uploads, and prints the play URL.

MCP route:

1. \`get_game_requirements\` (returns the SDK bundle URL and shell origin), then \`create_game\` with \`{ name, slug }\` (slug: lowercase letters, digits and hyphens). Put the returned \`id\` in \`GAME_ID\`.
2. \`publish_game\` with \`{ gameId, files: [{ path, content, encoding? }] }\`: \`index.html\` at the root, UTF-8 for source, \`"encoding": "base64"\` for binary assets, at most 250 files and 5 MiB decoded.
3. Optionally \`update_game\` (description, category, tags, splash colors) and \`set_game_cover\`.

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
