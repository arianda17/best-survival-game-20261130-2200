// The Emberfall Isle simulation: world state, resources, crafting, hunger, wolves.
import { FIELD, STEP, DAY_LENGTH, PLAYER, INVENTORY_SLOTS, RESOURCE, CRAFT, WOLF } from './config.js';
import { createRng } from './random.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_OVER = 2;
export const SCREEN_PAUSED = 3;

export const ITEM_WOOD = 'wood';
export const ITEM_STONE = 'stone';
export const ITEM_BERRY = 'berry';
export const ITEM_CAMPFIRE = 'campfire';
export const ITEM_SHELTER = 'shelter';

export function createWorld(seed = 1) {
  const rng = createRng(seed);
  const state = {
    seed,
    rng,
    screen: SCREEN_TITLE,
    time: 0, // seconds since start (real)
    dayTime: 0, // within day/night cycle 0..DAY_LENGTH*2
    player: { x: FIELD.width / 2, y: FIELD.groundY - 40, vx: 0, vy: 0, health: PLAYER.maxHealth, hunger: PLAYER.maxHunger, facing: 1, invuln: 0 },
    resources: [],
    wolves: [],
    builds: [], // placed campfires/shelters
    inventory: Array.from({ length: INVENTORY_SLOTS }, () => null),
    selectedSlot: 0,
    score: 0,
    days: 0,
    best: Number(localStorage.getItem('emberfall-isle.best') || 0),
    message: '',
    messageTimer: 0,
    wolfSpawnTimer: 0,
    gameOver: false,
    paused: false,
    buildMode: false,
    buildChoice: 'campfire',
  };

  // Scatter resources
  const spawnResources = () => {
    state.resources = [];
    // wood nodes
    for (let i = 0; i < 14; i++) {
      state.resources.push({ type: ITEM_WOOD, x: 80 + rng.range(0, FIELD.width - 160), y: FIELD.groundY - 8, amount: 3 + rng.int(0, 2), active: true });
    }
    for (let i = 0; i < 10; i++) {
      state.resources.push({ type: ITEM_STONE, x: 80 + rng.range(0, FIELD.width - 160), y: FIELD.groundY - 8, amount: 2 + rng.int(0, 2), active: true });
    }
    for (let i = 0; i < 8; i++) {
      state.resources.push({ type: ITEM_BERRY, x: 80 + rng.range(0, FIELD.width - 160), y: FIELD.groundY - 6, amount: 2 + rng.int(0, 2), active: true });
    }
  };
  spawnResources();

  const reset = () => {
    state.time = 0;
    state.dayTime = 0;
    state.player = { x: FIELD.width / 2, y: FIELD.groundY - 40, vx: 0, vy: 0, health: PLAYER.maxHealth, hunger: PLAYER.maxHunger, facing: 1, invuln: 0 };
    state.wolves = [];
    state.builds = [];
    state.inventory = Array.from({ length: INVENTORY_SLOTS }, () => null);
    state.selectedSlot = 0;
    state.score = 0;
    state.days = 0;
    state.gameOver = false;
    state.paused = false;
    state.buildMode = false;
    spawnResources();
  };

  function isNight() {
    const cycle = state.dayTime % (DAY_LENGTH * 2);
    return cycle >= DAY_LENGTH;
  }

  function dayFactor() {
    // 0..1 daylight, 1 day, 0 night
    const cycle = state.dayTime % (DAY_LENGTH * 2);
    if (cycle < DAY_LENGTH) {
      // day: full, with dawn/dusk fades
      if (cycle < 8) return cycle / 8;
      if (cycle > DAY_LENGTH - 8) return (DAY_LENGTH - cycle) / 8;
      return 1;
    } else {
      return 0;
    }
  }

  function setMessage(m) { state.message = m; state.messageTimer = 2.5; }

  function addItem(type, count = 1) {
    // stack into existing
    for (let i = 0; i < state.inventory.length; i++) {
      const s = state.inventory[i];
      if (s && s.type === type) { s.count += count; return true; }
    }
    for (let i = 0; i < state.inventory.length; i++) {
      if (state.inventory[i] === null) { state.inventory[i] = { type, count }; return true; }
    }
    setMessage('Inventory full');
    return false;
  }

  function countItem(type) {
    return state.inventory.reduce((n, s) => n + (s && s.type === type ? s.count : 0), 0);
  }

  function removeItem(type, count) {
    let rem = count;
    for (let i = 0; i < state.inventory.length && rem > 0; i++) {
      const s = state.inventory[i];
      if (s && s.type === type) {
        const take = Math.min(s.count, rem);
        s.count -= take;
        rem -= take;
        if (s.count <= 0) state.inventory[i] = null;
      }
    }
    return rem === 0;
  }

  function gatherNearby() {
    const p = state.player;
    for (const r of state.resources) {
      if (!r.active) continue;
      const dx = r.x - p.x;
      if (Math.abs(dx) < PLAYER.gatherRadius && Math.abs(r.y - (p.y + PLAYER.height)) < 40) {
        r.amount -= 1;
        addItem(r.type, 1);
        setMessage(`+1 ${RESOURCE[r.type].name}`);
        if (r.amount <= 0) r.active = false;
        return true;
      }
    }
    return false;
  }

  function craft(choice) {
    const recipe = CRAFT[choice];
    if (!recipe) return false;
    for (const [k, v] of Object.entries(recipe)) {
      if (k === 'name') continue;
      if (countItem(k) < v) { setMessage('Not enough materials'); return false; }
    }
    for (const [k, v] of Object.entries(recipe)) {
      if (k === 'name') continue;
      removeItem(k, v);
    }
    // place build near player
    const p = state.player;
    state.builds.push({ type: choice, x: p.x + 40, y: FIELD.groundY - (choice === 'shelter' ? 60 : 0), active: true });
    addItem(choice, 1);
    // also keep in inventory? we placed it; remove the crafted item from inv to avoid dup? keep simple: placed counts as built
    // remove the crafted item we just added
    removeItem(choice, 1);
    setMessage(`${recipe.name} built`);
    return true;
  }

  function eatBerry() {
    if (countItem(ITEM_BERRY) <= 0) { setMessage('No berries'); return false; }
    removeItem(ITEM_BERRY, 1);
    state.player.hunger = Math.min(PLAYER.maxHunger, state.player.hunger + 35);
    state.player.health = Math.min(PLAYER.maxHealth, state.player.health + 5);
    setMessage('Ate a berry');
    return true;
  }

  function spawnWolf() {
    if (state.wolves.length >= WOLF.maxWolves) return;
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side < 0 ? -40 : FIELD.width + 40;
    state.wolves.push({ x, y: FIELD.groundY - WOLF.height, vx: 0, vy: 0, health: WOLF.health, cooldown: 0, active: true });
  }

  function step(dt, input, autopilot) {
    if (state.gameOver) return 0;
    if (state.paused) return 0;

    state.time += dt;
    state.dayTime += dt;

    // day counter
    const newDays = Math.floor(state.dayTime / (DAY_LENGTH * 2));
    if (newDays > state.days) {
      state.days = newDays;
      state.score = state.days;
      if (state.score > state.best) { state.best = state.score; localStorage.setItem('emberfall-isle.best', String(state.best)); }
      setMessage(`Day ${state.days + 1}`);
    }

    // player movement
    const p = state.player;
    let dir;
    if (autopilot !== undefined && autopilot !== null) {
      // autopilot: move toward nearest resource by day, away from wolves by night
      dir = autopilotDir(state);
    } else if (input) {
      dir = input.moveDir();
    } else {
      dir = { x: 0, y: 0 };
    }
    p.vx = dir.x * PLAYER.speed;
    p.vy = dir.y * PLAYER.speed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = Math.max(10, Math.min(FIELD.width - PLAYER.width - 10, p.x));
    p.y = Math.max(60, Math.min(FIELD.groundY - PLAYER.height, p.y));
    if (dir.x !== 0) p.facing = dir.x > 0 ? 1 : -1;

    // hunger
    p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrain * dt);
    if (p.hunger <= 0) {
      p.health = Math.max(0, p.health - PLAYER.healthDrainWhenStarving * dt);
    }
    if (p.invuln > 0) p.invuln -= dt;

    // wolf spawning at night
    if (isNight()) {
      state.wolfSpawnTimer -= dt;
      if (state.wolfSpawnTimer <= 0) {
        spawnWolf();
        state.wolfSpawnTimer = WOLF.spawnIntervalNight;
      }
    } else {
      state.wolfSpawnTimer = 2;
    }

    // wolves AI
    for (const w of state.wolves) {
      if (!w.active) continue;
      const dx = p.x - w.x;
      const dy = p.y - w.y;
      const dist = Math.hypot(dx, dy);
      if (dist < WOLF.detectionRange || isNight()) {
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        w.vx = nx * WOLF.speed;
        w.vy = ny * WOLF.speed * 0.3;
      } else {
        w.vx *= 0.9;
        w.vy = 0;
      }
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.y = Math.max(60, Math.min(FIELD.groundY - WOLF.height, w.y));
      if (w.cooldown > 0) w.cooldown -= dt;
      // attack
      if (dist < 30 && w.cooldown <= 0) {
        if (p.invuln <= 0) {
          p.health -= WOLF.damage;
          p.invuln = PLAYER.invulnerable;
          setMessage('Wolf hit!');
          if (p.health <= 0) {
            p.health = 0;
            state.gameOver = true;
            state.screen = SCREEN_OVER;
            if (state.score > state.best) { state.best = state.score; localStorage.setItem('emberfall-isle.best', String(state.best)); }
          }
        }
        w.cooldown = WOLF.attackCooldown;
      }
    }
    // remove dead wolves (none die from player currently except none) - keep all

    // campfire light heals? campfire near player restores hunger slowly? skip

    // message timer
    if (state.messageTimer > 0) state.messageTimer -= dt;

    // build mode handling done in main.js via input; here just keep flag

    return 0;
  }

  function autopilotDir(st) {
    const p = st.player;
    // flee from nearest wolf if close
    let nearestWolf = null, nd = Infinity;
    for (const w of st.wolves) {
      if (!w.active) continue;
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < nd) { nd = d; nearestWolf = w; }
    }
    if (nearestWolf && nd < 180) {
      const dx = p.x - nearestWolf.x;
      const dy = p.y - nearestWolf.y;
      const len = Math.hypot(dx, dy) || 1;
      return { x: dx / len, y: dy / len };
    }
    // gather nearest active resource
    let nearestRes = null, rd = Infinity;
    for (const r of st.resources) {
      if (!r.active) continue;
      const d = Math.hypot(r.x - p.x, r.y - p.y);
      if (d < rd) { rd = d; nearestRes = r; }
    }
    if (nearestRes) {
      const dx = nearestRes.x - p.x;
      const dy = nearestRes.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      return { x: dx / len, y: dy / len };
    }
    return { x: 0, y: 0 };
  }

  function interact(input, logicalMouse) {
    // gather
    if (gatherNearby()) return;
    // build
    if (state.buildMode) {
      craft(state.buildChoice);
      state.buildMode = false;
      return;
    }
    // eat with selected berry?
  }

  return {
    state,
    reset,
    step,
    isNight,
    dayFactor,
    gatherNearby,
    craft,
    eatBerry,
    addItem,
    countItem,
    removeItem,
    interact,
    setMessage,
    SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_PAUSED,
    ITEM_WOOD, ITEM_STONE, ITEM_BERRY, ITEM_CAMPFIRE, ITEM_SHELTER,
  };
}
