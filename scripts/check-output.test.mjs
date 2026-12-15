import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { exportMarkdown } from "../src/export-markdown.mjs";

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
      assert.ok(html.includes(`data-markdown="/markdown/${slug}.md"`), path);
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
    sections.push(`# ${title}\n\nSource: https://jumby-docs.spryntworks-support.workers.dev${route}\n\n${exportMarkdown(body).trim()}`);
  }

  const full = await readFile(new URL("llms-full.txt", dist), "utf8");
  assert.equal(full, sections.join("\n\n---\n\n") + "\n");
});

test("llms.txt indexes clean Markdown exports for every guide", async () => {
  const index = await readFile(new URL("llms.txt", dist), "utf8");
  const reference = await readFile(new URL("../src/examples/orb-dash/main.js", import.meta.url), "utf8");
  assert.ok(index.startsWith("# Jumby: build and publish a browser game\n"));
  assert.ok(index.includes("```js\n" + reference.trimEnd() + "\n```"));
  for (const term of ["jumby.initialize({ gameId: GAME_ID, shellOrigin: SHELL_ORIGIN })", 'jumby init my-game --yes --name "My Game"', "game/jumby-game-id.js", "resolveJsonModule: true", "jumby.save.get<T>(key)", "jumby validate --strict", "jumby publish", "publish_game", "INCOMPATIBLE_GAME"]) {
    assert.ok(index.includes(term), term);
  }
  assert.match(index, /<script src="\.\/jumby-game-id\.js"><\/script>\s*<script type="module" src="\.\/main\.js">/);
  const guides = await Promise.all(["quickstart", "cli"].map((slug) =>
    readFile(new URL(`markdown/${slug}.md`, dist), "utf8")));
  for (const page of [index, ...guides]) {
    assert.doesNotMatch(page, /jumby publish --draft|git clone https:\/\/github\.com\/Jumby-Games\/jumby-sdk/);
    assert.match(page, /jumby init my-game --yes --name "My Game"/);
  }
  assert.ok(index.indexOf("## Documentation") > index.indexOf("## 6. Publish"));
  assert.deepEqual(
    [...index.matchAll(/^- \[[^\]]+\]\(https:\/\/jumby-docs\.spryntworks-support\.workers\.dev\/markdown\/([^/]+)\.md\)/gm)].map((match) => match[1]),
    docs,
  );

  for (const file of await readdir(source)) {
    if (!/\.mdx?$/.test(file)) continue;

    const name = file.replace(/\.mdx$/, ".md");
    assert.ok(index.includes(`(https://jumby-docs.spryntworks-support.workers.dev/markdown/${name})`), file);
    const original = await readFile(new URL(file, source), "utf8");
    const exported = await readFile(new URL(`markdown/${name}`, dist), "utf8");
    assert.equal(exported, exportMarkdown(original), file);
  }
});

test("Orb Dash can start from a synthetic click without a pointer event", async () => {
  const reference = await readFile(new URL("../src/examples/orb-dash/main.js", import.meta.url), "utf8");
  const canvas = new EventTarget();
  const events = [];
  const jumby = {
    initialize({ gameId }) { events.push(gameId); },
    on() {},
    save: { get: async () => undefined },
    ready() { events.push("ready"); },
    start() { events.push("start"); },
  };
  Object.assign(canvas, {
    clientWidth: 300,
    clientHeight: 300,
    getContext: () => ({ fillRect() {}, beginPath() {}, arc() {}, fill() {}, fillText() {} }),
  });
  await runInNewContext(`(async () => { ${reference} })()`, {
    window: { JumbySDK: jumby, JumbyGameId: "my-game" },
    location: { hostname: "127.0.0.1" },
    document: { querySelector: () => canvas, referrer: "" },
    devicePixelRatio: 1,
    addEventListener() {},
    requestAnimationFrame() {},
    performance,
    AudioContext: class { resume() {} },
  });
  canvas.dispatchEvent(new Event("click"));
  canvas.dispatchEvent(new Event("click"));
  assert.deepEqual(events, ["my-game", "ready", "start"]);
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
    "get_sdk_documentation", "validate_game", "get_build_status", "get_publish_status",
    "publish_game", "set_game_cover", "rollback_release", "get_game_analytics",
    "get_level_funnel", "get_runtime_errors", "get_leaderboard", "reset_test_save",
  ]);
  assert.deepEqual(rows(prompts), [
    "create-jumby-game", "add-levels", "add-multiplayer", "debug-game-funnel",
  ]);
  assert.ok(markdown.includes("https://jumby-runtime.spryntworks-support.workers.dev/sdk/v1/jumby-sdk.global.js"));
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

test("plain-text and Markdown exports are served as UTF-8", async () => {
  const headers = await readFile(new URL("_headers", dist), "utf8");
  for (const route of ["/markdown/*", "/llms.txt", "/llms-full.txt"]) {
    assert.match(headers, new RegExp(`^${route.replace(/[.*]/g, "\\$&")}\n  Content-Type: text/[a-z]+; charset=utf-8$`, "m"), route);
  }
});
