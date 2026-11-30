// The screenshot scenes behind ?shot=start|play|end|night. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot, so the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { FIELD, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_SECONDS = 3;
const PLAY_SECONDS = 22;
const END_LIMIT_SECONDS = 400;
const SAMPLE = 1 / 30;

export function stageShot(name, world) {
  world.reset();
  const w = world;
  const st = w.state;
  if (name === 'start') {
    for (let i = 0; i < START_SECONDS / STEP; i++) w.step(STEP, null, true);
    w.state.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  if (name === 'night') {
    // Advance into night (75s = 60 day + 15 night)
    while (w.state.dayTime < 75) w.step(STEP, null, true);
    // Autopilot with gathering/building for a bit
    runAutopilot(w, 8);
    w.state.screen = SCREEN_PLAY;
    return { screen: SCREEN_PLAY };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i++) {
    runAutopilot(w, 1 / STEP);
    if (w.state.gameOver) break;
  }
  const over = w.state.gameOver;
  w.state.screen = over ? SCREEN_OVER : SCREEN_PLAY;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY };
}

function runAutopilot(w, steps) {
  for (let i = 0; i < steps; i++) {
    w.step(STEP, null, true);
    // Try to gather if near resource
    if (i % 15 === 0) w.gatherNearby();
    // Try to build campfire when we have materials
    if (i % 45 === 0 && w.countItem('wood') >= 4 && w.countItem('stone') >= 3) {
      w.craft('campfire');
    }
    // Try to build shelter later
    if (i % 45 === 0 && w.countItem('wood') >= 8 && w.countItem('stone') >= 2) {
      w.craft('shelter');
    }
    // Eat berries when hungry
    if (i % 90 === 0 && w.state.player.hunger < 60 && w.countItem('berry') > 0) {
      w.eatBerry();
    }
  }
}