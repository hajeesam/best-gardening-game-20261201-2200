// Mouse and keyboard, read once a frame. Clicks and key presses queue up and
// are taken by the loop, so a fast click is never lost between frames.
// Coordinates are reported in the game's logical 1280x720 space, whatever the
// window size.

import { FIELD } from './tuning.js';

export function createControls(canvas) {
  const clicks = [];
  const keys = [];
  const mouse = { x: FIELD.width / 2, y: FIELD.height / 2, inside: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    clicks.push(p);
    event.preventDefault();
  });
  window.addEventListener('keydown', (event) => {
    // Ignore repeats: holding a key is one press.
    if (!event.repeat) keys.push(event.code);
    if (event.code === 'Space') event.preventDefault();
  });

  return {
    mouse,
    /** The oldest unhandled click, or null. */
    takeClick() {
      return clicks.shift() ?? null;
    },
    /** All key codes pressed since the last call, in order. */
    takeKeys() {
      return keys.splice(0, keys.length);
    },
  };
}
