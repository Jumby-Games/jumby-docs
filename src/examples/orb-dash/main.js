const jumby = window.JumbySDK;
const GAME_ID = window.JumbyGameId;
const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
const SHELL_ORIGIN = LOCAL && document.referrer
  ? new URL(document.referrer).origin
  : "https://jumby-web.spryntworks-support.workers.dev";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
let phase = "title"; // title | playing | over
let started = false, shellPaused = false, muted = false, audio;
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
  if (!audio || muted) return;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.15, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + ms / 1000);
}

function play() {
  audio ??= new AudioContext();
  audio.resume();
  hazards = []; score = 0; spawnIn = 0; phase = "playing";
  if (started) jumby.restart();
  else { started = true; jumby.start(); }
}

async function gameOver() {
  phase = "over";
  jumby.over();
  beep(110, 400);
  const final = Math.floor(score);
  if (final > best) {
    best = final;
    await jumby.save.set("best", best).catch(() => {});
  }
  jumby.leaderboards.submitScore("high_scores", final).catch(() => {});
}

function update(dt) {
  if (phase !== "playing" || shellPaused) return;
  score += dt * 10;
  player.x += (player.targetX - player.x) * Math.min(1, dt * 12);
  if ((spawnIn -= dt) <= 0) {
    spawnIn = Math.max(0.25, 0.9 - score / 300);
    hazards.push({ x: Math.random(), y: -0.05, r: 0.03 + Math.random() * 0.03, v: 0.3 + score / 400 });
  }
  const aspect = canvas.width / canvas.height;
  for (const h of hazards) {
    h.y += h.v * dt;
    if (Math.hypot((h.x - player.x) * aspect, h.y - player.y) < h.r + 0.03) return void gameOver();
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
  if (phase !== "playing") {
    ctx.font = `800 ${Math.round(h * 0.07)}px system-ui, sans-serif`;
    ctx.fillText(phase === "title" ? "Orb Dash" : "Game over", w / 2, h * 0.42);
    ctx.font = `600 ${Math.round(h * 0.035)}px system-ui, sans-serif`;
    ctx.fillText("Tap or press Space to play", w / 2, h * 0.52);
  }
}

let last = performance.now();
function frame(now) {
  update(Math.min(0.05, (now - last) / 1000));
  last = now;
  draw();
  requestAnimationFrame(frame);
}

jumby.on("game.pause", () => { shellPaused = true; audio?.suspend(); });
jumby.on("game.resume", () => { shellPaused = false; audio?.resume(); });
jumby.on("game.audioMute", ({ muted: m }) => { muted = m; });
await jumby.initialize({ gameId: GAME_ID, shellOrigin: SHELL_ORIGIN });
const saved = await jumby.save.get("best").catch(() => undefined);
if (typeof saved === "number") best = saved;
canvas.addEventListener("click", () => {
  if (phase !== "playing") play();
});
canvas.addEventListener("pointerdown", (e) => {
  player.targetX = e.offsetX / canvas.clientWidth;
});
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || e.buttons) player.targetX = e.offsetX / canvas.clientWidth;
});
addEventListener("keydown", (e) => {
  if (e.code === "ArrowLeft") player.targetX = Math.max(0, player.targetX - 0.1);
  if (e.code === "ArrowRight") player.targetX = Math.min(1, player.targetX + 0.1);
  if ((e.code === "Space" || e.code === "Enter") && phase !== "playing") play();
});
draw();
requestAnimationFrame(frame);
jumby.ready();
