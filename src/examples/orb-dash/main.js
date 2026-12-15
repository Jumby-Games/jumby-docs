const jumby = window.JumbySDK;
const GAME_ID = window.JumbyGameId;
const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
const SHELL_ORIGIN = LOCAL && document.referrer
  ? new URL(document.referrer).origin
  : "https://jumby-web.spryntworks-support.workers.dev";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const actions = document.querySelector("#actions");
const continueButton = document.querySelector("#continue");
const shareButton = document.querySelector("#share");
const actionStatus = document.querySelector("#action-status");
const shareUrl = document.querySelector("#share-url");
const COMMERCIAL_EVERY = 3;
const CHALLENGE_PARAM = "challengeScore";
let phase = "title"; // title | playing | failed | over
let started = false, shellPaused = false, muted = false, audio;
let adPending = false, sharePending = false, continued = false, restarts = 0;
let challengeScore;
let best = 0, score = 0, spawnIn = 0, hazards = [];
const player = { x: 0.5, y: 0.85, targetX: 0.5 };

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
addEventListener("resize", resize);
resize();

function beep(freq, ms) {
  if (!audio || shellPaused || muted || adPending) return;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.15, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + ms / 1000);
}

function syncAudio() {
  if (!audio) return;
  if (shellPaused || muted || adPending) audio.suspend();
  else audio.resume();
}

function syncActions() {
  actions.hidden = phase !== "failed" && phase !== "over";
  continueButton.hidden = phase !== "failed";
  continueButton.disabled = shellPaused || adPending;
  shareButton.disabled = adPending || sharePending;
}

function endRun() {
  if (phase !== "playing" && phase !== "failed") return;
  phase = "over";
  jumby.over();
  syncActions();
}

async function runAd(show) {
  adPending = true;
  syncAudio();
  syncActions();
  try {
    return (await show()).completed;
  } catch {
    return false;
  } finally {
    adPending = false;
    syncAudio();
    syncActions();
  }
}

function play() {
  if (phase === "playing" || shellPaused || adPending) return;
  audio ??= new AudioContext();
  syncAudio();
  if (phase === "failed") endRun();
  continued = false;
  hazards = []; score = 0; spawnIn = 0; phase = "playing";
  syncActions();
  if (started) {
    jumby.restart();
    restarts++;
    if (restarts % COMMERCIAL_EVERY === 0 && jumby.ads.isAvailable("commercial")) {
      void runAd(() => jumby.ads.showCommercial());
    }
  } else {
    started = true;
    jumby.start();
  }
}

function fail() {
  const canContinue = !continued && jumby.ads.isAvailable("rewarded");
  actionStatus.textContent = "";
  shareUrl.hidden = true;
  if (canContinue) {
    phase = "failed";
    syncActions();
  } else {
    endRun();
  }
  beep(110, 400);
  const final = Math.floor(score);
  if (final > best) {
    best = final;
    jumby.save.set("best", best).catch(() => {});
  }
}

async function continueRun() {
  if (phase !== "failed" || shellPaused || adPending) return;
  const completed = await runAd(() => jumby.ads.showRewarded({ placement: "continue" }));
  if (phase !== "failed") return;
  if (!completed) {
    endRun();
    return;
  }
  continued = true;
  hazards = [];
  spawnIn = 0;
  phase = "playing";
  syncActions();
}

async function shareChallenge() {
  if (actions.hidden || adPending || sharePending) return;
  const final = Math.floor(score);
  sharePending = true;
  syncActions();
  const url = await jumby.share.createUrl({ [CHALLENGE_PARAM]: String(final) }).catch(() => null);
  sharePending = false;
  syncActions();
  if (actions.hidden || Math.floor(score) !== final) return;
  actionStatus.textContent = url ? `Copy the link and challenge a friend to beat ${final}.` : "Sharing is unavailable.";
  shareUrl.hidden = !url;
  if (url) {
    shareUrl.value = url;
    shareUrl.select();
  }
}

async function readChallenge() {
  const raw = await jumby.share.getParam(CHALLENGE_PARAM).catch(() => null);
  if (raw === null || !/^\d+$/.test(raw)) return;
  const target = Number(raw);
  if (Number.isSafeInteger(target)) challengeScore = target;
}

function update(dt) {
  if (phase !== "playing" || shellPaused || adPending) return;
  score += dt * 10;
  player.x += (player.targetX - player.x) * Math.min(1, dt * 12);
  if ((spawnIn -= dt) <= 0) {
    spawnIn = Math.max(0.25, 0.9 - score / 300);
    hazards.push({ x: Math.random(), y: -0.05, r: 0.03 + Math.random() * 0.03, v: 0.3 + score / 400 });
  }
  const aspect = canvas.width / canvas.height;
  for (const h of hazards) {
    h.y += h.v * dt;
    if (Math.hypot((h.x - player.x) * aspect, h.y - player.y) < h.r + 0.03) return fail();
  }
  const before = hazards.length;
  hazards = hazards.filter((h) => h.y < 1.1);
  if (hazards.length < before) beep(660, 60);
}

function draw() {
  const { width: w, height: h } = canvas;
  ctx.fillStyle = "#12081f";
  ctx.fillRect(0, 0, w, h);
  const dot = (x, y, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x * w, y * h, r * h, 0, Math.PI * 2); ctx.fill();
  };
  for (const z of hazards) dot(z.x, z.y, z.r, "#ff5c8a");
  dot(player.x, player.y, 0.03, "#d8ff43");
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = `700 ${Math.round(h * 0.04)}px system-ui, sans-serif`;
  ctx.fillText(`Score ${Math.floor(score)}  Best ${best}`, w / 2, h * 0.08);
  if (challengeScore !== undefined) {
    ctx.fillText(Math.floor(score) > challengeScore ? "Challenge beaten!" : `Challenge: beat ${challengeScore}`, w / 2, h * 0.14);
  }
  if (phase !== "playing") {
    ctx.font = `800 ${Math.round(h * 0.07)}px system-ui, sans-serif`;
    ctx.fillText(phase === "title" ? "Orb Dash" : "Game over", w / 2, h * 0.42);
    ctx.font = `600 ${Math.round(h * 0.035)}px system-ui, sans-serif`;
    ctx.fillText(phase === "title" ? "Tap or press Space to play" : "Tap or press Space to restart", w / 2, h * 0.52);
  }
}

let last = performance.now();
function frame(now) {
  update(Math.min(0.05, (now - last) / 1000));
  last = now;
  draw();
  requestAnimationFrame(frame);
}

jumby.on("game.pause", () => { shellPaused = true; syncAudio(); syncActions(); });
jumby.on("game.resume", () => { shellPaused = false; syncAudio(); syncActions(); });
jumby.on("game.audioMute", ({ muted: m }) => { muted = m; syncAudio(); });
await jumby.initialize({ gameId: GAME_ID, shellOrigin: SHELL_ORIGIN });
const saved = await jumby.save.get("best").catch(() => undefined);
if (typeof saved === "number") best = saved;
canvas.addEventListener("click", play);
continueButton.addEventListener("click", continueRun);
shareButton.addEventListener("click", shareChallenge);
addEventListener("pagehide", () => {
  if (phase === "failed") endRun();
});
canvas.addEventListener("pointerdown", (e) => {
  player.targetX = e.offsetX / canvas.clientWidth;
});
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || e.buttons) player.targetX = e.offsetX / canvas.clientWidth;
});
addEventListener("keydown", (e) => {
  if (e.target.closest?.("button, input")) return;
  if (e.code === "ArrowLeft") player.targetX = Math.max(0, player.targetX - 0.1);
  if (e.code === "ArrowRight") player.targetX = Math.min(1, player.targetX + 0.1);
  if (e.code === "Space" || e.code === "Enter") play();
});
draw();
requestAnimationFrame(frame);
jumby.ready();
void readChallenge();
