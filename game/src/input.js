// Keyboard, mouse and touch input, read every frame as one small state:
// which way the keeper steers (-1, 0, 1), whether the lantern is firing,
// and the edge-triggered actions (confirm, pause, restart).
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

export function createInput(canvas) {
  const keys = new Set();
  let firing = false;
  let mouseX = null;
  let confirmPressed = false;
  let pausePressed = false;
  let restartPressed = false;

  function down(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) {
      event.preventDefault();
    }
    keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    if (event.key === ' ' || event.key === 'Enter') {
      confirmPressed = true;
      firing = true;
    }
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') pausePressed = true;
    if (event.key === 'r' || event.key === 'R') restartPressed = true;
  }

  function up(event) {
    keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    if (event.key === ' ') firing = false;
  }

  function pointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
  }

  function pointerDown(event) {
    pointerMove(event);
    firing = true;
    confirmPressed = true;
  }

  function pointerUp() {
    firing = false;
  }

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('touchmove', (event) => event.preventDefault(), { passive: false });

  return {
    /** -1, 0 or 1: keyboard wins; the mouse steers toward the pointer when held still. */
    steer(playerX, playerWidth) {
      let dir = 0;
      if (keys.has('ArrowLeft') || keys.has('a')) dir -= 1;
      if (keys.has('ArrowRight') || keys.has('d')) dir += 1;
      if (dir === 0 && mouseX !== null) {
        const centre = playerX + playerWidth / 2;
        if (mouseX < centre - 10) dir = -1;
        else if (mouseX > centre + 10) dir = 1;
      }
      return dir;
    },
    get firing() {
      return firing || keys.has(' ');
    },
    consume(action) {
      if (action === ACTION_CONFIRM && confirmPressed) {
        confirmPressed = false;
        return true;
      }
      if (action === ACTION_PAUSE && pausePressed) {
        pausePressed = false;
        return true;
      }
      if (action === 'restart' && restartPressed) {
        restartPressed = false;
        return true;
      }
      return false;
    },
    /** Test and shot drivers steer the keeper without a real keyboard. */
    drive(direction, fire) {
      keys.clear();
      if (direction < 0) keys.add('ArrowLeft');
      if (direction > 0) keys.add('ArrowRight');
      firing = fire;
      mouseX = null;
    },
  };
}
