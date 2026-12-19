(() => {
  const { origin } = location;
  const source = "jumby-playground";
  const saves = new Map();
  const boards = new Map();
  const listeners = new Map();

  function log(method, payload = {}) {
    parent.postMessage({ source, type: "sdk-event", method, payload, ts: Date.now() }, origin);
  }

  function dispatch(method, payload) {
    log(method, payload);
    for (const callback of listeners.get(method) ?? []) callback(payload);
  }

  function completeAd(method, options = {}) {
    log(method, { ...options, completed: true });
    return { completed: true };
  }

  window.JumbyGameId = "orb-dash-demo";
  const sdk = window.JumbySDK = {
    async initialize(options) {
      log("sdk.initialize", options);
      return { gameId: options.gameId };
    },
    ready: () => log("game.ready"),
    start: () => log("game.start"),
    pause: () => log("game.pause"),
    resume: () => log("game.resume"),
    over: () => log("game.over"),
    restart: () => log("game.restart"),
    on(method, callback) {
      log("on", { method });
      if (!listeners.has(method)) listeners.set(method, new Set());
      listeners.get(method).add(callback);
    },
    save: {
      async get(key) {
        const value = saves.get(key);
        log("save.get", { key, value: value ?? null });
        return value;
      },
      async set(key, value) {
        saves.set(key, value);
        log("save.set", { key, value });
      },
    },
    ads: {
      isAvailable(type) {
        const available = type === "rewarded" || type === "commercial";
        log("ads.isAvailable", { type, available });
        return available;
      },
      showRewarded: async (options) => completeAd("ads.showRewarded", options),
      showCommercial: async (options) => completeAd("ads.showCommercial", options),
    },
    share: {
      async createUrl(params) {
        const url = new URL(location.href);
        url.search = new URLSearchParams(params).toString();
        log("share.createUrl", { params, url: url.href });
        return url.href;
      },
      async getParam(key) {
        const value = new URLSearchParams(location.search).get(key);
        log("share.getParam", { key, value });
        return value;
      },
    },
    leaderboards: {
      async submitScore(id, score) {
        boards.set(id, Math.max(boards.get(id) ?? 0, score));
        log("leaderboards.submitScore", { id, score });
      },
      async getTopScores(id) {
        const entries = boards.has(id) ? [{ rank: 1, score: boards.get(id) }] : [];
        log("leaderboards.getTopScores", { id, entries });
        return entries;
      },
    },
  };

  window.addEventListener("message", async (event) => {
    if (event.origin !== origin || event.source !== parent) return;
    const { source: sender, type, command, muted } = event.data ?? {};
    if (sender !== source || type !== "sdk-command") return;
    switch (command) {
      case "save":
        await sdk.save.set("best", 42);
        await sdk.save.get("best");
        break;
      case "leaderboard":
        await sdk.leaderboards.submitScore("high-scores", 42);
        await sdk.leaderboards.getTopScores("high-scores");
        break;
      case "rewarded": await sdk.ads.showRewarded({ placement: "continue" }); break;
      case "pause": dispatch("game.pause"); break;
      case "resume": dispatch("game.resume"); break;
      case "mute": dispatch("game.audioMute", { muted: muted === true }); break;
    }
  });
})();
