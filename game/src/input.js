// Keyboard and mouse input for Emberrow Garden: hover tracking in garden coordinates,
// click actions, and one-shot key actions (tool keys, end day, pause, sell, mute, restart).
// The game loop pulls actions with takeActions() and clicks with takeClicks() each frame.
export const ACTION_END_DAY = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_SELL = 8;
export const ACTION_MUTE = 16;
export const ACTION_RESTART = 32;
export const ACTION_CYCLE_SEED = 64;
export const ACTION_TOOL_HOE = 128;
export const ACTION_TOOL_SEED = 256;
export const ACTION_TOOL_WATER = 512;
export const ACTION_TOOL_HARVEST = 1024;

export function createInput(canvas, toGarden) {
  let actions = 0;
  const clicks = [];
  const mouse = { x: -1, y: -1, inside: false };
  const keys = new Set();

  function gardenPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    return toGarden ? toGarden(x, y) : { x, y };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = gardenPoint(event);
    mouse.x = p.x; mouse.y = p.y; mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    const p = gardenPoint(event);
    clicks.push({ x: p.x, y: p.y, button: event.button });
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_END_DAY | ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    else if (event.code === 'KeyS') actions |= ACTION_SELL;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'KeyR') actions |= ACTION_RESTART;
    else if (event.code === 'KeyQ') actions |= ACTION_CYCLE_SEED;
    else if (event.code === 'Digit1') actions |= ACTION_TOOL_HOE;
    else if (event.code === 'Digit2') actions |= ACTION_TOOL_SEED;
    else if (event.code === 'Digit3') actions |= ACTION_TOOL_WATER;
    else if (event.code === 'Digit4') actions |= ACTION_TOOL_HARVEST;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  function takeClicks() {
    return clicks.splice(0, clicks.length);
  }

  return { mouse, takeActions, takeClicks };
}
