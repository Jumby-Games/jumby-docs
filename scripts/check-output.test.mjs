import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";

const source = new URL("../src/content/docs/", import.meta.url);
const dist = new URL("../dist/", import.meta.url);
const docs = [
  "index",
  "quickstart",
  "agent-skills",
  "mcp",
  "loading-and-splash",
  "saves-and-economy",
  "leaderboards",
  "rewarded-ads",
  "multiplayer",
  "cookbook",
  "publishing",
  "troubleshooting",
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

test("llms-full.txt concatenates every guide without YAML front matter", async () => {
  const sections = [];
  const files = (await readdir(source)).filter((file) => file.endsWith(".md"));
  const ordered = docs.map((slug) => `${slug}.md`);
  assert.deepEqual(files.sort(), [...ordered].sort());

  for (const file of ordered) {
    const original = await readFile(new URL(file, source), "utf8");
    const [, title, body] = original.match(/^---\ntitle: ([^\n]+)\n[\s\S]*?\n---\n([\s\S]*)$/) ?? [];
    assert.ok(title && body, file);
    const slug = file.slice(0, -3);
    const route = slug === "index" ? "/" : `/${slug}/`;
    sections.push(`# ${title}\n\nSource: https://docs.jumby.gg${route}\n\n${body.trim()}`);
  }

  const full = await readFile(new URL("llms-full.txt", dist), "utf8");
  assert.equal(full, sections.join("\n\n---\n\n") + "\n");
});

test("llms.txt indexes verbatim Markdown exports for every guide", async () => {
  const index = await readFile(new URL("llms.txt", dist), "utf8");
  assert.deepEqual(
    [...index.matchAll(/\(https:\/\/docs\.jumby\.gg\/markdown\/([^/]+)\.md\)/g)].map((match) => match[1]),
    docs,
  );

  for (const file of await readdir(source)) {
    if (!file.endsWith(".md")) continue;

    assert.ok(index.includes(`(https://docs.jumby.gg/markdown/${file})`), file);
    const original = await readFile(new URL(file, source), "utf8");
    const exported = await readFile(new URL(`markdown/${file}`, dist), "utf8");
    assert.equal(exported, original, file);
  }
});
