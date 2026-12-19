// Fixed logical coordinates keep the game identical at every display size.
export const W = 720, H = 720;
export function createState() {
  return { phase: "title", score: 0, combo: 0, wave: 1, lives: 3, x: W / 2, ball: { x: W / 2, y: 624, vx: 0, vy: 0 }, bricks: [], continued: false, hits: 0 };
}
export function buildWave(state) {
  state.bricks = [];
  for (let row = 0; row < 5; row++) for (let col = 0; col < 9; col++) {
    if (state.wave % 3 === 2 && (row + col) % 4 === 0) continue;
    state.bricks.push({ x: 30 + col * 74, y: 108 + row * 29, w: 66, h: 20, row, alive: true });
  }
}
export function resetBall(state) {
  state.ball = { x: state.x, y: 624, vx: 0, vy: 0 };
  state.phase = "serve";
  state.combo = 0;
}
export function freshRun(state) {
  Object.assign(state, createState(), { phase: "serve" });
  buildWave(state);
}
export function launch(state) {
  if (state.phase !== "serve") return;
  state.ball.vx = 130 * (state.wave % 2 ? 1 : -1);
  state.ball.vy = -360 - Math.min(150, state.wave * 18);
  state.phase = "playing";
}
export function continueRun(state) {
  if (state.phase !== "failed" || state.continued) return false;
  state.continued = true; state.lives = 1; resetBall(state);
  return true;
}
export function step(state, dt, hit = () => {}) {
  if (state.phase === "serve") { state.ball.x = state.x; return; }
  if (state.phase !== "playing") return;
  const b = state.ball;
  // Substeps prevent tunnelling through the thin bricks at high speed.
  const steps = Math.max(1, Math.ceil(dt / .008));
  for (let i = 0; i < steps; i++) {
    b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
    if (b.x < 16 || b.x > W - 16) { b.x = Math.max(16, Math.min(W - 16, b.x)); b.vx *= -1; hit("wall", b.x, b.y); }
    if (b.y < 72) { b.y = 72; b.vy = Math.abs(b.vy); hit("wall", b.x, b.y); }
    if (b.vy > 0 && b.y >= 633 && b.y <= 651 && Math.abs(b.x - state.x) < 66) {
      const angle = (b.x - state.x) / 66 * 1.06;
      const speed = Math.min(760, Math.hypot(b.vx, b.vy) + 10);
      b.vx = Math.sin(angle) * speed; b.vy = -Math.cos(angle) * speed; b.y = 632;
      state.combo = 0; hit("paddle", b.x, b.y);
    }
    const brick = state.bricks.find((r) => r.alive && b.x + 7 > r.x && b.x - 7 < r.x + r.w && b.y + 7 > r.y && b.y - 7 < r.y + r.h);
    if (brick) {
      brick.alive = false; b.vy *= -1;
      b.y += Math.sign(b.vy) * 9;
      state.combo++; state.hits++;
      const points = 10 * Math.min(8, state.combo);
      state.score += points; hit("brick", brick.x + 33, brick.y + 10, { points, row: brick.row });
      if (!state.bricks.some((r) => r.alive)) {
        state.wave++; state.score += 250; buildWave(state); resetBall(state); hit("wave", W / 2, H / 2); return;
      }
    }
    if (b.y > H + 12) {
      state.lives--; hit("miss", b.x, H - 35);
      if (state.lives <= 0) { state.phase = "failed"; hit("fail", b.x, H / 2); }
      else resetBall(state);
      return;
    }
  }
}
