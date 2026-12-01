// The screenshot scenes behind ?shot=start|play|boss|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (look ahead each way the keeper could move, keep clear of
// beasts and shots, sit under the lowest beast to shoot it, chase the lowest
// ember when the sky is clear), so the frame is
// what a short game really looks like and the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const BOSS_SECONDS = 9;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
const MARGIN = 12;

/** Seconds until moving in `direction` runs the keeper into a beast or a shot. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * PLAYER.speed * t));
    const centre = x + player.width / 2;
    for (const enemy of state.enemies) {
      const y = enemy.y + enemy.speed * t;
      if (y + enemy.def.radius > player.y && y - enemy.def.radius < player.y + player.height
        && Math.abs(enemy.x - centre) < enemy.def.radius + player.width / 2 + MARGIN) return t;
    }
    for (const shot of state.enemyBullets) {
      const sx = shot.x + shot.vx * t;
      const sy = shot.y + shot.vy * t;
      if (sy > player.y && sy < player.y + player.height && Math.abs(sx - centre) < 34) return t;
    }
  }
  return Infinity;
}

/** Of the safe ways to move, the one under the lowest beast (to shoot it) — or the lowest ember when the sky is clear. */
function autopilot(state, horizon) {
  const player = state.player;
  let beast = null;
  for (const enemy of state.enemies) {
    if (enemy.type === 'king') continue;
    if (beast === null || enemy.y > beast.y) beast = enemy;
  }
  let target;
  if (beast !== null) {
    target = beast.x;
  } else if (state.boss) {
    target = state.boss.x;
  } else {
    let ember = null;
    for (const item of state.embers) {
      if (ember === null || item.y > ember.y) ember = item;
    }
    target = ember === null ? FIELD.width / 2 : ember.x;
  }
  const centre = player.x + player.width / 2;
  const wanted = target > centre + 8 ? 1 : target < centre - 8 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (let index = 0; index < DIRECTIONS.length && bestTime !== Infinity; index += 1) {
    const time = timeToHit(state, DIRECTIONS[index], horizon);
    if (time > bestTime) {
      bestTime = time;
      best = DIRECTIONS[index];
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play, boss or end) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name === 'boss') {
    world.stageBoss();
    for (let index = 0; index < BOSS_SECONDS / STEP; index += 1) {
      world.step(STEP, autopilot(world.state, 0.7), true);
      if (world.state.phase === 'over') break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'play') {
    world.startRun();
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(world.state, 0.7), true);
      if (events.includes(EVENT_OVER)) break;
    }
    if (world.state.phase === 'over') {
      // A careless pilot still dies early: restage with a steadier hand.
      world.startRun();
      for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
        const events = world.step(STEP, autopilot(world.state, 1.1), true);
        if (events.includes(EVENT_OVER)) break;
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    world.startRun();
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(world.state, 0.2), true);
      if (events.includes(EVENT_OVER)) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  world.reset();
  for (let index = 0; index < START_SECONDS / STEP; index += 1) {
    world.step(STEP, 0, false);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
