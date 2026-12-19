import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { exportMarkdown } from "../src/export-markdown.mjs";
import { buildGamePrompt } from "../src/game-prompt.mjs";
import worker from "../src/worker.js";

const source = new URL("../src/content/docs/", import.meta.url);
const dist = new URL("../dist/", import.meta.url);
const docs = [
  "index",
  "quickstart",
  "agent-skills",
  "mcp",
  "player-integration",
  "loading-and-splash",
  "saves-and-economy",
  "levels",
  "leaderboards",
  "rewarded-ads",
  "multiplayer",
  "publishing",
  "analytics",
  "game-sdk",
  "iframe-bridge",
  "cli",
];

test("the build includes all required guides", async () => {
  for (const slug of docs) {
    const path = slug === "index" ? "index.html" : `${slug}/index.html`;
    const html = await readFile(new URL(path, dist), "utf8");
    assert.match(html, /<main\b/, path);
    assert.doesNotMatch(html, /href="https:\/\/github\.com\/Jumby-Games\/jumby-core\b/i, path);
    if (slug === "index") {
      assert.doesNotMatch(html, /<jumby-doc-actions\b|>Copy page<\/span>/, path);
    } else {
      assert.ok(html.includes(`data-markdown="/${slug}.md"`), path);
      assert.match(html, />Copy page<\/span>\s*<\/button>/, path);
      assert.match(html, /<svg class="copy-icon"[^>]*aria-hidden="true"/, path);
      assert.match(html, /<svg class="check-icon"[^>]*aria-hidden="true"/, path);
      assert.match(html, /<div class="doc-title"[^>]*>\s*<h1[^>]*>[^<]+<\/h1>\s*<jumby-doc-actions\b/, path);
    }
    assert.match(html, /<a href="\/" class="site-title" aria-label="Jumby Docs"/, path);
    assert.match(html, /<svg\b[^>]*class="wordmark"[^>]*>[\s\S]*?<title>Jumby<\/title>/, path);
    assert.match(html, /<link rel="shortcut icon" href="\/brand\/jumby-mascot-avatar\.png" type="image\/png"/, path);
    assert.match(html.split("</head>")[0], /<script>\s*document\.documentElement\.dataset\.theme = "dark";\s*<\/script>/, path);
    assert.doesNotMatch(html, /<starlight-theme-select\b|starlight-theme/, path);
  }
  await readFile(new URL("brand/jumby-mascot-avatar.png", dist));
});

test("the landing page renders the Jumby hero and links to the guides", async () => {
  const html = await readFile(new URL("index.html", dist), "utf8");
  assert.match(html, /<h1 id="_top">Build games for Jumby<\/h1>/);
  assert.match(html, /src="\/brand\/jumby-mascot-island\.webp"/);
  await readFile(new URL("brand/jumby-mascot-island.webp", dist));
  const content = html.split('<div class="sl-markdown-content">')[1];
  for (const slug of docs.slice(1)) {
    assert.ok(content?.includes(`href="/${slug}/"`), slug);
  }
});

test("static text exports declare UTF-8 in the deployed headers", async () => {
  const headers = await readFile(new URL("_headers", dist), "utf8");
  const rules = headers.trimEnd().split(/\n\s*\n/);
  for (const path of ["/llms.txt", "/llms-full.txt"]) {
    assert.ok(rules.includes(`${path}\n  Content-Type: text/plain; charset=utf-8`), path);
  }
});

test("llms-full.txt concatenates every guide without YAML front matter", async () => {
  const sections = [];
  const files = (await readdir(source)).filter((file) => /\.mdx?$/.test(file));
  const ordered = docs.map((slug) => files.find((file) => file.replace(/\.mdx?$/, "") === slug));
  assert.deepEqual(files.sort(), [...ordered].sort());

  for (const file of ordered) {
    const original = await readFile(new URL(file, source), "utf8");
    const [, title, body] = original.match(/^---\ntitle: ([^\n]+)\n[\s\S]*?\n---\n([\s\S]*)$/) ?? [];
    assert.ok(title && body, file);
    const slug = file.replace(/\.mdx?$/, "");
    const route = slug === "index" ? "/" : `/${slug}/`;
    sections.push(`# ${title}\n\nSource: https://docs.jumby.games${route}\n\n${exportMarkdown(body).trim()}`);
  }

  const full = await readFile(new URL("llms-full.txt", dist), "utf8");
  assert.equal(full, sections.join("\n\n---\n\n") + "\n");
});

test("llms.txt indexes clean Markdown exports for every guide", async () => {
  const index = await readFile(new URL("llms.txt", dist), "utf8");
  const reference = await readFile(new URL("../src/examples/orb-dash/main.js", import.meta.url), "utf8");
  assert.ok(index.startsWith("# Jumby: build and publish a browser game\n"));
  for (const term of ["fix-my-game", "jumby-mobile-performance-and-audio", "Studio Analytics", "automatic shell telemetry", "<slug>.jumby.app"]) {
    assert.ok(index.includes(term), term);
  }
  assert.ok(index.includes("```js\n" + reference.trimEnd() + "\n```"));
  for (const term of ["jumby.initialize({ gameId: GAME_ID, shellOrigin: SHELL_ORIGIN })", 'jumby init my-game --yes --name "My Game"', "game/jumby-game-id.js", "resolveJsonModule: true", "jumby.save.get<T>(key)", "jumby validate --strict", "jumby publish", "playtest_game", "get_playtest_feedback", "/playtest/<token>", "Promote to Live", "publish_game", "INCOMPATIBLE_GAME"]) {
    assert.ok(index.includes(term), term);
  }
  assert.match(index, /<script src="\.\/jumby-game-id\.js"><\/script>\s*<script type="module" src="\.\/main\.js">/);
  const [defaults, conditional] = index.split("## 7. Conditional features:");
  for (const call of ["ads.showRewarded(", "ads.showCommercial(", "share.createUrl(", "share.getParam("]) {
    assert.ok(defaults.includes(call), call);
    assert.ok(reference.includes(call), call);
  }
  assert.doesNotMatch(defaults, /jumby\.leaderboards\./);
  assert.doesNotMatch(reference, /leaderboards/);
  for (const signature of [
    "jumby.levels.complete(id: string, metrics?: LevelMetrics): Promise<LevelRecord>",
    "jumby.economy.purchaseItem(options: PurchaseItemOptions): Promise<boolean>",
    "jumby.playtest.register({ onJumpToLevel?, onUnlockAll?, onResetProgress?, onGrantCurrency? }): () => void",
    "jumby.leaderboards.getPlayerRank(leaderboardId: string, periodKey?: string): Promise<LeaderboardEntry | null>",
    "jumby.loadingProgress(progress: number): void",
    "jumby.multiplayer.joinRoom(codeOrRoomId: string): Promise<MultiplayerRoom | null>",
  ]) {
    assert.ok(conditional.includes(signature), signature);
  }
  const guides = await Promise.all(["quickstart", "cli"].map((slug) =>
    readFile(new URL(`markdown/${slug}.md`, dist), "utf8")));
  for (const page of [index, ...guides]) {
    assert.doesNotMatch(page, /jumby publish --draft|git clone https:\/\/github\.com\/Jumby-Games\/jumby-sdk/);
    assert.match(page, /jumby init my-game --yes --name "My Game"/);
  }
  assert.ok(index.indexOf("## Documentation") > index.indexOf("## 6. Publish"));
  assert.deepEqual(
    [...index.matchAll(/^- \[[^\]]+\]\(https:\/\/docs\.jumby\.games\/markdown\/([^/]+)\.md\)/gm)].map((match) => match[1]),
    docs,
  );

  for (const file of await readdir(source)) {
    if (!/\.mdx?$/.test(file)) continue;

    const name = file.replace(/\.mdx$/, ".md");
    assert.ok(index.includes(`(https://docs.jumby.games/markdown/${name})`), file);
    const original = await readFile(new URL(file, source), "utf8");
    const exported = await readFile(new URL(`markdown/${name}`, dist), "utf8");
    assert.equal(exported, exportMarkdown(original), file);
  }
});

async function loadOrbDash({ challenge = null, rewarded = false, commercial = false } = {}) {
  const reference = await readFile(new URL("../src/examples/orb-dash/main.js", import.meta.url), "utf8");
  const canvas = new EventTarget();
  const page = new EventTarget();
  const elements = new Map(["#game", "#actions", "#continue", "#share", "#action-status", "#share-url"]
    .map((id) => [id, id === "#game" ? canvas : new EventTarget()]));
  elements.get("#actions").hidden = true;
  elements.get("#share-url").select = () => {};
  const events = [];
  let labels = [], frame, now = 0, completeAd;
  const jumby = {
    initialize({ gameId }) { events.push(gameId); },
    on() {},
    save: { get: async () => undefined, set: async () => {} },
    ready() { events.push("ready"); },
    start() { events.push("start"); },
    over() { events.push("over"); },
    restart() { events.push("restart"); },
    ads: {
      isAvailable: (kind) => kind === "rewarded" ? rewarded : commercial,
      showRewarded: ({ placement }) => {
        events.push(placement);
        return new Promise((resolve) => { completeAd = resolve; });
      },
      showCommercial: () => {
        events.push("commercial");
        return new Promise((resolve) => { completeAd = resolve; });
      },
    },
    share: {
      getParam: async (name) => name === "challengeScore" ? challenge : null,
      createUrl: async ({ challengeScore }) => `https://example.com/game?challengeScore=${challengeScore}`,
    },
  };
  Object.assign(canvas, {
    clientWidth: 300,
    clientHeight: 300,
    getContext: () => ({
      fillRect() {}, beginPath() {}, arc() {}, fill() {}, fillText(text) { labels.push(text); },
    }),
  });
  await runInNewContext(`(async () => { ${reference} })()`, {
    window: { JumbySDK: jumby, JumbyGameId: "my-game" },
    location: { hostname: "127.0.0.1" },
    document: { querySelector: (id) => elements.get(id), referrer: "" },
    devicePixelRatio: 1,
    addEventListener: page.addEventListener.bind(page),
    requestAnimationFrame(fn) { frame = fn; },
    performance: { now: () => now },
    Math: Object.create(Math, { random: { value: () => 0.5 } }),
    AudioContext: class {
      resume() {}
      suspend() {}
      createOscillator() { return { frequency: {}, connect: (gain) => gain, start() {}, stop() {} }; }
      createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    },
  });
  return {
    canvas, elements, events, page,
    tick(count = 1) {
      for (let i = 0; i < count; i++) {
        labels = [];
        frame(now += 50);
      }
      return labels;
    },
    async finishAd(completed) {
      completeAd({ completed });
      await new Promise(setImmediate);
    },
  };
}

test("Orb Dash can start from a synthetic click without a pointer event", async () => {
  const { canvas, events } = await loadOrbDash();
  canvas.dispatchEvent(new Event("click"));
  canvas.dispatchEvent(new Event("click"));
  assert.deepEqual(events, ["my-game", "ready", "start"]);
});

test("Orb Dash continues a failed run only once and only after a completed ad", async () => {
  const game = await loadOrbDash({ rewarded: true });
  const button = game.elements.get("#continue");
  game.canvas.dispatchEvent(new Event("click"));
  assert.ok(game.tick(70).includes("Game over"));
  assert.equal(button.hidden, false);
  button.dispatchEvent(new Event("click"));
  button.dispatchEvent(new Event("click"));
  game.canvas.dispatchEvent(new Event("click"));
  assert.deepEqual(game.events, ["my-game", "ready", "start", "continue"]);
  await game.finishAd(true);
  assert.match(game.tick()[0], /^Score 2\d /);
  assert.equal(game.elements.get("#actions").hidden, true);
  assert.ok(game.tick(70).includes("Game over"));
  assert.equal(button.hidden, true);
  assert.deepEqual(game.events, ["my-game", "ready", "start", "continue", "over"]);
});

test("Orb Dash ends a skipped reward once, keeps the score, and offers restart", async () => {
  const game = await loadOrbDash({ rewarded: true });
  const button = game.elements.get("#continue");
  game.canvas.dispatchEvent(new Event("click"));
  const [finalScore] = game.tick(70);
  button.dispatchEvent(new Event("click"));
  await game.finishAd(false);
  const labels = game.tick();
  assert.equal(labels[0], finalScore);
  assert.ok(labels.includes("Tap or press Space to restart"));
  assert.equal(button.hidden, true);
  button.dispatchEvent(new Event("click"));
  game.page.dispatchEvent(new Event("pagehide"));
  game.canvas.dispatchEvent(new Event("click"));
  assert.deepEqual(game.events, ["my-game", "ready", "start", "continue", "over", "restart"]);
});

test("Orb Dash ends a failed run exactly once when restarting or leaving without an ad", async () => {
  for (const leaving of [false, true]) {
    const game = await loadOrbDash({ rewarded: true });
    game.canvas.dispatchEvent(new Event("click"));
    assert.ok(game.tick(70).includes("Game over"));
    assert.equal(game.elements.get("#continue").hidden, false);
    assert.deepEqual(game.events, ["my-game", "ready", "start"]);
    if (leaving) {
      game.page.dispatchEvent(new Event("pagehide"));
      game.page.dispatchEvent(new Event("pagehide"));
      assert.deepEqual(game.events, ["my-game", "ready", "start", "over"]);
      assert.equal(game.elements.get("#continue").hidden, true);
    }
    game.canvas.dispatchEvent(new Event("click"));
    assert.deepEqual(game.events, ["my-game", "ready", "start", "over", "restart"]);
  }
});

test("Orb Dash freezes play for a commercial on every third restart", async () => {
  const game = await loadOrbDash({ commercial: true });
  game.canvas.dispatchEvent(new Event("click"));
  for (let i = 0; i < 3; i++) {
    assert.ok(game.tick(70).includes("Game over"));
    game.canvas.dispatchEvent(new Event("click"));
  }
  assert.deepEqual(game.events, ["my-game", "ready", "start", "over", "restart", "over", "restart", "over", "restart", "commercial"]);
  assert.match(game.tick(70)[0], /^Score 0 /);
  await game.finishAd(false);
  assert.match(game.tick(10)[0], /^Score 5 /);
});

test("Orb Dash reads the challenge target and offers a shareable score link", async () => {
  const game = await loadOrbDash({ challenge: "3" });
  assert.ok(game.tick().includes("Challenge: beat 3"));
  game.canvas.dispatchEvent(new Event("click"));
  assert.ok(game.tick(70).includes("Challenge beaten!"));
  assert.equal(game.elements.get("#continue").hidden, true);
  game.elements.get("#share").dispatchEvent(new Event("click"));
  await new Promise(setImmediate);
  const url = game.elements.get("#share-url");
  assert.equal(url.hidden, false);
  assert.match(url.value, /^https:\/\/example\.com\/game\?challengeScore=\d+$/);
  const invalid = await loadOrbDash({ challenge: "Infinity" });
  assert.ok(invalid.tick().every((text) => !text.includes("Challenge")));
});

test("agent skills are discoverable through the CLI and MCP", async () => {
  for (const slug of ["agent-skills", "cli", "llms.txt"]) {
    const path = slug === "llms.txt" ? slug : `${slug}/index.html`;
    const body = await readFile(new URL(path, dist), "utf8");
    const output = slug === "llms.txt" ? body : body.replace(/<[^>]*>/g, "")
      .replace(/&(?:lt|#x3c|#60);/gi, "<")
      .replace(/&(?:gt|#x3e|#62);/gi, ">");
    const terms = [
      "category", "tags", "jumby skills list --json", "jumby skills read <slug> [file...] [--json]",
      "list_skills", "read_skill", "No login",
    ];
    for (const term of terms) {
      assert.ok(output.includes(term), `${path}: ${term}`);
    }
  }
});

test("docs lead with a snippet and end with one next step", async () => {
  for (const slug of docs) {
    const markdown = await readFile(new URL(`markdown/${slug}.md`, dist), "utf8");
    const body = markdown.replace(/^---\n[\s\S]*?\n---\n\s*/, "");
    const first = body.match(/^(?:\*\*[^*\n]+\*\*\s+)?```[^\n]*\n([\s\S]*?)\n```/);
    assert.ok(first, slug);
    assert.ok(first[1].split("\n").length <= 10, slug);
    assert.equal([...body.matchAll(/^\*\*Next step:\*\*/gm)].length, 1, slug);
    assert.match(body.trimEnd(), /\*\*Next step:\*\* \[[^\]]+\]\(\/[^)]+\)\.$/, slug);
    assert.doesNotMatch(body, /github\.com\/Jumby-Games\/jumby-core|<\/?(?:Tabs|TabItem|CopyPrompt)\b/i, slug);
    const prose = body.replace(/^```[^\n]*\n[\s\S]*?^```/gm, "");
    for (const paragraph of prose.split(/\n\s*\n/)) {
      const line = paragraph.trim();
      if (!line || /^(?:[#|*-]|\d+\.)/.test(line)) continue;
      const words = line.replace(/`[^`]+`|\[[^\]]+\]\([^)]+\)/g, "term");
      assert.ok((words.match(/[.!?](?=\s+[A-Z]|$)/g) ?? []).length <= 2, slug + ": " + line);
    }
  }
});

test("Levels links to the CLI progression contract in the Markdown exports", async () => {
  for (const slug of ["levels", "game-sdk"]) {
    const markdown = await readFile(new URL(`markdown/${slug}.md`, dist), "utf8");
    assert.match(markdown, /`"progression": "levels"`/);
    assert.match(markdown, /\]\(\/cli\/#progression-validation\)/);
  }
  const cli = await readFile(new URL("markdown/cli.md", dist), "utf8");
  assert.match(cli, /\| `SDK_LEVELS_MISSING` \| `jumby validate` reports an error/);
});

test("MCP exports the connection tabs, tools, prompts, and browser SDK URL", async () => {
  const html = await readFile(new URL("mcp/index.html", dist), "utf8");
  const markdown = await readFile(new URL("markdown/mcp.md", dist), "utf8");
  for (const label of ["Claude Desktop", "Cursor", "Claude Code"]) {
    assert.ok(html.includes(`>${label}</a>`), label);
    assert.ok(markdown.split(`**${label}**`)[1]?.trimStart().startsWith("```"), label);
  }
  const rows = (section) => [...section.matchAll(/^\| `([^`]+)` \|/gm)].map(([, name]) => name);
  const [tools, prompts] = markdown.split("## Tool catalog")[1].split("## MCP prompts");
  assert.deepEqual(rows(tools), [
    "list_games", "get_game", "create_game", "update_game", "get_game_requirements",
    "list_skills", "read_skill",
    "get_sdk_documentation", "validate_game", "get_build_status", "get_publish_status",
    "playtest_game", "get_playtest_feedback",
    "publish_game", "unpublish_game", "delete_game", "set_game_cover", "rollback_release", "get_game_analytics",
    "get_level_funnel", "get_runtime_errors", "get_leaderboard", "reset_test_save",
  ]);
  assert.deepEqual(rows(prompts), [
    "create-jumby-game", "add-levels", "add-multiplayer", "debug-game-funnel", "fix-my-game",
  ]);
  assert.ok(markdown.includes("https://mcp.jumby.games/mcp"));
  assert.ok(markdown.includes("https://runtime.jumby.app/sdk/v1/jumby-sdk.global.js"));
});

test("Quickstart has a copyable prompt and the three stack tabs export as labeled code", async () => {
  const quickstart = await readFile(new URL("quickstart/index.html", dist), "utf8");
  assert.match(quickstart, /<jumby-copy-prompt\b[\s\S]+?Copy prompt[\s\S]+?Build and publish a complete, playable browser game[\s\S]+?\/llms\.txt/);
  const html = await readFile(new URL("player-integration/index.html", dist), "utf8");
  const markdown = await readFile(new URL("markdown/player-integration.md", dist), "utf8");
  for (const label of ["Vanilla JS", "Phaser", "Three.js"]) {
    assert.ok(html.includes(`>${label}</a>`), label);
    const afterLabel = markdown.split(`**${label}**`)[1];
    assert.ok(afterLabel?.trimStart().startsWith("```js"), label);
  }
});

test("plain-text, Markdown and JSON exports are served as UTF-8", async () => {
  const headers = await readFile(new URL("_headers", dist), "utf8");
  const types = {
    "/*.md": "text/markdown",
    "/.well-known/*": "application/json",
    "/llms.txt": "text/plain",
    "/llms-full.txt": "text/plain",
  };
  for (const [route, type] of Object.entries(types)) {
    assert.match(headers, new RegExp(`^${route.replace(/[.*]/g, "\\$&")}\n  Content-Type: ${type}; charset=utf-8$`, "m"), route);
  }
});

test("Quickstart and SDK docs embed the unmodified Orb Dash game and SDK inspector", async () => {
  for (const slug of ["quickstart", "game-sdk"]) {
    const html = await readFile(new URL(`${slug}/index.html`, dist), "utf8");
    assert.match(html, /<jumby-sdk-playground\b/);
    assert.match(html, /<iframe[^>]+data-src="\/playground\/orb-dash\.html"/);
    for (const label of ["Live playground", "View code", "Save score", "Submit leaderboard", "Rewarded Continue", "Pause", "Mute", "Clear log"]) {
      assert.ok(html.includes(`>${label}</button>`), label);
    }
  }
  const frame = await readFile(new URL("playground/orb-dash.html", dist), "utf8");
  assert.match(frame, /src="\/playground\/mock-sdk\.js"[\s\S]*type="module" src="\/playground\/main\.js"/);
  assert.doesNotMatch(frame, /runtime\.jumby\.app|jumby-game-id\.js/);
  assert.equal(await readFile(new URL("playground/main.js", dist), "utf8"),
    await readFile(new URL("../src/examples/orb-dash/main.js", import.meta.url), "utf8"));
});

test("playground mock reacts to parent commands and ignores unrelated messages", async () => {
  const mock = await readFile(new URL("playground/mock-sdk.js", dist), "utf8");
  const origin = "https://docs.jumby.games";
  const messages = [];
  const parent = { postMessage: (data, target) => messages.push({ ...data, target }) };
  let receive;
  const window = { addEventListener: (_, callback) => { receive = callback; } };
  runInNewContext(mock, { window, parent, location: { origin } });
  assert.equal(window.JumbyGameId, "orb-dash-demo");
  const sdk = window.JumbySDK;
  assert.equal(await sdk.save.get("best"), undefined);
  assert.equal((await sdk.leaderboards.getTopScores("high-scores")).length, 0);
  let muted;
  sdk.on("game.audioMute", (value) => { muted = value.muted; });
  const trigger = (command, overrides = {}) => receive({
    origin, source: parent, data: { source: "jumby-playground", type: "sdk-command", command, muted: true }, ...overrides,
  });
  messages.length = 0;
  await trigger("save", { origin: "https://example.com" });
  await trigger("save", { source: {} });
  await trigger("unknown");
  assert.equal(messages.length, 0);
  for (const command of ["save", "leaderboard", "rewarded", "pause", "resume", "mute"]) await trigger(command);
  assert.deepEqual(messages.map(({ method }) => method), [
    "save.set", "save.get", "leaderboards.submitScore", "leaderboards.getTopScores",
    "ads.showRewarded", "game.pause", "game.resume", "game.audioMute",
  ]);
  assert.equal(messages[1].payload.value, 42);
  assert.equal(messages[3].payload.entries[0].score, 42);
  assert.equal(messages[4].payload.placement, "continue");
  assert.equal(messages[4].payload.completed, true);
  assert.equal(muted, true);
  assert.ok(messages.every(({ source, type, ts, target }) =>
    source === "jumby-playground" && type === "sdk-event" && Number.isFinite(ts) && target === origin));
});

test("Quickstart offers four agent setups and a skill-aware prompt builder", async () => {
  const html = await readFile(new URL("quickstart/index.html", dist), "utf8");
  for (const label of ["Cursor", "Claude Code", "Windsurf", "Codex"]) {
    assert.ok(html.includes(`>${label}</a>`), label);
  }
  assert.match(html, /<jumby-prompt-builder\b/);
  assert.match(html, />Copy prompt<\/button>/);
  const prompt = buildGamePrompt("Puzzle", "Phaser", ["Levels", "Leaderboards", "Mobile Polish"]);
  for (const term of [
    "puzzle", "Phaser", "https://docs.jumby.games/llms.txt", "jumby-game-development",
    "jumby-sdk-integration", "jumby-phaser-development", "jumby-mobile-performance-and-audio",
    "https://docs.jumby.games/levels/", "https://docs.jumby.games/leaderboards/",
  ]) assert.ok(prompt.includes(term), term);
  assert.doesNotMatch(buildGamePrompt("Arcade", "Vanilla JS"), /Include:|Follow these feature guides:/);
  assert.throws(() => buildGamePrompt("Arcade", "Unknown"), /supported genre and renderer/);
});

test("Prompt Builder refreshes restored form values before displaying or copying the prompt", async () => {
  const html = await readFile(new URL("quickstart/index.html", dist), "utf8");
  const script = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)]
    .map(([, code]) => code).find((code) => code.includes("jumby-prompt-builder"));
  assert.ok(script, "built Prompt Builder script");

  const form = { genre: "Arcade", renderer: "Vanilla JS", feature: [] };
  const button = {};
  const status = {};
  let selected = false;
  const output = { value: "", focus() {}, select() { selected = true; } };
  const elements = { form, button, textarea: output, '[role="status"]': status };
  const window = new EventTarget();
  const scheduled = new Map();
  let timer = 0;
  window.setTimeout = (render) => { scheduled.set(++timer, render); return timer; };
  window.clearTimeout = (id) => scheduled.delete(id);
  const flush = () => {
    for (const [id, render] of scheduled) {
      scheduled.delete(id);
      render();
    }
  };
  let PromptBuilder;
  const clipboard = { async writeText(text) { this.text = text; } };
  runInNewContext(script, {
    window,
    navigator: { clipboard },
    customElements: { define: (_name, element) => { PromptBuilder = element; } },
    HTMLElement: class { querySelector(selector) { return elements[selector]; } },
    FormData: class {
      constructor(form) { this.form = form; }
      get(name) { return this.form[name]; }
      getAll(name) { return this.form[name]; }
    },
  });
  const builder = new PromptBuilder();
  builder.connectedCallback();
  assert.equal(output.value, buildGamePrompt("Arcade", "Vanilla JS"));

  Object.assign(form, { genre: "Puzzle", renderer: "Phaser", feature: ["Multiplayer"] });
  flush();
  assert.equal(output.value, buildGamePrompt("Puzzle", "Phaser", ["Multiplayer"]));

  window.dispatchEvent(new Event("pageshow"));
  Object.assign(form, { genre: "Strategy", renderer: "React", feature: [] });
  flush();
  assert.equal(output.value, buildGamePrompt("Strategy", "React"));

  Object.assign(form, { genre: "Platformer", renderer: "PixiJS", feature: ["Levels"] });
  await button.onclick();
  assert.equal(clipboard.text, buildGamePrompt("Platformer", "PixiJS", ["Levels"]));
  assert.equal(output.value, clipboard.text);

  clipboard.writeText = async () => { throw new Error("Clipboard unavailable"); };
  form.feature = [];
  await button.onclick();
  assert.equal(output.value, buildGamePrompt("Platformer", "PixiJS"));
  assert.ok(selected);

  window.dispatchEvent(new Event("pageshow"));
  builder.disconnectedCallback();
  assert.equal(scheduled.size, 0);
  form.genre = "Arcade";
  window.dispatchEvent(new Event("pageshow"));
  assert.equal(scheduled.size, 0);
  assert.equal(output.value, buildGamePrompt("Platformer", "PixiJS"));
});

test("root Markdown and discovery manifests match the docs and skill catalog", async () => {
  for (const slug of docs) {
    const markdown = await readFile(new URL(`${slug}.md`, dist), "utf8");
    assert.equal(markdown, await readFile(new URL(`markdown/${slug}.md`, dist), "utf8"), slug);
    assert.doesNotMatch(markdown, /<\/?(?:SdkPlayground|PromptBuilder)\b|import (?:SdkPlayground|PromptBuilder)\b/);
  }
  const full = await readFile(new URL("llms-full.txt", dist), "utf8");
  assert.doesNotMatch(full, /<\/?(?:SdkPlayground|PromptBuilder)\b|import (?:SdkPlayground|PromptBuilder)\b/);
  const mcp = JSON.parse(await readFile(new URL(".well-known/mcp.json", dist), "utf8"));
  assert.equal(mcp.url, "https://mcp.jumby.games/mcp");
  assert.equal(mcp.skills, "https://docs.jumby.games/.well-known/jumby-skills.json");
  assert.equal(mcp.llms, "https://docs.jumby.games/llms.txt");
  assert.equal(mcp.llmsFull, "https://docs.jumby.games/llms-full.txt");

  const skills = JSON.parse(await readFile(new URL(".well-known/jumby-skills.json", dist), "utf8"));
  assert.deepEqual(Object.keys(skills.layers), ["platform", "renderer", "craft", "quality"]);
  assert.equal(Object.values(skills.layers).flat().length, 16);
  const guide = await readFile(new URL("agent-skills.md", source), "utf8");
  for (const [category, entries] of Object.entries(skills.layers)) {
    for (const { slug, description } of entries) assert.ok(guide.includes(`| \`${category}\` | \`${slug}\` | ${description} |`), slug);
  }
  assert.equal(skills.discovery.cli.list, "jumby skills list --json");
  assert.equal(skills.discovery.mcp.list, "list_skills");
  assert.equal(skills.discovery.mcp.read, "read_skill");
});

test("Worker negotiates Markdown on GET and HEAD and advertises discovery on HTML", async () => {
  const calls = [];
  const ASSETS = {
    async fetch(request) {
      const path = new URL(request.url).pathname;
      calls.push([path, request.method]);
      const existing = ["/", "/quickstart", "/quickstart/", "/quickstart.md", "/index.md"].includes(path);
      const isMarkdown = path.endsWith(".md");
      return new Response(request.method === "HEAD" ? null : isMarkdown ? path : "<main>Docs</main>", {
        status: existing ? 200 : 404,
        headers: { "Content-Type": isMarkdown ? "application/octet-stream" : "text/html", Vary: "Origin" },
      });
    },
  };
  const fetch = (path, headers, method = "GET") =>
    worker.fetch(new Request(`https://docs.jumby.games${path}`, { method, headers }), { ASSETS });

  for (const [route, markdown] of [["/", "/index.md"], ["/quickstart", "/quickstart.md"], ["/quickstart/", "/quickstart.md"]]) {
    const response = await fetch(route, { Accept: "text/html, text/markdown" });
    assert.equal(await response.text(), markdown);
    assert.equal(response.headers.get("Content-Type"), "text/markdown; charset=utf-8");
    assert.equal(response.headers.get("Vary"), "Origin, Accept");
  }
  const head = await fetch("/quickstart", { Accept: "text/markdown" }, "HEAD");
  assert.deepEqual(calls.at(-1), ["/quickstart.md", "HEAD"]);
  assert.equal(head.body, null);

  for (const accept of [undefined, "text/html", "text/markdown;q=0"]) {
    const html = await fetch("/quickstart/", accept ? { Accept: accept } : {});
    assert.equal(await html.text(), "<main>Docs</main>");
    assert.equal(html.headers.get("Vary"), "Origin, Accept");
    const links = html.headers.get("Link");
    for (const path of ["/llms.txt", "/quickstart.md", "/.well-known/mcp.json", "/.well-known/jumby-skills.json"]) {
      assert.ok(links.includes(`<${path}>`), path);
    }
  }
  const missing = await fetch("/missing", { Accept: "text/markdown" });
  assert.equal(missing.status, 404);
  assert.equal(missing.headers.get("Content-Type"), "text/html");
  assert.equal(missing.headers.get("Link"), null);
});

test("page actions expose copy and AI links for the current Markdown route", async () => {
  const html = await readFile(new URL("quickstart/index.html", dist), "utf8");
  assert.match(html, /aria-haspopup="menu" aria-expanded="false" aria-controls="page-actions"/);
  for (const name of ["Copy Markdown", "Open in Claude", "Open in ChatGPT", "Copy MCP config"]) {
    assert.ok(html.includes(`>${name}<`), name);
  }
  for (const url of ["https://claude.ai/new?q=", "https://chatgpt.com/?q="]) {
    assert.ok(html.includes(`href="${url}Read%20https%3A%2F%2Fdocs.jumby.games%2Fquickstart.md`), url);
  }
  assert.match(html, /data-copy-mcp="[^"]*https:\/\/mcp\.jumby\.games\/mcp/);
});
