import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";

const source = new URL("../src/content/docs/", import.meta.url);
const dist = new URL("../dist/", import.meta.url);
const docs = [
  "index",
  "quickstart",
  "game-sdk",
  "iframe-bridge",
  "cli",
  "mcp",
  "agent-skills",
  "publishing",
];

test("the build includes all required guides", async () => {
  for (const slug of docs) {
    const path = slug === "index" ? "index.html" : `${slug}/index.html`;
    const html = await readFile(new URL(path, dist), "utf8");
    assert.match(html, /<main\b/, path);
  }
});

test("llms.txt indexes verbatim Markdown exports for every guide", async () => {
  const index = await readFile(new URL("llms.txt", dist), "utf8");

  for (const file of await readdir(source)) {
    if (!file.endsWith(".md")) continue;

    assert.ok(index.includes(`(https://docs.jumby.gg/markdown/${file})`), file);
    const original = await readFile(new URL(file, source), "utf8");
    const exported = await readFile(new URL(`markdown/${file}`, dist), "utf8");
    assert.equal(exported, original, file);
  }
});
