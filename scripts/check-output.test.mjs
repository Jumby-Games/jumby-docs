import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { exportMarkdown } from "../src/export-markdown.mjs";
import { prompts, categories, promptText } from "../src/prompt-library.mjs";
import worker from "../src/worker.js";

const source = new URL("../src/content/docs/", import.meta.url);
const dist = new URL("../dist/", import.meta.url);
const docs = [
  "index", "concepts", "quickstart", "mcp", "agent-skills", "prompt-library", "sdk-playground",
  "player-integration", "loading-and-splash", "saves-and-economy", "levels", "leaderboards",
  "rewarded-ads", "multiplayer", "publishing", "analytics", "game-sdk", "iframe-bridge", "cli",
  "troubleshooting", "rate-limits", "changelog",
];

test("the build includes all required guides", async () => {
  for (const slug of docs) {
    const path = slug === "index" ? "index.html" : `${slug}/index.html`;
    const html = await readFile(new URL(path, dist), "utf8");
    assert.match(html, /<main\b/, path);
    assert.match(html, /href="https:\/\/jumby\.games\/contact"[^>]*>Support<\/a>/, path);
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
  assert.doesNotMatch(content, /Your idea, a coding agent|Everything you need to build, test, and ship/);
  assert.match(content, /<p><a href="\/llms\.txt">AI build guide \(llms\.txt\)<\/a><\/p>/);
  const cards = [...content.matchAll(/<a class="landing-card"[\s\S]*?<\/a>/g)].map(([card]) => card);
  assert.equal(cards.length, docs.length - 1);
  for (const card of cards) {
    assert.match(card, /<svg class="doc-icon"[^>]+aria-hidden="true"/);
    assert.match(card, /<span class="card-title"/);
  }
  const markdown = await readFile(new URL("markdown/index.md", dist), "utf8");
  assert.doesNotMatch(markdown, /LandingCards|\.astro|<svg/);
  for (const slug of docs.slice(1)) {
    assert.ok(markdown.includes(`](/${slug}/)`), `Markdown link: ${slug}`);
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
  const reference = await readFile(new URL("../src/examples/pulse-break/main.js", import.meta.url), "utf8");
  assert.ok(index.startsWith("# Jumby: build and publish a browser game\n"));
  for (const term of ["fix-my-game", "jumby-mobile-performance-and-audio", "Studio Analytics", "automatic shell telemetry", "<slug>.jumby.app"]) {
    assert.ok(index.includes(term), term);
  }
  assert.ok(index.includes("```js\n" + reference.trimEnd() + "\n```"));
  for (const term of ["sdk.initialize({ gameId: window.JumbyGameId, shellOrigin })", 'jumby init my-game --yes --name "My Game"', "game/jumby-game-id.js", "resolveJsonModule: true", "jumby.save.get<T>(key)", "jumby validate --strict", "jumby publish", "playtest_game", "get_playtest_feedback", "/playtest/<token>", "Promote to Live", "publish_game", "INCOMPATIBLE_GAME"]) {
    assert.ok(index.includes(term), term);
  }
  assert.ok(index.includes('src="./jumby-game-id.js"'));
  const [defaults, conditional] = index.split("## 7. Conditional features:");
  for (const call of ["ads.showRewarded(", "ads.showCommercial(", "share.createUrl(", "share.getParam("]) {
    assert.ok(defaults.includes(call), call);
    assert.ok(reference.includes(call), call);
  }
  assert.ok(reference.includes("leaderboards.submitScore"));
  assert.ok(index.includes("configured leaderboard ID"));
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
  const guides = await Promise.all(["cli"].map((slug) =>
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

test("stage-clear guidance keeps results independent of persistence", async () => {
  const [levels, index, library] = await Promise.all(["levels.md", "llms.txt", "prompt-library.md"].map((file) =>
    readFile(new URL(file, dist), "utf8")));
  assert.match(levels, /stopCheckpointing\(\);[\s\S]*showStageClear\(\);[\s\S]*void levels\.complete\(id\)\.catch\(/);
  assert.match(levels, /Successful completion already clears that level's checkpoint/);
  assert.match(index, /paint stage-clear UI before calling `levels\.complete\(\)` in the background/);
  assert.match(library, /Paint stage-clear UI before calling jumby\.levels\.complete in the background/);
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

test("docs lead with a snippet and only guide pages end with one next step", async () => {
  for (const slug of docs) {
    const markdown = await readFile(new URL(`markdown/${slug}.md`, dist), "utf8");
    const body = markdown.replace(/^---\n[\s\S]*?\n---\n\s*/, "");
    const first = body.match(/^(?:\*\*[^*\n]+\*\*\s+)?```[^\n]*\n([\s\S]*?)\n```/);
    if (!["index", "quickstart", "prompt-library", "sdk-playground", "rate-limits", "changelog"].includes(slug)) {
      assert.ok(first, slug);
      assert.ok(first[1].split("\n").length <= 10, slug);
    }
    if (slug === "index") {
      assert.doesNotMatch(body, /^\*\*Next step:\*\*/m, slug);
    } else {
      assert.equal([...body.matchAll(/^\*\*Next step:\*\*/gm)].length, 1, slug);
      assert.match(body.trimEnd(), /\*\*Next step:\*\* \[[^\]]+\]\(\/[^)]+\)\.$/, slug);
    }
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

test("SDK hardening is discoverable in the built docs", async () => {
  const sdk = await readFile(new URL("game-sdk/index.html", dist), "utf8");
  assert.match(sdk, /id="diagnostics-and-typed-errors"/);
  assert.match(sdk, /id="playtest-inspector-diagnostics"/);
  const index = await readFile(new URL("llms.txt", dist), "utf8");
  for (const term of ["shellOrigin` defaults to `https://jumby.games", "@jumby/protocol", "onDiagnostic",
    "JumbyErrorCode", "isJumbyError", "SDK diagnostics", "refreshes the room ticket"]) {
    assert.ok(index.includes(term), term);
  }
  assert.doesNotMatch(index, /https:\/\/jumby\.gg/);
});

test("publishing is described as free and ad-supported without creator tiers", async () => {
  const note = /Publishing is free and ad-supported\. Creators will receive a share of ad revenue once payouts launch\./;
  for (const path of ["publishing/index.html", "multiplayer/index.html", "llms.txt", "llms-full.txt"]) {
    const output = await readFile(new URL(path, dist), "utf8");
    assert.doesNotMatch(output, /creator[- ]plans|jumby\.games\/pricing|studio#plan|plan entitlements?|\bStarter\b|Pro or Studio/i, path);
    if (path === "publishing/index.html" || path === "llms-full.txt") {
      assert.match(output, note, path);
    }
  }
});

test("SDK guides lead with the hosted script and explain module availability", async () => {
  for (const slug of ["game-sdk", "player-integration", "levels", "multiplayer"]) {
    const markdown = await readFile(new URL(`${slug}.md`, dist), "utf8");
    const firstCode = markdown.match(/```(\w+)\n([^\n]+)/);
    assert.deepEqual(firstCode?.slice(1), ["html", '<script src="https://runtime.jumby.app/sdk/v1/jumby-sdk.global.js"></script>'], slug);
    assert.ok(markdown.includes("`@jumby/game-sdk` is not on npm yet"), slug);
  }
});

test("MCP documentation topics have extension-independent Markdown exports", async () => {
  const topics = ["game-sdk", "levels", "multiplayer", "iframe-bridge", "loading-and-splash",
    "saves-and-economy", "leaderboards", "rewarded-ads"];
  for (const topic of topics) {
    const markdown = await readFile(new URL(`${topic}.md`, dist), "utf8");
    assert.match(markdown, /^---\ntitle: /, topic);
    assert.equal(markdown, await readFile(new URL(`markdown/${topic}.md`, dist), "utf8"), topic);
    assert.doesNotMatch(markdown, /from\s+"[^"]*\.astro"|<TabItem\b/, topic);
  }
});

test("publishing and troubleshooting guidance preserves key policy and deep links", async () => {
  const publishing = await readFile(new URL("publishing/index.html", dist), "utf8");
  for (const term of ['id="build-size-and-file-limits"', 'id="childrens-privacy"']) {
    assert.ok(publishing.includes(term), term);
  }
  const troubleshooting = await readFile(new URL("troubleshooting/index.html", dist), "utf8");
  for (const id of ["keep-sdk-calls-in-an-unminified-file", "web-audio-does-not-play",
    "scrollbars-inside-the-iframe", "mobile-touch-and-safe-areas",
    "saves-differ-between-guest-and-signed-in-play", "the-splash-stalls-or-never-disappears"]) {
    assert.ok(troubleshooting.includes(`id="${id}"`), id);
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

test("Quickstart has a copyable starting prompt and the stack tabs export as labeled code", async () => {
  const quickstart = await readFile(new URL("quickstart/index.html", dist), "utf8");
  assert.match(quickstart, /<jumby-copy-prompt\b[\s\S]+?Copy prompt[\s\S]+?Build a complete, playable Jumby game[\s\S]+?\/llms\.txt/);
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

test("Quickstart is three steps with no inline playground or prompt form", async () => {
  const html = await readFile(new URL("quickstart/index.html", dist), "utf8");
  for (const agent of ["Cursor", "Claude Code", "Windsurf", "Codex"]) assert.ok(html.includes(agent), agent);
  assert.doesNotMatch(html, /<jumby-sdk-playground|<jumby-prompt-builder/);
  const markdown = await readFile(new URL("quickstart.md", dist), "utf8");
  assert.deepEqual([...markdown.matchAll(/^## (.+)$/gm)].map((m) => m[1]), ["1. Connect your agent", "2. Build and playtest", "3. Publish"]);
  assert.ok(markdown.includes("/prompt-library/"));
});

test("Prompt Library serves every copyable prompt in HTML and Markdown", async () => {
  const html = await readFile(new URL("prompt-library/index.html", dist), "utf8");
  const markdown = await readFile(new URL("prompt-library.md", dist), "utf8");
  assert.equal(new Set(prompts.map((p) => p.id)).size, prompts.length);
  for (const category of categories) assert.ok(markdown.includes("## " + category), category);
  for (const prompt of prompts) {
    assert.ok(html.includes('data-category="' + prompt.category.replaceAll("&", "&amp;") + '"'), prompt.id);
    assert.ok(markdown.includes(promptText(prompt)), prompt.id);
    assert.ok(html.includes("Copy prompt: " + prompt.title), prompt.id);
  }
  assert.match(html, /aria-label="Search prompts"/);
  assert.match(html, /aria-pressed="true"[^>]*>All prompts/);
});

test("SDK Playground is dedicated, with game code and an explicitly simulated shell", async () => {
  const html = await readFile(new URL("sdk-playground/index.html", dist), "utf8");
  assert.match(html, /<jumby-sdk-playground/);
  assert.ok(html.includes('data-src="/playground/pulse-break.html"'));
  for (const label of ["Live events", "Source code", "Save best", "Submit score", "Rewarded Continue", "Test fail", "Pause", "Mute"]) assert.ok(html.includes(label), label);
  assert.ok(html.includes("Simulated shell"));
  const frame = await readFile(new URL("playground/pulse-break.html", dist), "utf8");
  const iframeUrl = "https://docs.jumby.games/playground/pulse-break/";
  const frameScripts = [...frame.matchAll(/<script[^>]*src="([^"]+)"/g)]
    .map(([, src]) => new URL(src, iframeUrl).pathname);
  assert.deepEqual(frameScripts, ["/playground/pulse-mock.js", "/playground/main.js"]);
  assert.ok(!frame.includes("https://runtime.jumby.app"));
  for (const [asset, file] of [["main.js", "main.js"], ["engine.js", "engine.js"], ["pulse-mock.js", "mock-sdk.js"]]) {
    assert.equal(await readFile(new URL("playground/" + asset, dist), "utf8"), await readFile(new URL("../src/examples/pulse-break/" + file, import.meta.url), "utf8"));
  }
  const sdkReference = await readFile(new URL("game-sdk/index.html", dist), "utf8");
  assert.doesNotMatch(sdkReference, /<jumby-sdk-playground/);
  assert.ok(sdkReference.includes('href="/sdk-playground/"'));
});

test("root Markdown and discovery manifests match the docs and skill catalog", async () => {
  for (const slug of docs) {
    const markdown = await readFile(new URL(`${slug}.md`, dist), "utf8");
    assert.equal(markdown, await readFile(new URL(`markdown/${slug}.md`, dist), "utf8"), slug);
    assert.doesNotMatch(markdown, /<\/?(?:SdkPlayground|PromptBuilder|PromptLibrary)\b|import (?:SdkPlayground|PromptBuilder|PromptLibrary)\b/);
  }
  const full = await readFile(new URL("llms-full.txt", dist), "utf8");
  assert.doesNotMatch(full, /<\/?(?:SdkPlayground|PromptBuilder|PromptLibrary)\b|import (?:SdkPlayground|PromptBuilder|PromptLibrary)\b/);
  const mcp = JSON.parse(await readFile(new URL(".well-known/mcp.json", dist), "utf8"));
  assert.equal(mcp.url, "https://mcp.jumby.games/mcp");
  assert.equal(mcp.skills, "https://docs.jumby.games/.well-known/jumby-skills.json");
  assert.equal(mcp.llms, "https://docs.jumby.games/llms.txt");
  assert.equal(mcp.llmsFull, "https://docs.jumby.games/llms-full.txt");
  assert.equal(mcp.promptLibrary, "https://docs.jumby.games/prompt-library.md");
  assert.equal(mcp.playground, "https://docs.jumby.games/sdk-playground/");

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
