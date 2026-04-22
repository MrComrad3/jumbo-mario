```javascript name=game.js
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const keys = new Set();
addEventListener("keydown", (e) => keys.add(e.code));
addEventListener("keyup", (e) => keys.delete(e.code));

const GRAVITY = 0.6;
const FRICTION = 0.85;

const player = {
  x: 80,
  y: 0,
  w: 48, // Jumbo
  h: 64,
  vx: 0,
  vy: 0,
  speed: 0.9,
  jump: 12,
  onGround: false,
};

const level = {
  platforms: [
    { x: 0, y: 340, w: 800, h: 60 }, // ground
    { x: 180, y: 280, w: 140, h: 16 },
    { x: 380, y: 240, w: 160, h: 16 },
    { x: 610, y: 200, w: 120, h: 16 },
  ],
  coins: [
    { x: 220, y: 240, r: 10, taken: false },
    { x: 430, y: 200, r: 10, taken: false },
    { x: 650, y: 160, r: 10, taken: false },
  ],
  enemy: { x: 520, y: 0, w: 34, h: 34, vx: 1.2, vy: 0, alive: true },
};

let score = 0;
let gameOver = false;
let win = false;

function reset() {
  player.x = 80;
  player.y = 0;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;

  score = 0;
  gameOver = false;
  win = false;

  for (const c of level.coins) c.taken = false;

  level.enemy.x = 520;
  level.enemy.y = 0;
  level.enemy.vx = 1.2;
  level.enemy.vy = 0;
  level.enemy.alive = true;
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function circleRectOverlap(circle, rect) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy <= circle.r * circle.r;
}

function update() {
  if (keys.has("KeyR")) reset();
  if (gameOver || win) return;

  // movement
  if (keys.has("ArrowLeft") || keys.has("KeyA")) player.vx -= player.speed;
  if (keys.has("ArrowRight") || keys.has("KeyD")) player.vx += player.speed;

  // jump
  if (
    (keys.has("Space") || keys.has("ArrowUp") || keys.has("KeyW")) &&
    player.onGround
  ) {
    player.vy = -player.jump;
    player.onGround = false;
  }

  // physics
  player.vy += GRAVITY;
  player.vx *= FRICTION;

  player.x += player.vx;
  player.y += player.vy;

  // bounds
  player.x = Math.max(0, Math.min(canvas.width - player.w, player.x));
  if (player.y > canvas.height + 200) gameOver = true;

  // platform collisions (landing from above)
  player.onGround = false;
  for (const p of level.platforms) {
    const prevY = player.y - player.vy;
    const wasAbove = prevY + player.h <= p.y + 2;

    if (rectsOverlap(player, p) && wasAbove && player.vy >= 0) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.onGround = true;
    }
  }

  // coins
  for (const c of level.coins) {
    if (!c.taken && circleRectOverlap(c, player)) {
      c.taken = true;
      score += 1;
    }
  }

  // enemy
  const e = level.enemy;
  if (e.alive) {
    e.vy += GRAVITY;
    e.x += e.vx;
    e.y += e.vy;

    // patrol area
    if (e.x < 420) e.vx = Math.abs(e.vx);
    if (e.x > 740) e.vx = -Math.abs(e.vx);

    // enemy ground/platform collisions
    for (const p of level.platforms) {
      const prevY = e.y - e.vy;
      const wasAbove = prevY + e.h <= p.y + 2;

      if (rectsOverlap(e, p) && wasAbove && e.vy >= 0) {
        e.y = p.y - e.h;
        e.vy = 0;
      }
    }

    // player vs enemy
    if (rectsOverlap(player, e)) {
      const playerAbove = (player.y + player.h) - player.vy <= e.y + 6;
      if (playerAbove && player.vy > 0) {
        e.alive = false;
        player.vy = -8; // bounce
      } else {
        gameOver = true;
      }
    }
  }

  // win when all coins collected
  if (level.coins.every((c) => c.taken)) win = true;
}

function drawPlatform(p) {
  ctx.fillStyle = "#2c7a2c";
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.fillRect(p.x, p.y, p.w, 6);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // HUD
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(10, 10, 220, 42);
  ctx.fillStyle = "#fff";
  ctx.font = "16px system-ui, Arial";
  ctx.fillText(`Score: ${score}/${level.coins.length}`, 20, 36);
  ctx.fillText("R = restart", 135, 36);

  // platforms
  for (const p of level.platforms) drawPlatform(p);

  // coins
  for (const c of level.coins) {
    ctx.beginPath();
    ctx.fillStyle = c.taken ? "rgba(255,215,0,0.25)" : "#ffd700";
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.stroke();
  }

  // enemy
  if (level.enemy.alive) {
    ctx.fillStyle = "#c0392b";
    ctx.fillRect(level.enemy.x, level.enemy.y, level.enemy.w, level.enemy.h);
  }

  // player (Jumbo Mario block)
  ctx.fillStyle = "#ff2d2d";
  ctx.fillRect(player.x, player.y, player.w, player.h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(player.x + 10, player.y + 12, 10, 10); // eye

  // end states
  if (gameOver || win) {
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    ctx.font = "28px system-ui, Arial";
    ctx.textAlign = "center";
    ctx.fillText(win ? "YOU WIN!" : "GAME OVER", canvas.width / 2, canvas.height / 2 - 10);
    ctx.font = "16px system-ui, Arial";
    ctx.fillText("Press R to restart", canvas.width / 2, canvas.height / 2 + 22);
    ctx.textAlign = "left";
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

reset();
loop();
```
