// Keyboard and mouse, gathered into one small state the main loop reads.
// A "press" is an edge (went down this frame), "held" is level — the cast
// charge and the reel both care about the difference.

export function makeInput(canvas) {
  const input = {
    mouseX: 0.62,        // fraction of the view width
    mouseY: 0.5,
    held: false,         // space or mouse button currently down
    pressed: false,      // went down since last frame
    released: false,     // went up since last frame
    keys: new Set(),     // discrete key presses this frame
    anyGesture: false,
  };
  let spaceDown = false;
  let mouseDown = false;

  function refreshHeld(wasHeld) {
    input.held = spaceDown || mouseDown;
    if (input.held && !wasHeld) input.pressed = true;
    if (!input.held && wasHeld) input.released = true;
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.anyGesture = true;
    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      e.preventDefault();
      const was = input.held;
      spaceDown = true;
      refreshHeld(was);
    } else {
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
      input.keys.add(key);
    }
  });
  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      const was = input.held;
      spaceDown = false;
      refreshHeld(was);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) / rect.width;
    input.mouseY = (e.clientY - rect.top) / rect.height;
  });
  canvas.addEventListener('pointerdown', (e) => {
    input.anyGesture = true;
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) / rect.width;
    input.mouseY = (e.clientY - rect.top) / rect.height;
    const was = input.held;
    mouseDown = true;
    refreshHeld(was);
  });
  window.addEventListener('pointerup', () => {
    const was = input.held;
    mouseDown = false;
    refreshHeld(was);
  });
  window.addEventListener('blur', () => {
    spaceDown = false;
    mouseDown = false;
    input.held = false;
  });

  input.endFrame = () => {
    input.pressed = false;
    input.released = false;
    input.keys.clear();
  };
  return input;
}
