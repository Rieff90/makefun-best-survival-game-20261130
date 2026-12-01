// Cinderfen - keyboard and mouse, kept in one plain object the rest of the game reads.

export function createInputState() {
  return {
    up: false, down: false, left: false, right: false,
    dash: false,
    primaryPressed: false,
    secondaryPressed: false,
    mouseX: 0, mouseY: 0,
    worldMouseX: 0, worldMouseY: 0,
    craftRequested: -1,
    eatRequested: false,
    toggleCrafting: false,
  };
}

// Keys that must not also scroll the page while the game has focus.
const CAPTURED = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

export function bindKeyboard(canvas, input, onSelectSlot, onToggleCrafting) {
  function setKey(code, value) {
    if (code === 'KeyW' || code === 'ArrowUp') input.up = value;
    if (code === 'KeyS' || code === 'ArrowDown') input.down = value;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = value;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = value;
    if (code === 'Space') input.dash = value;
  }

  function onKeyDown(event) {
    if (CAPTURED.has(event.code)) event.preventDefault();
    setKey(event.code, true);
    if (event.repeat) return;
    const digit = /^Digit([1-8])$/.exec(event.code);
    if (digit) onSelectSlot(Number(digit[1]) - 1);
    if (event.code === 'KeyC') onToggleCrafting();
    if (event.code === 'KeyE') input.eatRequested = true;
  }

  function onKeyUp(event) {
    if (CAPTURED.has(event.code)) event.preventDefault();
    setKey(event.code, false);
  }

  function onBlur() {
    input.up = input.down = input.left = input.right = input.dash = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
  };
}

export function bindMouse(canvas, input) {
  function toLocal(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
  }

  function onMove(event) {
    const p = toLocal(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  }

  function onDown(event) {
    const p = toLocal(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (event.button === 0) input.primaryPressed = true;
    if (event.button === 2) input.secondaryPressed = true;
  }

  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mousedown', onDown);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return () => {
    canvas.removeEventListener('mousemove', onMove);
    canvas.removeEventListener('mousedown', onDown);
  };
}
