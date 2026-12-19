// Local shell adapter: no account, network requests, real ads, or production data.
(() => {
  const { origin } = location, source = "jumby-playground", listeners = new Map();
  const memory = new Map();
  let phase = "loading", adPending = false, muted = false, manuallyPaused = false;
  const log = (method, payload = {}) => parent.postMessage({ source, type: "sdk-event", method, payload, ts: Date.now() }, origin);
  const read = (key, fallback) => {
    try { const raw = localStorage.getItem(`jumby-pulse:${key}`); return raw === null ? fallback : JSON.parse(raw); }
    catch { return memory.get(key) ?? fallback; }
  };
  const write = (key, value) => { memory.set(key, value); try { localStorage.setItem(`jumby-pulse:${key}`, JSON.stringify(value)); } catch { /* Memory fallback when storage is blocked. */ } };
  function dispatch(method, payload) { log(method, payload); for (const cb of listeners.get(method) ?? []) cb(payload); }
  function transition(expected, next, method) {
    if (!expected.includes(phase)) throw new Error(`Invalid SDK lifecycle: ${method} after ${phase}`);
    phase = next; log(method);
  }
  function ad(method, options = {}) {
    if (adPending || phase !== "running") return Promise.reject(new Error("Ad unavailable"));
    adPending = true; log(`${method}.request`, options); dispatch("game.pause");
    return new Promise((resolve) => {
      const overlay = document.createElement("div"); overlay.className = "ad"; overlay.setAttribute("role", "dialog"); overlay.setAttribute("aria-modal", "true"); overlay.setAttribute("aria-label", "Simulated ad");
      overlay.innerHTML = '<span class="ad-badge">LOCAL SDK SANDBOX</span><strong>A moment to recharge.</strong><p>This is a simulated ad. Complete it to earn Continue, or skip to test the other outcome.</p><button class="primary" data-complete>Complete test ad</button><button class="secondary" data-skip>Skip ad</button>';
      document.querySelector(".stage").append(overlay);
      const previous = document.activeElement;
      const buttons = [...overlay.querySelectorAll("button")]; buttons[0].focus();
      function done(completed) {
        if (!adPending) return;
        overlay.remove(); adPending = false; log(method, { ...options, completed });
        if (!manuallyPaused) dispatch("game.resume");
        previous?.focus(); resolve({ completed });
      }
      buttons[0].onclick = () => done(true); buttons[1].onclick = () => done(false);
      overlay.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { e.preventDefault(); done(false); }
        if (e.key === "Tab") { e.preventDefault(); buttons[document.activeElement === buttons[0] ? 1 : 0].focus(); }
      });
    });
  }
  window.JumbyGameId = "pulse-break-sandbox";
  window.JumbySDK = {
    async initialize(options) { if (phase !== "loading") throw new Error("Already initialized"); phase = "initialized"; log("sdk.initialize", options); },
    ready() { transition(["initialized"], "ready", "game.ready"); },
    start() { transition(["ready"], "running", "game.start"); },
    over() { transition(["running"], "over", "game.over"); },
    restart() { transition(["over"], "running", "game.restart"); },
    on(method, cb) { if (!listeners.has(method)) listeners.set(method, new Set()); listeners.get(method).add(cb); return () => listeners.get(method).delete(cb); },
    save: {
      async get(key) { const value = read(key, undefined); log("save.get", { key, value: value ?? null }); return value; },
      async set(key, value) { write(key, value); log("save.set", { key, value }); },
    },
    leaderboards: {
      async submitScore(id, score) {
        if (!Number.isFinite(score) || score < 0) throw new Error("Invalid score");
        const previous = read(`board:${id}`, 0); write(`board:${id}`, Math.max(Number(previous) || 0, score));
        log("leaderboards.submitScore", { id, score, accepted: true }); return true;
      },
      async getTopScores(id) {
        const score = read(`board:${id}`, null);
        const entries = score === null ? [] : [{ rank: 1, playerId: "you", displayName: "You · this browser", score }];
        log("leaderboards.getTopScores", { id, entries }); return entries;
      },
    },
    ads: { isAvailable: (type) => ["rewarded", "commercial"].includes(type) && !adPending, showRewarded: (o) => ad("ads.showRewarded", o), showCommercial: () => ad("ads.showCommercial") },
    share: {
      async getParam(key) { const value = new URL(location.href).searchParams.get(key); log("share.getParam", { key, value }); return value; },
      async createUrl(params) { const url = new URL("/sdk-playground/", origin); for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v); log("share.createUrl", { url: url.href }); return url.href; },
    },
  };
  addEventListener("pulse-state", ({ detail }) => parent.postMessage({ source, type: "game-state", ...detail }, origin));
  addEventListener("message", (event) => {
    if (event.origin !== origin || event.source !== parent || event.data?.source !== source || event.data?.type !== "sdk-command" || adPending) return;
    const { command } = event.data;
    if (command === "pause") { manuallyPaused = true; dispatch("game.pause"); }
    else if (command === "resume") { manuallyPaused = false; dispatch("game.resume"); }
    else if (command === "mute") { muted = !muted; dispatch("game.audioMute", { muted }); }
    else if (["save", "leaderboard", "rewarded", "fail"].includes(command)) dispatchEvent(new CustomEvent("pulse-command", { detail: command }));
  });
})();
