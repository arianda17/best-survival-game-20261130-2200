// Emberfall Isle - main game loop. Reads ?shot= from the URL to render a
// deterministic screenshot scene (start / play / night / end), otherwise runs
// the live keyboard + mouse game.
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { initCanvas, draw } from './render.js';
import { stageShot } from './shots.js';

const FIELD_W = 1280;
const FIELD_H = 720;

const canvas = document.getElementById('game');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1);

const world = createWorld(seed);
const input = createInput();
initCanvas(canvas);

let raf;

// ---- live game input ----

function handleLiveInput() {
  const s = world.state;
  // number keys select slot
  for (let i = 1; i <= 6; i++) {
    if (input.keys.has(String(i))) { s.selectedSlot = i - 1; input.keys.delete(String(i)); }
  }
  if (input.justClicked()) {
    world.interact(input, input.mouse);
  }
  if (input.isDown('e')) {
    // open build menu / build
    if (!s.buildMode) { s.buildMode = true; s.buildChoice = 'campfire'; }
    else { world.craft(s.buildChoice); s.buildMode = false; }
    input.keys.delete('e');
  }
  if (input.isDown('b')) {
    // toggle build choice between campfire and shelter
    s.buildMode = true;
    s.buildChoice = s.buildChoice === 'campfire' ? 'shelter' : 'campfire';
    input.keys.delete('b');
  }
  if (input.isDown('m')) {
    world.eatBerry();
    input.keys.delete('m');
  }
  if (input.isDown('escape') || input.isDown('p')) {
    if (s.screen === 0) { s.screen = 1; }
    else if (s.screen === 1 && !s.gameOver) s.paused = !s.paused;
    input.keys.delete('escape'); input.keys.delete('p');
  }
  if (s.screen === 0 && (input.isDown('enter') || input.justClicked())) {
    s.screen = 1;
    input.keys.delete('enter');
  }
  if (s.screen === 2 && (input.isDown('enter') || input.justClicked())) {
    world.reset();
    s.screen = 1;
    input.keys.delete('enter');
  }
}

function stepLive(dt) {
  const s = world.state;
  handleLiveInput();
  world.step(dt, input, null);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 1 / 15);
  last = now;
  stepLive(dt);
  draw(world);
  raf = requestAnimationFrame(loop);
}

// ---- screenshot render path ----

if (shot) {
  const result = stageShot(shot, world);
  draw(world);
  // draw a small shot label so we know which state rendered
  const s = world.state;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(24, 24, 150, 22);
  ctx.fillStyle = '#fff';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`?shot=${shot}  seed=${seed}`, 30, 40);
} else {
  raf = requestAnimationFrame(loop);
}
