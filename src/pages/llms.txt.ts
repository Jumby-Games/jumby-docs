import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { compareDocs } from "../docs-navigation.mjs";
import referenceHtml from "../examples/pulse-break/index.html?raw";
import referenceJs from "../examples/pulse-break/main.js?raw";
import referenceEngine from "../examples/pulse-break/engine.js?raw";

const SHELL_ORIGIN = "https://jumby.games";
const SDK_BUNDLE = "https://runtime.jumby.app/sdk/v1/jumby-sdk.global.js";
const MCP_URL = "https://mcp.jumby.games/mcp";

const fence = (lang: string, code: string) => ["```" + lang, code.trimEnd(), "```"].join("\n");

const guide = (site: URL | undefined) => {
  const md = (id: string) => new URL(`/markdown/${id}.md`, site).href;
  return `# Jumby: build and publish a browser game

> Jumby runs HTML5 games inside a player shell (a sandboxed iframe). A game is a static web build, index.html plus relative assets, that talks to the shell through the Jumby Game SDK. This file is the complete recipe for an AI coding agent: follow it top to bottom and you ship a playable game, not a placeholder.

Human starting points: [Quickstart](${md("quickstart")}), [Concepts](${md("concepts")}), [Prompt Library](${md("prompt-library")}). Try the [SDK Playground](${new URL("/sdk-playground/", site).href}) for an interactive, local-only shell simulation; it does not publish games or write production scores.

## 1. Choose how to publish, not a different game stack

Both routes use the same zero-build plain HTML and JavaScript game and load the hosted SDK from ${SDK_BUNDLE} as \`window.JumbySDK\`. Do not add Vite, TypeScript, a package install, or a build step for the game unless the user asks for a different stack.

- **MCP (no installs):** connect ${MCP_URL} (OAuth; setup in ${md("mcp")}). Call \`list_skills\` and choose a [Jumby skill](${md("agent-skills")}) by \`category\` and \`tags\`: \`platform\` for Jumby's contract, \`renderer\` for your stack, \`craft\` for polish, and \`quality\` for validation and triage. Call \`read_skill\` with \`{ slug, files? }\`; pass paths from \`referencedFiles\` to include them. Use the prompt picker or \`prompts/list\` and \`prompts/get\` for \`create-jumby-game\`, \`add-levels\`, \`add-multiplayer\`, \`debug-game-funnel\`, or \`fix-my-game\`.

  Call \`get_game_requirements\` for the SDK bundle URL and shell origin, then \`create_game\` with \`{ name, slug }\` if you need a game UUID. Use a unique slug of at most 63 characters, with lowercase letters and digits separated by single hyphens. Platform host labels such as \`runtime\` and \`api\` are reserved.
- **CLI (local project):** install the CLI from source (Node 20+). Only the CLI itself needs to be built.

${fence("sh", `git clone https://github.com/Jumby-Games/jumby-cli
(cd jumby-cli && npm ci && npm run build && npm link)
jumby init my-game --yes --name "My Game"
cd my-game`)}

  \`jumby init\` puts the game in \`game/\`; no SDK clone is needed. Vite + TypeScript is opt-in through \`--template minimal\` or an engine template; those templates already set \`resolveJsonModule: true\` to import \`jumby.config.json\`. See the [CLI guide](${md("cli")}) for details.

  Discover the same skills with \`jumby skills list --json\`, then read the relevant Markdown with \`jumby skills read <slug> [file...] [--json]\`. No login is required for skills; pass referenced file paths after the slug to include them.

## 2. The contract every Jumby game must meet

1. **Entry and assets:** \`index.html\` at the build root; every asset URL is relative (\`./assets/hit.mp3\`, never \`/assets/hit.mp3\`). No ad-network or tracking scripts: ads go through \`jumby.ads\`.
2. **Initialize once:** \`await jumby.initialize({ gameId, shellOrigin })\` before reporting lifecycle events or using SDK features.
   - \`gameId\` is the UUID Jumby assigned to the game (\`create_game\` result, Studio → Builds → Connect your project, or the \`gameId\` that \`jumby publish\` writes to \`jumby.config.json\`). The live shell rejects any other ID with \`INCOMPATIBLE_GAME\`. Under \`jumby dev\`, the local shell expects \`gameId\` from \`jumby.config.json\`, or the slug if there is none.
   - \`shellOrigin\` defaults to \`${SHELL_ORIGIN}\`. Under \`jumby dev\`, pass the local shell's origin (read it from \`document.referrer\`).
   - The published game frame runs at \`https://<slug>.jumby.app\`, not the shell origin. Hosted playtest drafts and the SDK script still use \`https://runtime.jumby.app\`. See the [iframe bridge](${md("iframe-bridge")}).
3. **Lifecycle, in this order:** \`ready()\` once the first frame is drawn and the title screen accepts input (it dismisses the platform splash); \`start()\` on the first play; \`over()\` when a run ends; \`restart()\` on every replay. Calling \`start()\` twice, or any out-of-order call, throws \`INVALID_LIFECYCLE\`.
4. **Shell events:** \`jumby.on("game.pause")\` freezes simulation, timers and audio; \`"game.resume"\` continues; \`"game.audioMute"\` gives \`{ muted }\` and must silence all sound. The shell sends them for its pause button and around ads.
5. **Input and layout:** fill the viewport, resize the canvas with \`devicePixelRatio\`, support pointer events (touch and mouse) and keyboard, set \`touch-action: none\` on the canvas, and create or resume the \`AudioContext\` inside a game tap or key press.
6. **Progress:** keep personal bests and unlocks with \`jumby.save.get(key)\` / \`jumby.save.set(key, json)\`. Saves are best-effort; shell requests have bounded timeouts and saves fall back to local storage outside the shell. With save batching, rapid cloud writes to the same key can be coalesced. In TypeScript, \`jumby.save.get<T>(key)\` returns \`Promise<T | undefined>\`; the type argument does not validate saved data.
7. **Rewarded Continue:** after a fail, if \`jumby.ads.isAvailable("rewarded")\`, offer an opt-in Continue that calls \`await jumby.ads.showRewarded({ placement: "continue" })\`. Continue the same run at most once and only if \`completed\` is true. If the ad is skipped, fails, or doesn't complete, keep the final score, call \`jumby.over()\` once, and remove Continue. Also call it once if the player restarts or leaves the fail screen without continuing; a fresh restart calls \`jumby.restart()\` only after the old run ends.
8. **Commercial breaks:** every third fresh restart, call \`jumby.restart()\` first (the shell accepts commercials only in the running phase), then request \`await jumby.ads.showCommercial()\` if \`jumby.ads.isAvailable("commercial")\`. Freeze play, block duplicate requests, and silence game audio while either ad request is pending. Honor shell pause/mute and return control when the request ends even if skipped, unavailable, or rejected.
9. **Score challenges:** offer a share button after a run or failed attempt. Call \`await jumby.share.createUrl({ challengeScore: String(score) })\` and let the player copy the link, or continue normally if it returns \`null\` or fails. On load, read \`await jumby.share.getParam("challengeScore")\` (not the iframe URL), validate the text as a nonnegative safe integer, and show the score to beat. A link is a challenge, not a verified score.

## 3. Reference game (complete and verified)

Pulse Break: a neon brick breaker with combo scoring, generated sound, hitstop, particles, and keyboard/touch input. Keep the SDK wiring, one-time rewarded Continue, commercial break cadence, and score challenge; replace the gameplay and art with the game you are asked to build.

- **CLI:** put all three files below in \`game/\`. Keep the scaffold's \`game/jumby-game-id.js\`; the CLI updates it on publish.
- **MCP:** use the same files at the release root. Add \`jumby-game-id.js\` containing \`window.JumbyGameId = "YOUR_GAME_UUID";\` with your assigned UUID, and use the shell origin and SDK URL from \`get_game_requirements\` if they differ from the example.

**index.html**

${fence("html", referenceHtml)}

**main.js**

${fence("js", referenceJs)}

**engine.js**

${fence("js", referenceEngine)}

The reference's optional leaderboard action uses the demo ID \`pulse-break\`; replace it with a configured leaderboard ID in your game code, or omit that feature. The first accepted live score creates the board; the docs-only \`pulse-command\` listener is for sandbox controls.

Start and restart respond to \`click\`, so a synthetic DOM click on \`#game\` works in \`jumby dev\` without a \`pointerdown\`. Dragging still uses pointer events; test real input and audio manually if your automation cannot access the cross-origin game frame.

## 4. Make it a real game

- Ship a title screen, the core loop, a clear fail or win state, a score or progress readout, and an instant restart. Difficulty should ramp within the first minute.
- Draw at the canvas's device-pixel size and scale everything from the viewport, so phones and desktops both work; test portrait and landscape.
- Give every action feedback: sound, a flash or shake, a score pop. Keep audio short and generated or bundled locally.
- Keep the build small (aim for under 5 MiB total) and make no network calls besides the SDK.

## 5. Playtest, test, and fix

Playtest drafts before publishing to the public catalogue.

For a reported problem, pass \`{ symptom, gameId? }\` to the \`fix-my-game\` MCP prompt, or read \`jumby-skill-router\` by slug. Reproduce the issue, pick one guide, and retest the same scene and device. The craft guides cover readability (\`jumby-art-direction-and-3d-readability\`), phone performance and sound (\`jumby-mobile-performance-and-audio\`), and controls, feedback, and replay (\`jumby-core-feel-and-retention\`).

CLI route:

${fence("sh", `jumby dev                 # open http://127.0.0.1:4173 (Jumby Playtest stage)
jumby validate --strict   # must pass with no errors or warnings`)}

\`jumby dev\` opens the game-first **Jumby Playtest** stage with a top pill bar (Desktop/Mobile viewport, Mute, Pause, Reset Save), adaptive controls (Level Picker + Play Level + Unlock All, Grant Currency, and Open 2nd Tab when the game uses levels, economy, or multiplayer), a **Playtest notes** box with **Copy Notes**, and a collapsed **Inspector** drawer (opened via the green/red health dot) containing ad toggles, player sign-in, and the SDK v1 bridge event log. Play a full run, confirm the Inspector log shows \`sdk.initialize\`, \`game.ready\`, \`game.start\`, and \`game.over\`, and verify **Pause** (freezes play), **Resume**, and **Mute** (silences all sound). Fix every \`jumby validate\` issue; see the [CLI guide](${md("cli")}) for flags and release limits.

Test both ad outcomes in the Inspector: skipping a rewarded ad ends the run and removes Continue; completing it preserves the score and clears the danger once per run. Check that the third fresh restart pauses for a commercial request and plays afterward. Copy a challenge link after a fail and open it in the hosted player to confirm the target appears.

MCP route:

1. Call \`validate_game\` with your \`{ gameId, files }\` and fix every error.
2. Call \`playtest_game\` with the same \`{ gameId, files }\` to upload a private draft (\`status: "preview"\`) and get a 14-day shareable \`/playtest/<token>\` link without listing the game publicly.
3. Share the \`playtestUrl\` with the user so they can playtest on desktop/mobile, jump between levels, and leave notes on the stage.
4. Call \`get_playtest_feedback\` with \`{ gameId, playtestId?, limit? }\` to read saved creator notes and runtime errors, then iterate with \`playtest_game\` until ready.

In hosted Playtest, open **Inspector** from the health indicator to see **SDK diagnostics** for malformed bridge messages and failed requests or commands. **Reload** clears them.

For SDK-side debugging, initialize with \`diagnostics: true\` or \`onDiagnostic\` to see optional bridge fallbacks, or use \`strict: true\` to reject instead. See the [SDK reference](${md("game-sdk")}) for \`JumbyErrorCode\`, \`JumbyError.is(...)\`, \`isJumbyError\`, and shared \`@jumby/protocol\` validation.

## 6. Publish

Stop at a private Playtest and wait for explicit owner approval before releasing the game.

CLI route:

1. Sign in: \`jumby login\` prints a URL and code for the user to approve in a browser. In CI, set \`JUMBY_TOKEN\` instead.
2. Run \`jumby publish\`. If no \`gameId\` is configured, it creates the game record and saves the assigned UUID to \`jumby.config.json\` before any build. It updates the scaffold's \`jumby-game-id.js\` for static games, uploads the release, and prints the play URL.

MCP route:

1. Once a playtest draft looks good, the game owner can click **Promote to Live** directly on the \`/playtest/<token>\` stage, or you can call \`publish_game\` with the validated \`{ gameId, files: [{ path, content, encoding? }] }\`: \`index.html\` at the root, UTF-8 for source, \`"encoding": "base64"\` for binary assets, at most 250 files and 5 MiB decoded.
2. Optionally call \`update_game\` (description, category, tags, splash colors) and \`set_game_cover\`.

Then open the game's page on ${SHELL_ORIGIN}, confirm it gets past the splash and plays, and report the URL. If it hangs on the splash, check assets, \`gameId\`, \`shellOrigin\`, and whether initialization reaches \`ready()\`. Keep a root \`index.html\` and at most 250 files for a playable artifact upload; a ZIP build is not served by the hosted runtime. See the [publishing lifecycle](${md("publishing")}).

After release, open [Studio Analytics](${md("analytics")}) on the game's **Analytics** tab (7, 30, or 90 days). The player supplies automatic shell telemetry for loading and start conversion, active playtime, replays, ads, score challenges, and runtime health. Don't send duplicate custom events. Use \`get_game_analytics\`, \`get_level_funnel\`, or \`get_runtime_errors\` for an agent-led investigation.

## 7. Conditional features: use only when the game calls for them

- **Levels:** for persistent stages, progression, or daily challenges, set \`"progression": "levels"\` in \`jumby.config.json\`. Use \`jumby.levels.configure(options?: LevelsOptions): void\` (each \`LevelDefinition\` accepts an optional \`name\` for the Playtest level picker), then \`jumby.levels.current(): Promise<string | undefined>\`, \`jumby.levels.start(id: string): Promise<LevelRecord>\`, \`jumby.levels.complete(id: string, metrics?: LevelMetrics): Promise<LevelRecord>\`, and \`jumby.levels.fail(id: string): Promise<void>\`. Save checkpoints at milestones, stop checkpointing on finish, and paint stage-clear UI before calling \`levels.complete()\` in the background. Completion is best-effort; on success it clears the checkpoint without \`clearCheckpoint()\`. See the [levels guide](${md("levels")}) for checkpoints, streaks, hints, and skips.
- **Economy:** for persistent currency, inventory, or a shop, use \`jumby.economy.getState(): Promise<EconomyState>\`, \`jumby.economy.setState(value: EconomyState): Promise<void>\`, \`jumby.economy.changeCurrency(currency: string, delta: number): Promise<number>\`, and \`jumby.economy.purchaseItem(options: PurchaseItemOptions): Promise<boolean>\`. Purchase options are \`{ itemId: string; currency: string; price: number; quantity?: number }\`; grant the item only if the call returns true. See [saves and economy](${md("saves-and-economy")}).
- **Playtest hooks:** \`jumby.levels\` and \`jumby.economy\` automatically report state to Jumby Playtest when \`"playtest"\` is granted; call \`jumby.playtest.register({ onJumpToLevel?, onUnlockAll?, onResetProgress?, onGrantCurrency? }): () => void\` so the Playtest stage can jump levels, unlock all, reset progress, or grant currency without affecting live gameplay. See [Playtest in the SDK reference](${md("game-sdk")}).
- **Leaderboards:** only for games that need ranked competition and have a configured board. Use \`jumby.leaderboards.submitScore(leaderboardId: string, score: number, periodKey?: string): Promise<boolean>\`, \`jumby.leaderboards.getTopScores(leaderboardId: string, options?: Omit<LeaderboardQuery, "leaderboardId"> & { limit?: number }): Promise<LeaderboardEntry[]>\`, and \`jumby.leaderboards.getPlayerRank(leaderboardId: string, periodKey?: string): Promise<LeaderboardEntry | null>\`. See the [leaderboards guide](${md("leaderboards")}).
- **Loading progress:** if assets require a measurable load, use \`jumby.loadingStart(): void\`, then \`jumby.loadingProgress(progress: number): void\` with real progress from 0 to 1, then \`jumby.loadingFinished(): void\`. Call \`ready()\` after loading for the platform-only splash, or once your own loading screen is visible for an early handoff. See [loading and splash](${md("loading-and-splash")}).
- **Multiplayer:** only for real-time shared play. Use \`jumby.multiplayer.createRoom(options?: MultiplayerCreateRoomOptions): Promise<MultiplayerRoom | null>\`, \`jumby.multiplayer.joinRoom(codeOrRoomId: string): Promise<MultiplayerRoom | null>\`, \`jumby.multiplayer.quickMatch(options?: MultiplayerQuickMatchOptions): Promise<MultiplayerRoom | null>\`, or \`jumby.multiplayer.listRooms(): Promise<MultiplayerRoomListing[]>\`. Handle unavailable rooms and call \`room.leave(): void\` when leaving. See the [multiplayer guide](${md("multiplayer")}) for room state and messaging.

The SDK refreshes the room ticket automatically when reconnecting to an established hosted room. Rebuild your UI from the room snapshot after reconnecting.

For more, see the [rewarded ads guide](${md("rewarded-ads")}), the [full SDK reference](${md("game-sdk")}), or [all guides in one file](${new URL("/llms-full.txt", site).href}).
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
