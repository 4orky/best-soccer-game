// Keyboard and mouse, with no browser defaults leaking into play.
// Movement keys are WASD or arrows; Space shoots (hold to charge), X or a
// left click passes, Shift sprints, P pauses, M mutes, Enter starts.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const released = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };

  const MOVE = {
    KeyW: [0, -1], ArrowUp: [0, -1],
    KeyS: [0, 1], ArrowDown: [0, 1],
    KeyA: [-1, 0], ArrowLeft: [-1, 0],
    KeyD: [1, 0], ArrowRight: [1, 0],
  };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    released.add(event.code);
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  return {
    /** Normalised movement vector from the held movement keys. */
    move() {
      let x = 0;
      let y = 0;
      for (const code of keys) {
        const dir = MOVE[code];
        if (dir) { x += dir[0]; y += dir[1]; }
      }
      const len = Math.hypot(x, y);
      return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    sprint() {
      return keys.has('ShiftLeft') || keys.has('ShiftRight');
    },
    shootHeld() {
      return keys.has('Space');
    },
    shootReleased() {
      return released.has('Space');
    },
    passPressed() {
      return pressed.has('KeyX') || mouse.clicked;
    },
    /** True once for each fresh keydown since the last poll. */
    wasPressed(code) {
      return pressed.has(code);
    },
    mouse() {
      return mouse;
    },
    /** Call once per frame after the game has read the input. */
    endFrame() {
      pressed.clear();
      released.clear();
      mouse.clicked = false;
    },
  };
}
