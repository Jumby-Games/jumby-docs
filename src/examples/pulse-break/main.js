import { W, H, createState, freshRun, buildWave, launch, continueRun, step } from "./engine.js";

const sdk = window.JumbySDK;
const canvas = document.querySelector("#game"), ctx = canvas.getContext("2d");
const el = (id) => document.getElementById(id);
const state = createState(); buildWave(state);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const colors = ["#d8ff43", "#a4e874", "#6ad8a6", "#47bdc4", "#467e8e"];
const keys = new Set(), particles = [], trail = [], pops = [];
let paused = false, muted = false, pending = false, ended = false, begun = false;
let audio, master, last = 0, stop = 0, shake = 0, flash = 0, best = 0, restarts = 0;
let challenge = null, noteTimer;

function sound(freq = 440, length = .08, type = "sine") {
  if (muted || paused || pending || !audio || audio.state !== "running") return;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, audio.currentTime);
  osc.frequency.exponentialRampToValueAtTime(freq * .5, audio.currentTime + length);
  gain.gain.setValueAtTime(.11, audio.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + length);
  osc.connect(gain); gain.connect(master); osc.start(); osc.stop(audio.currentTime + length);
}
function unlockAudio() {
  try {
    if (!audio) { audio = new AudioContext(); master = audio.createGain(); master.connect(audio.destination); }
    master.gain.value = muted || paused || pending ? 0 : .6;
    if (!paused && !pending) void audio.resume().catch(() => {});
  } catch { /* Audio is optional. */ }
}
function syncAudio() { if (master) master.gain.value = muted || paused || pending ? 0 : .6; }
function notice(text) { clearTimeout(noteTimer); el("status").textContent = text; noteTimer = setTimeout(() => { el("status").textContent = ""; }, 3500); }
function notifyState() { window.dispatchEvent(new CustomEvent("pulse-state", { detail: { phase: state.phase, score: state.score, continued: state.continued, canContinue: state.phase === "failed" && !state.continued && !ended, pending } })); }
async function persist() {
  best = Math.max(best, state.score); el("best").textContent = best;
  try { await sdk.save.set("pulse-best-v1", best); notice(`Best score saved: ${best}`); }
  catch { notice("Save unavailable. Your run can continue."); }
}
function finish() {
  if (begun && !ended) { ended = true; sdk.over(); }
}
function showFail() {
  state.phase = "failed"; el("result").hidden = false;
  el("result-score").textContent = `${state.score.toLocaleString()} points · Wave ${state.wave}${challenge !== null ? (state.score > challenge ? " · Challenge beaten!" : ` · Target ${challenge}`) : ""}`;
  const canContinue = !state.continued && sdk.ads.isAvailable("rewarded");
  el("continue").hidden = !canContinue;
  if (!canContinue) finish();
  void persist(); notifyState();
}
async function restart() {
  if (pending) return;
  finish(); freshRun(state); particles.length = trail.length = pops.length = 0;
  if (!begun) { sdk.start(); begun = true; } else { sdk.restart(); restarts++; }
  ended = false;
  el("intro").hidden = el("result").hidden = true; el("share-url").hidden = true;
  unlockAudio(); sound(660, .2);
  if (restarts && restarts % 3 === 0 && sdk.ads.isAvailable("commercial")) {
    pending = true; syncAudio(); notifyState();
    try { await sdk.ads.showCommercial(); } catch { notice("Ad unavailable. Play on."); }
    finally { pending = false; syncAudio(); notifyState(); }
  }
  notifyState();
}
async function reward() {
  if (pending || state.phase !== "failed" || state.continued || ended) return;
  pending = true; syncAudio(); notifyState();
  el("continue").disabled = el("restart").disabled = true;
  try {
    const result = await sdk.ads.showRewarded({ placement: "continue" });
    if (result.completed && continueRun(state)) { el("result").hidden = true; notice("One more chance. Make it count."); }
    else { finish(); el("continue").hidden = true; notice("Ad skipped. Your final score is unchanged."); }
  } catch { finish(); el("continue").hidden = true; notice("Ad unavailable. Try a fresh run."); }
  finally { pending = false; el("continue").disabled = el("restart").disabled = false; syncAudio(); notifyState(); }
}
async function submit() {
  try {
    const accepted = await sdk.leaderboards.submitScore("pulse-break", state.score);
    if (accepted === false) throw new Error("Score not accepted");
    await sdk.leaderboards.getTopScores("pulse-break", { limit: 5 });
    notice(`Submitted ${state.score} to the local demo board.`);
  } catch { notice("Leaderboard unavailable. Your run is safe."); }
}
function impact(kind, x, y, info = {}) {
  if (kind === "brick") {
    sound(330 * 2 ** (Math.min(12, state.combo) / 12), .09, "triangle");
    stop = reduced ? 0 : .025; shake = reduced ? 0 : Math.min(5, state.combo);
    flash = .05;
    pops.push({ x, y, life: 1, text: `+${info.points}`, color: colors[info.row] });
    for (let i = 0; i < (reduced ? 3 : 14); i++) particles.push({ x, y, vx: (Math.random() - .5) * 300, vy: (Math.random() - .7) * 260, life: .4 + Math.random() * .3, color: colors[info.row] });
  }
  if (kind === "paddle") sound(170, .07, "triangle");
  if (kind === "wall") sound(100, .035);
  if (kind === "wave") { notice(`Wave ${state.wave} · +250 bonus`); void persist(); sound(880, .3); }
  if (kind === "miss") { sound(85, .3, "sawtooth"); shake = reduced ? 0 : 10; trail.length = 0; }
  if (kind === "fail") showFail();
}
function resize() {
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * ratio); canvas.height = Math.round(canvas.clientHeight * ratio);
}
function draw(dt, time) {
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.fillStyle = "#0a1214"; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * .5, 210, 10, W * .5, 260, 520);
  glow.addColorStop(0, "#27463b66"); glow.addColorStop(1, "#0a121400"); ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (shake > 0 && !reduced) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  ctx.strokeStyle = "#a1e2c30b"; ctx.lineWidth = 1;
  for (let x = 30; x < W; x += 37) { ctx.beginPath(); ctx.moveTo(x, 75); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 75; y < H; y += 37) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(W - 20, y); ctx.stroke(); }
  ctx.strokeStyle = "#789b8f33"; ctx.strokeRect(13, 74, W - 26, H - 85);
  for (const r of state.bricks) if (r.alive) {
    ctx.fillStyle = colors[r.row]; ctx.globalAlpha = state.phase === "title" ? .65 : 1;
    ctx.shadowColor = colors[r.row]; ctx.shadowBlur = reduced ? 0 : 9;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 3); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff55"; ctx.fillRect(r.x + 3, r.y + 2, r.w - 6, 2);
  }
  ctx.globalAlpha = 1;
  if (state.phase !== "title" && state.phase !== "failed") {
    trail.forEach((p, i) => { ctx.globalAlpha = i / trail.length * .45; ctx.fillStyle = "#d8ff43"; ctx.beginPath(); ctx.arc(p.x, p.y, 6 * i / trail.length, 0, Math.PI * 2); ctx.fill(); });
    ctx.globalAlpha = 1; ctx.shadowColor = "#e4ff8a"; ctx.shadowBlur = reduced ? 0 : 24;
    ctx.fillStyle = "#f3ffdc"; ctx.beginPath(); ctx.arc(state.ball.x, state.ball.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    if (state.phase === "serve") { ctx.setLineDash([4, 10]); ctx.strokeStyle = "#d8ff4344"; ctx.beginPath(); ctx.moveTo(state.x, 609); ctx.lineTo(state.x + 35, 510); ctx.stroke(); ctx.setLineDash([]); }
  }
  ctx.fillStyle = "#d8ff43"; ctx.shadowBlur = reduced ? 0 : 20; ctx.shadowColor = "#d8ff4388";
  ctx.beginPath(); ctx.roundRect(state.x - 59, 644, 118, 10, 5); ctx.fill(); ctx.shadowBlur = 0;
  for (const p of particles) { ctx.globalAlpha = Math.max(0, p.life * 1.5); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 4, 4); }
  for (const p of pops) { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color; ctx.font = "bold 18px monospace"; ctx.textAlign = "center"; ctx.fillText(p.text, p.x, p.y); }
  ctx.globalAlpha = 1;
  if (state.combo > 1 && state.phase === "playing") {
    ctx.fillStyle = "#d8ff43"; ctx.textAlign = "center"; ctx.font = "italic bold 48px system-ui"; ctx.fillText(`${Math.min(8, state.combo)}×`, W / 2, 400);
    ctx.fillStyle = "#789b8f"; ctx.font = "10px monospace"; ctx.fillText("KEEP THE RALLY ALIVE", W / 2, 425);
  }
  ctx.restore();
  if (flash > 0 && !reduced) { ctx.fillStyle = `rgba(216,255,67,${flash})`; ctx.fillRect(0, 0, W, H); }
  el("score").textContent = String(state.score).padStart(5, "0"); el("wave").textContent = String(state.wave).padStart(2, "0");
  el("lives").textContent = "● ".repeat(Math.max(0, state.lives)).trim() || "—";
  el("announce").textContent = paused ? "PAUSED" : pending ? "TEST AD IN PROGRESS" : state.phase === "serve" ? "CLICK OR PRESS SPACE TO LAUNCH" : "";
}
function frame(now) {
  const dt = Math.min(.035, (now - (last || now)) / 1000); last = now;
  if (!paused && !pending) {
    if (keys.has("ArrowLeft") || keys.has("a")) state.x -= 650 * dt;
    if (keys.has("ArrowRight") || keys.has("d")) state.x += 650 * dt;
    state.x = Math.max(73, Math.min(W - 73, state.x));
    if (stop > 0) stop -= dt; else step(state, dt, impact);
    if (state.phase === "playing") { trail.push({ x: state.ball.x, y: state.ball.y }); if (trail.length > (reduced ? 3 : 15)) trail.shift(); }
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 250 * dt; p.life -= dt; }
    for (const p of pops) { p.y -= 40 * dt; p.life -= dt; }
    for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);
    for (let i = pops.length - 1; i >= 0; i--) if (pops[i].life <= 0) pops.splice(i, 1);
    shake = Math.max(0, shake - dt * 35); flash = Math.max(0, flash - dt);
  }
  draw(dt, now); requestAnimationFrame(frame);
}
function action() {
  if (paused || pending) return;
  unlockAudio();
  if (state.phase === "title" || state.phase === "failed") void restart();
  else if (state.phase === "serve") { launch(state); sound(440); notifyState(); }
}
canvas.addEventListener("pointermove", (e) => {
  if (paused || pending) return;
  const rect = canvas.getBoundingClientRect(); state.x = Math.max(73, Math.min(W - 73, (e.clientX - rect.left) / rect.width * W));
});
canvas.addEventListener("click", action);
canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); canvas.focus(); });
addEventListener("keydown", (e) => {
  if (["Space", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  keys.add(e.key);
  if (e.code === "Space" && !e.repeat && !(e.target instanceof HTMLButtonElement)) action();
});
addEventListener("keyup", (e) => keys.delete(e.key));
addEventListener("blur", () => keys.clear());
el("start").addEventListener("click", () => { canvas.focus(); action(); });
el("restart").addEventListener("click", () => { canvas.focus(); action(); });
el("continue").addEventListener("click", () => { unlockAudio(); void reward(); });
el("share").addEventListener("click", async () => {
  try {
    const url = await sdk.share.createUrl({ challengeScore: String(state.score) });
    if (!url) throw new Error("Unavailable");
    el("share-url").hidden = false; el("share-url").value = url; el("share-url").select();
  } catch { notice("Sharing unavailable. You can still replay."); }
});
sdk.on("game.pause", () => { paused = true; keys.clear(); syncAudio(); });
sdk.on("game.resume", () => { paused = false; syncAudio(); });
sdk.on("game.audioMute", ({ muted: value }) => { muted = value; syncAudio(); });
// Only the docs adapter emits this event. Published builds use the real SDK.
addEventListener("pulse-command", ({ detail }) => {
  if (detail === "save") void persist();
  if (detail === "leaderboard") void submit();
  if (detail === "rewarded") void reward();
  if (detail === "fail" && begun && !pending && state.phase !== "failed") { state.lives = 0; showFail(); }
});
addEventListener("pagehide", finish);
addEventListener("resize", resize);
resize();
try {
  const shellOrigin = document.referrer ? new URL(document.referrer).origin : "https://jumby.games";
  await sdk.initialize({ gameId: window.JumbyGameId, shellOrigin });
  const saved = await sdk.save.get("pulse-best-v1");
  best = Number.isSafeInteger(saved) && saved >= 0 ? saved : 0; el("best").textContent = best;
  const target = await sdk.share.getParam("challengeScore");
  if (target !== null && /^\d+$/.test(target) && Number.isSafeInteger(Number(target))) challenge = Number(target);
  if (challenge !== null) el("hint").textContent = `CHALLENGE / BEAT ${challenge}`;
  draw(0, 0); sdk.ready(); el("start").disabled = false; el("start").textContent = "Let’s play ↗"; notifyState(); requestAnimationFrame(frame);
} catch { notice("SDK connection failed. Reload to try again."); }
