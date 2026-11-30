// Keyboard + mouse input state. No external deps.

export function createInput() {
  const keys = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false };
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (down) keys.add(k);
    else keys.delete(k);
    if ([' ', 'e', 'escape', 'p'].includes(k)) e.preventDefault();
  };
  const onMouseMove = (e) => {
    const rect = e.target.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  };
  const onMouseDown = (e) => { mouse.down = true; mouse.clicked = true; };
  const onMouseUp = () => { mouse.down = false; };
  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; });
  return {
    keys,
    mouse,
    /** Call once per frame to clear the one-shot clicked flag. */
    step() { mouse.clicked = false; },
    isDown(key) { return keys.has(key.toLowerCase()); },
    /** WASD / Arrows as a direction vector. */
    moveDir() {
      let x = 0, y = 0;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (x !== 0 && y !== 0) { const inv = 1 / Math.sqrt(2); x *= inv; y *= inv; }
      return { x, y };
    },
    justClicked() { return mouse.clicked; },
  };
}