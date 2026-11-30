// Canvas rendering for Emberfall Isle: world, entities, HUD, title / game-over screens.
import { FIELD, PALETTE, FONT, PLAYER, INVENTORY_SLOTS, RESOURCE, CRAFT, DAY_LENGTH, WOLF } from './config.js';
import { SCREEN_TITLE, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, ITEM_WOOD, ITEM_STONE, ITEM_BERRY, ITEM_CAMPFIRE, ITEM_SHELTER } from './world.js';

let canvas, ctx, scaleX, scaleY;

export function initCanvas(el) {
  canvas = el;
  ctx = canvas.getContext('2d', { alpha: false });
  resize();
  window.addEventListener('resize', resize);
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  scaleX = canvas.width / FIELD.width;
  scaleY = canvas.height / FIELD.height;
  ctx.scale(scaleX, scaleY);
  ctx.font = `16px ${FONT}`;
}

export function size() { return { w: FIELD.width, h: FIELD.height }; }

function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function circle(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function text(s, x, y, { color = PALETTE.text, size = 16, center = false, bold = false } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  const m = ctx.measureText(s);
  if (center) ctx.fillText(s, x - m.width / 2, y);
  else ctx.fillText(s, x, y);
}

export function draw(state) {
  const s = state.state;
  const night = s.isNight ? s.isNight() : false;
  const dayFactor = s.dayFactor ? s.dayFactor() : night ? 0 : 1;

  // sky gradient-ish
  const skyC = night ? PALETTE.skyNight : PALETTE.skyDay;
  const groundC = night ? PALETTE.groundNight : PALETTE.groundDay;
  rect(0, 0, FIELD.width, FIELD.height, skyC);
  // horizon band
  rect(0, FIELD.height - 60, FIELD.width, 60, night ? '#12180a' : '#2a3a1a');
  rect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY, groundC);

  // sun / moon
  const cx = 110 + Math.sin((s.dayTime % (DAY_LENGTH * 2)) / (DAY_LENGTH * 2) * Math.PI * 2) * 500;
  const cy = night ? FIELD.height - 140 : 140;
  circle(cx, cy, night ? 22 : 34, night ? '#e8e0b8' : '#f7e06e');
  if (!night) {
    ctx.strokeStyle = 'rgba(247,224,110,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 60, 0, Math.PI * 2);
    ctx.stroke();
  }

  // player shadow
  const p = s.player;
  circle(p.x + PLAYER.width / 2, FIELD.groundY + 2, 14, 'rgba(0,0,0,0.25)');

  // resources
  for (const r of s.resources) {
    if (!r.active) continue;
    const c = RESOURCE[r.type].color;
    const h = r.type === ITEM_BERRY ? 14 : (r.type === ITEM_WOOD ? 20 : 14);
    const w = r.type === ITEM_BERRY ? 12 : (r.type === ITEM_WOOD ? 26 : 14);
    rect(r.x - w / 2, r.y - h, w, h, c);
    rect(r.x - w / 2, r.y - h - 3, w, 3, '#2c2c2c');
  }

  // builds (campfires / shelters)
  for (const b of s.builds) {
    if (b.type === 'campfire') {
      rect(b.x - 16, FIELD.groundY - 22, 32, 22, '#5d2e0f');
      // flames
      circle(b.x, FIELD.groundY - 30, 16, '#ffa41c');
      circle(b.x - 6, FIELD.groundY - 28, 12, '#ffd040');
      circle(b.x + 6, FIELD.groundY - 32, 14, '#ff7a20');
      // light radius at night
      if (night) {
        const g = ctx.createRadialGradient(b.x, FIELD.groundY - 24, 6, b.x, FIELD.groundY - 24, 160);
        g.addColorStop(0, 'rgba(255,190,90,0.45)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, FIELD.groundY - 24, 160, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (b.type === 'shelter') {
      rect(b.x - 28, FIELD.groundY - 64, 56, 64, '#a07038');
      rect(b.x - 24, FIELD.groundY - 20, 48, 20, '#8b5a2b');
      ctx.strokeStyle = '#5d3a1a'; ctx.lineWidth = 2; ctx.strokeRect(b.x - 28, FIELD.groundY - 64, 56, 64);
    }
  }

  // wolves
  for (const w of s.wolves) {
    if (!w.active) continue;
    rect(w.x, w.y, WOLF.width, WOLF.height, '#2a1a10');
    // eyes glow
    ctx.fillStyle = night ? '#ff4444' : '#7a2a10';
    circle(w.x + 8, w.y + 6, 3, '#ff4444');
    circle(w.x + WOLF.width - 8, w.y + 6, 3, '#ff4444');
  }

  // player
  rect(p.x, p.y, PLAYER.width, PLAYER.height, s.invuln > 0 ? '#ffd040' : PALETTE.player);
  circle(p.x + PLAYER.width / 2, p.y + 10, 6, '#2c2c2c');

  // light radius for player torch at night
  if (night) {
    const g = ctx.createRadialGradient(p.x + PLAYER.width / 2, p.y + PLAYER.height / 2, 4, p.x + PLAYER.width / 2, p.y + PLAYER.height / 2, 110);
    g.addColorStop(0, 'rgba(255,220,150,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x + PLAYER.width / 2, p.y + PLAYER.height / 2, 110, 0, Math.PI * 2);
    ctx.fill();
  }

  // overlay for night dimness
  if (night) {
    ctx.fillStyle = 'rgba(10,16,40,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  hud(s);
  if (s.buildMode) buildMenu(s);
  if (s.screen === SCREEN_TITLE) titleScreen(s);
  if (s.screen === SCREEN_OVER) gameOverScreen(s);
  if (s.paused) pauseScreen(s);
}

function hud(s) {
  const p = s.player;
  const y = 24;
  // health bar
  bar(24, y, 200, 16, p.health / PLAYER.maxHealth, PALETTE.health, 'HEALTH');
  // hunger bar
  bar(24, y + 26, 200, 16, p.hunger / PLAYER.maxHunger, PALETTE.hunger, 'HUNGER');
  // day counter
  const dayCycle = Math.floor(s.dayTime / (DAY_LENGTH * 2)) + 1;
  text(`Day ${dayCycle}`, 240, y + 12, { size: 16, bold: true });
  text(`Day ${dayCycle}`, 242, y + 12, { size: 16, bold: true, color: 'rgba(0,0,0,0.35)' });
  // score
  text(`Days survived: ${s.days}`, 330, y + 12, { size: 14, color: PALETTE.muted });
  // inventory
  text('Inventory:', 24, y + 58, { size: 14, color: PALETTE.muted });
  for (let i = 0; i < INVENTORY_SLOTS; i++) {
    const x = 24 + i * 46;
    const slot = s.inventory[i];
    const selected = i === s.selectedSlot;
    rect(x, y + 74, 40, 40, selected ? PALETTE.accent : '#222');
    ctx.strokeStyle = selected ? '#fff' : '#444'; ctx.lineWidth = selected ? 3 : 1; ctx.strokeRect(x, y + 74, 40, 40);
    if (slot) {
      circle(x + 20, y + 74 + 20, 11, RESOURCE[slot.type].color);
      text(`${slot.count}`, x + 33, y + 74 + 29, { size: 12, color: '#fff' });
    } else {
      text(i + 1, x + 20, y + 74 + 23, { size: 12, color: PALETTE.muted, center: true });
    }
  }
  // controls hint
  text('WASD move  |  click gather  |  1-6 select  |  E build  |  B campfire/shelter  |  M eat berry  |  P pause', 24, FIELD.height - 14, { size: 12, color: PALETTE.muted });
  // message
  if (s.messageTimer > 0 && s.message) {
    text(s.message, FIELD.width / 2, FIELD.height - 90, { size: 18, center: true, color: '#fff' });
  }
}

function bar(x, y, w, h, ratio, color, label) {
  rect(x, y, w, h, '#111');
  const fill = Math.max(0, Math.min(1, ratio)) * w;
  rect(x, y, fill, h, color);
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
  text(`${label}`, x, y - 6, { size: 12, color: PALETTE.muted });
  text(`${Math.round(ratio * 100)}%`, x + w + 4, y + 12, { size: 12, color: PALETTE.text });
}

function buildMenu(s) {
  rect(FIELD.width / 2 - 150, FIELD.height / 2 - 60, 300, 120, '#1b1f2a');
  ctx.strokeStyle = '#666'; ctx.lineWidth = 2; ctx.strokeRect(FIELD.width / 2 - 150, FIELD.height / 2 - 60, 300, 120);
  text('Build menu (E)', FIELD.width / 2, FIELD.height / 2 - 40, { center: true, size: 16, bold: true });
  const items = ['campfire', 'shelter'];
  items.forEach((k, i) => {
    const x = FIELD.width / 2 - 80 + i * 64;
    const chosen = s.buildChoice === k;
    rect(x, FIELD.height / 2, 48, 48, chosen ? PALETTE.accent : '#222');
    ctx.strokeStyle = chosen ? '#fff' : '#444'; ctx.strokeRect(x, FIELD.height / 2, 48, 48);
    if (k === 'campfire') { circle(x + 24, FIELD.height / 2 + 24, 14, '#ffa41c'); }
    else { rect(x + 10, FIELD.height / 2 + 6, 28, 36, '#a07038'); }
    text(k === 'campfire' ? 'Campfire' : 'Shelter', x + 24, FIELD.height / 2 + 62, { center: true, size: 12 });
    text(CRAFT[k].wood + ' wood / ' + CRAFT[k].stone + ' stone', x + 24, FIELD.height / 2 + 78, { center: true, size: 10, color: PALETTE.muted });
  });
}

function titleScreen(s) {
  rect(0, 0, FIELD.width, FIELD.height, '#0a1020');
  text('EMBERFALL ISLE', FIELD.width / 2, FIELD.height / 2 - 60, { center: true, size: 40, bold: true, color: '#f2c94c' });
  text('Stranded on a volcanic isle at dusk.', FIELD.width / 2, FIELD.height / 2 - 12, { center: true, size: 16, color: PALETTE.muted });
  text('Gather wood & stone by day. Build a campfire and shelter before night.', FIELD.width / 2, FIELD.height / 2 + 12, { center: true, size: 14, color: PALETTE.muted });
  text('Eat berries to keep hunger up. Wolves hunt at night.', FIELD.width / 2, FIELD.height / 2 + 30, { center: true, size: 14, color: PALETTE.muted });
  text('Press ENTER or click to begin', FIELD.width / 2, FIELD.height / 2 + 70, { center: true, size: 16, bold: true, color: '#fff' });
}

function gameOverScreen(s) {
  rect(0, 0, FIELD.width, FIELD.height, 'rgba(0,0,0,0.55)');
  text('GAME OVER', FIELD.width / 2, FIELD.height / 2 - 40, { center: true, size: 40, bold: true, color: '#e5534b' });
  text(`Days survived: ${s.days}`, FIELD.width / 2, FIELD.height / 2 + 4, { center: true, size: 18, color: '#fff' });
  text('Press ENTER or click to restart', FIELD.width / 2, FIELD.height / 2 + 44, { center: true, size: 16, color: PALETTE.muted });
}

function pauseScreen(s) {
  rect(0, 0, FIELD.width, FIELD.height, 'rgba(0,0,0,0.45)');
  text('PAUSED', FIELD.width / 2, FIELD.height / 2, { center: true, size: 32, bold: true, color: '#fff' });
}

export { rect, circle, text };
