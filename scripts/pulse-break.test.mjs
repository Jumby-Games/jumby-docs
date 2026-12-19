import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import * as engine from "../src/examples/pulse-break/engine.js";
import worker from "../src/worker.js";

test("brick impacts build capped combos, clear waves, and preserve score on a one-time Continue", () => {
  const state = engine.createState(); engine.freshRun(state);
  assert.equal(state.bricks.length, 45);
  engine.launch(state);
  for (let i = 0; i < 9; i++) {
    const brick = state.bricks.find((b) => b.alive);
    Object.assign(state.ball, { x: brick.x + 33, y: brick.y + 10, vx: 0, vy: -300 });
    engine.step(state, .001);
  }
  assert.equal(state.score, 440); // 10+20+…+80+80
  state.lives = 1; state.ball.y = engine.H + 20;
  engine.step(state, .001);
  assert.equal(state.phase, "failed");
  assert.equal(engine.continueRun(state), true);
  assert.equal(state.score, 440); assert.equal(state.lives, 1);
  state.phase = "failed";
  assert.equal(engine.continueRun(state), false);
  engine.freshRun(state); assert.equal(state.score, 0); assert.equal(state.continued, false);
});

test("wave clear advances, and serve/title/failed states do not simulate the ball", () => {
  const state = engine.createState(); engine.freshRun(state); engine.launch(state);
  state.bricks = [{ x: 30, y: 100, w: 66, h: 20, row: 0, alive: true }];
  Object.assign(state.ball, { x: 60, y: 110, vx: 0, vy: -300 });
  engine.step(state, .01);
  assert.equal(state.wave, 2); assert.equal(state.score, 260); assert.equal(state.phase, "serve");
  for (const phase of ["title", "serve", "failed"]) {
    state.phase = phase; const y = state.ball.y; engine.step(state, 10); assert.equal(state.ball.y, y);
  }
});

const emit = (target, type, values = {}) => target.dispatchEvent(Object.assign(new Event(type), values));
async function loadGame({ rewarded = true, commercial = true, saved = 0 } = {}) {
  const code = (await readFile(new URL("../src/examples/pulse-break/main.js", import.meta.url), "utf8")).replace(/^import[^\n]+\n/, "");
  const elements = new Map(), events = [], listeners = new Map(), page = new EventTarget();
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({}, { get: (_t, key) => key === "createRadialGradient" ? () => gradient : () => {}, set: () => true });
  const el = (id) => {
    if (!elements.has(id)) elements.set(id, Object.assign(new EventTarget(), { hidden: false, value: "", textContent: "", focus() {}, select() {}, disabled: false }));
    return elements.get(id);
  };
  Object.assign(el("game"), { clientWidth: 600, clientHeight: 600, width: 600, height: 600, getContext: () => ctx, getBoundingClientRect: () => ({ width: 600, left: 0 }), setPointerCapture() {} });
  let resolveAd, frame, time = 0;
  const sdk = {
    initialize: async () => { events.push("initialize"); },
    ready: () => events.push("ready"), start: () => events.push("start"), restart: () => events.push("restart"), over: () => events.push("over"),
    on: (method, callback) => listeners.set(method, callback),
    save: { get: async () => saved, set: async (_key, value) => events.push(["save", value]) },
    share: { getParam: async () => null, createUrl: async () => "https://example.com/?challengeScore=123" },
    leaderboards: { submitScore: async (_id, score) => { events.push(["submit", score]); return true; }, getTopScores: async () => [] },
    ads: {
      isAvailable: (kind) => kind === "rewarded" ? rewarded : commercial,
      showRewarded: () => { events.push("rewarded"); return new Promise((r) => { resolveAd = r; }); },
      showCommercial: () => { events.push("commercial"); return new Promise((r) => { resolveAd = r; }); },
    },
  };
  const window = page; Object.assign(window, { JumbySDK: sdk, JumbyGameId: "demo" });
  const api = await runInNewContext(`(async () => { ${code}\n return { state }; })()`, {
    ...engine, window, document: { getElementById: el, querySelector: () => el("game"), referrer: "" },
    matchMedia: () => ({ matches: true }), devicePixelRatio: 1, CustomEvent, Event, HTMLButtonElement: class {},
    addEventListener: page.addEventListener.bind(page), clearTimeout() {}, setTimeout: () => 1,
    requestAnimationFrame: (cb) => { frame = cb; }, URL, Math,
  });
  return {
    ...api, events, el, page, listeners,
    command: (detail) => page.dispatchEvent(new CustomEvent("pulse-command", { detail })),
    tick() { frame(time += 16); },
    async flush() { await new Promise(setImmediate); },
    async ad(completed) { resolveAd({ completed }); await new Promise(setImmediate); },
  };
}

test("completed rewarded Continue keeps score, only one request is pending, and a second fail ends once", async () => {
  const game = await loadGame();
  emit(game.el("start"), "click"); await game.flush();
  game.state.score = 123; game.command("fail");
  emit(game.el("continue"), "click"); emit(game.el("continue"), "click");
  assert.equal(game.events.filter((e) => e === "rewarded").length, 1);
  await game.ad(true);
  assert.equal(game.state.score, 123); assert.equal(game.state.phase, "serve");
  game.command("fail"); game.command("fail");
  assert.equal(game.el("continue").hidden, true);
  assert.equal(game.events.filter((e) => e === "over").length, 1);
  emit(game.el("restart"), "click"); await game.flush();
  assert.equal(game.state.score, 0); assert.equal(game.events.filter((e) => e === "restart").length, 1);
});

test("skipped or rejected rewarded ad ends once, preserves score, and cannot be retried", async () => {
  const game = await loadGame(); emit(game.el("start"), "click"); await game.flush();
  game.state.score = 77; game.command("fail"); game.command("rewarded"); await game.ad(false);
  game.command("rewarded"); emit(game.page, "pagehide"); emit(game.page, "pagehide");
  assert.equal(game.state.score, 77); assert.equal(game.el("continue").hidden, true);
  assert.equal(game.events.filter((e) => e === "over").length, 1);
  assert.equal(game.events.filter((e) => e === "rewarded").length, 1);
});

test("third fresh restart requests a commercial and freezes the run until it settles", async () => {
  const game = await loadGame({ rewarded: false }); emit(game.el("start"), "click"); await game.flush();
  for (let i = 0; i < 3; i++) { game.command("fail"); emit(game.el("restart"), "click"); await game.flush(); }
  assert.equal(game.events.filter((e) => e === "commercial").length, 1);
  const x = game.state.x; emit(game.page, "keydown", { key: "ArrowLeft", code: "ArrowLeft" }); game.tick();
  assert.equal(game.state.x, x);
  await game.ad(false); game.tick();
  assert.ok(game.state.x < x);
  const calls = game.events.filter((e) => typeof e === "string");
  assert.deepEqual(calls.slice(-2), ["restart", "commercial"]);
});

test("save and leaderboard commands use the current run, and shell pause freezes input", async () => {
  const game = await loadGame({ saved: 100 }); emit(game.el("start"), "click"); await game.flush();
  game.state.score = 150; game.command("save"); game.command("leaderboard"); await game.flush();
  assert.ok(game.events.some((e) => e[0] === "save" && e[1] === 150));
  assert.ok(game.events.some((e) => e[0] === "submit" && e[1] === 150));
  game.listeners.get("game.pause")(); const x = game.state.x;
  emit(game.page, "keydown", { key: "ArrowLeft", code: "ArrowLeft" }); game.tick(); assert.equal(game.state.x, x);
  game.listeners.get("game.resume")(); game.tick(); assert.ok(game.state.x < x);
});

test("local shell persists actual saves and scores across reloads and rejects foreign commands", async () => {
  const code = await readFile(new URL("../src/examples/pulse-break/mock-sdk.js", import.meta.url), "utf8");
  const storage = new Map(), origin = "https://docs.example", messages = [];
  function load() {
    const page = new EventTarget(), parent = { postMessage: (data) => messages.push(data) }, window = {};
    runInNewContext(code, { window, parent, location: { origin }, CustomEvent, Date, Number, Map, Set, Error, JSON, URL,
      localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
      addEventListener: page.addEventListener.bind(page), dispatchEvent: page.dispatchEvent.bind(page),
    });
    return { sdk: window.JumbySDK, page, parent };
  }
  const first = load();
  assert.throws(() => first.sdk.start(), /Invalid SDK lifecycle/);
  await first.sdk.initialize({ gameId: "demo" }); first.sdk.ready(); first.sdk.start();
  await first.sdk.save.set("best", 185); await first.sdk.leaderboards.submitScore("demo", 185);
  await first.sdk.leaderboards.submitScore("demo", 10);
  const second = load();
  assert.equal(await second.sdk.save.get("best"), 185);
  assert.equal((await second.sdk.leaderboards.getTopScores("demo"))[0].score, 185);
  const before = messages.length;
  emit(second.page, "message", { origin: "https://foreign.example", source: second.parent, data: { source: "jumby-playground", type: "sdk-command", command: "pause" } });
  assert.equal(messages.length, before);
  emit(second.page, "message", { origin, source: {}, data: { source: "jumby-playground", type: "sdk-command", command: "pause" } });
  assert.equal(messages.length, before);
});

test("legacy URLs redirect to the new destinations without losing query parameters", async () => {
  for (const [from, to] of [["/playground/", "/sdk-playground/"], ["/custom-prompt/", "/prompt-library/"], ["/prompts/", "/prompt-library/"], ["/playground/orb-dash.html", "/playground/pulse-break.html"]]) {
    const response = await worker.fetch(new Request("https://docs.example" + from + "?challengeScore=12"), { ASSETS: { fetch() { throw new Error("Must redirect"); } } });
    assert.equal(response.status, 301); assert.equal(response.headers.get("Location"), "https://docs.example" + to + "?challengeScore=12");
  }
});

test("ad completion and skip preserve manual pause, while ordinary ads resume normally", async () => {
  const code = await readFile(new URL("../src/examples/pulse-break/mock-sdk.js", import.meta.url), "utf8");
  const page = new EventTarget(), parent = { postMessage() {} }, window = {}, origin = "https://docs.example";
  let buttons, overlay, paused = false;
  const document = { activeElement: { focus() {} }, querySelector: () => ({ append() {} }), createElement: () => {
    buttons = [{ focus() {} }, { focus() {} }];
    overlay = Object.assign(new EventTarget(), { setAttribute() {}, querySelectorAll: () => buttons, remove() {} });
    return overlay;
  } };
  runInNewContext(code, { window, parent, document, location: { origin }, CustomEvent, Date, Number, Map, Set, Error, JSON,
    localStorage: { getItem: () => null }, addEventListener: page.addEventListener.bind(page), dispatchEvent: page.dispatchEvent.bind(page) });
  const sdk = window.JumbySDK;
  sdk.on("game.pause", () => { paused = true; }); sdk.on("game.resume", () => { paused = false; });
  const command = (command) => emit(page, "message", { origin, source: parent, data: { source: "jumby-playground", type: "sdk-command", command } });
  await sdk.initialize({}); sdk.ready(); sdk.start();
  for (const completed of [true, false]) {
    command("pause");
    const pending = sdk.ads.showRewarded({ placement: "continue" });
    buttons[completed ? 0 : 1].onclick(); assert.equal((await pending).completed, completed);
    assert.equal(paused, true, "manual pause must survive either outcome");
    command("resume"); assert.equal(paused, false);
  }
  const pending = sdk.ads.showCommercial(); assert.equal(paused, true);
  buttons[1].onclick(); await pending; assert.equal(paused, false, "unpaused game resumes after an ordinary ad");
});
