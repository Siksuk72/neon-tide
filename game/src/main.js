// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and game over.
//
// ?seed=N fixes the tide. ?shot=start|play|boss|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CLEAR, EVENT_COIN, EVENT_HIT, EVENT_OVER, EVENT_POWER, EVENT_SHOOT, EVENT_WAVE, EVENT_WON } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function playSound(event) {
  if (event === EVENT_SHOOT) audio.shoot();
  else if (event === EVENT_HIT) audio.hit();
  else if (event === EVENT_COIN) audio.coin();
  else if (event === EVENT_POWER) audio.power();
  else if (event === EVENT_WAVE || event === EVENT_CLEAR) audio.wave();
  else if (event === EVENT_OVER) audio.over();
  else if (event === EVENT_WON) audio.wave();
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audioUnlocked = () => audio.unlock();
  window.addEventListener('pointerdown', audioUnlocked);
  window.addEventListener('keydown', audioUnlocked);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function describeStatus() {
    const s = world.state;
    if (screen === SCREEN_TITLE) status.textContent = 'NEON TIDE — press Space or click to play. Steer with arrows or mouse, fire with Space.';
    else if (screen === SCREEN_OVER) status.textContent = `Game over. Final score ${s.score}. Wave ${s.wave} of 12. Press Space to play again.`;
    else if (screen === SCREEN_PAUSED) status.textContent = 'Paused. Press P to keep playing.';
    else status.textContent = `Score ${s.score}. Lanterns ${s.lives}. Wave ${s.wave} of 12. Dawn in ${Math.max(0, Math.ceil(s.dawn))} seconds.`;
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;

    if (input.consume(ACTION_PAUSE) && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
    }
    if (input.consume('restart') && screen !== SCREEN_TITLE) {
      world.startRun();
      screen = SCREEN_PLAY;
    }
    if (screen === SCREEN_TITLE && input.consume(ACTION_CONFIRM)) {
      world.startRun();
      screen = SCREEN_PLAY;
    } else if (screen === SCREEN_OVER && input.consume(ACTION_CONFIRM)) {
      world.startRun();
      screen = SCREEN_PLAY;
    }

    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = world.step(STEP, input.steer(world.state.player.x, world.state.player.width), input.firing);
        for (const event of events) playSound(event);
        if (world.state.phase === 'over') {
          screen = SCREEN_OVER;
          if (world.state.score > best) {
            best = world.state.score;
            saveBest(best);
          }
          break;
        }
      }
    } else if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        accumulator -= STEP;
        world.step(STEP, 0, false);
      }
    }

    renderer.draw(world.state, screen, best);
    describeStatus();
    requestAnimationFrame(frame);
  }

  describeStatus();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
