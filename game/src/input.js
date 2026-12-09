// Neon Orbit Pinball — keyboard, mouse and touch input.
// Left flipper: Z or ArrowLeft. Right flipper: Slash (/) or ArrowRight.
// Plunger: hold Space (or ArrowDown) to charge, release to launch.
// P pauses, R restarts, S toggles sound. A pointer press on the left or
// right half of the table fires that side's flipper.
export function makeInput(canvas, callbacks) {
  const state = {
    leftFlipper: false,
    rightFlipper: false,
    plungerHeld: false,
  };

  const LEFT_KEYS = new Set(['KeyZ', 'ArrowLeft']);
  const RIGHT_KEYS = new Set(['Slash', 'ArrowRight']);
  const PLUNGER_KEYS = new Set(['Space', 'ArrowDown']);

  function onKeyDown(event) {
    if (event.repeat) return;
    if (LEFT_KEYS.has(event.code)) {
      state.leftFlipper = true;
      callbacks.onFlipper('left', true);
      event.preventDefault();
    } else if (RIGHT_KEYS.has(event.code)) {
      state.rightFlipper = true;
      callbacks.onFlipper('right', true);
      event.preventDefault();
    } else if (PLUNGER_KEYS.has(event.code)) {
      state.plungerHeld = true;
      callbacks.onPlunger(true);
      event.preventDefault();
    } else if (event.code === 'KeyP') {
      callbacks.onPause();
    } else if (event.code === 'KeyR') {
      callbacks.onRestart();
    } else if (event.code === 'KeyS') {
      callbacks.onSoundToggle();
    } else if (event.code === 'Enter') {
      callbacks.onConfirm();
    }
  }

  function onKeyUp(event) {
    if (LEFT_KEYS.has(event.code)) {
      state.leftFlipper = false;
      callbacks.onFlipper('left', false);
    } else if (RIGHT_KEYS.has(event.code)) {
      state.rightFlipper = false;
      callbacks.onFlipper('right', false);
    } else if (PLUNGER_KEYS.has(event.code)) {
      state.plungerHeld = false;
      callbacks.onPlunger(false);
    }
  }

  function sideFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    return x < 0.5 ? 'left' : 'right';
  }

  function onPointerDown(event) {
    const side = sideFromEvent(event);
    if (side === 'left') {
      state.leftFlipper = true;
      callbacks.onFlipper('left', true);
    } else {
      state.rightFlipper = true;
      callbacks.onFlipper('right', true);
    }
    callbacks.onPointerDown(side);
    event.preventDefault();
  }

  function onPointerUp(event) {
    const side = sideFromEvent(event);
    if (side === 'left') {
      state.leftFlipper = false;
      callbacks.onFlipper('left', false);
    } else {
      state.rightFlipper = false;
      callbacks.onFlipper('right', false);
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return {
    state,
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    },
  };
}
