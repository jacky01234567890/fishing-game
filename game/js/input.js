// input.js — mouse + keyboard, normalised into the 1280x720 logical space.
// main.js polls `input` each frame and consumes the edge-triggered queues.


const input = {
  x: W / 2,
  y: H / 2,
  down: false,          // mouse button or Space currently held
  pressed: false,       // went down this frame
  released: false,      // went up this frame
  keysPressed: new Set(),
  keysDown: new Set(),
  clickedAt: null,      // {x, y} of a completed click, for buttons
};

let downPos = null;
let downTime = 0;

function attachInput(canvas, G) {
  const toLogical = (e) => {
    // The canvas letterboxes the 1280x720 stage; undo that transform.
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    const ox = rect.left + (rect.width - W * scale) / 2;
    const oy = rect.top + (rect.height - H * scale) / 2;
    return { x: (e.clientX - ox) / scale, y: (e.clientY - oy) / scale };
  };

  canvas.addEventListener('pointermove', (e) => {
    const p = toLogical(e);
    input.x = p.x;
    input.y = p.y;
  });

  canvas.addEventListener('pointerdown', (e) => {
    ensureAudio(G);
    const p = toLogical(e);
    input.x = p.x;
    input.y = p.y;
    if (!input.down) input.pressed = true;
    input.down = true;
    downPos = p;
    downTime = performance.now();
    canvas.setPointerCapture?.(e.pointerId);
  });

  const release = (e) => {
    const p = toLogical(e);
    input.x = p.x;
    input.y = p.y;
    if (input.down) input.released = true;
    input.down = false;
    // A short, mostly stationary press counts as a click for UI buttons.
    if (downPos && performance.now() - downTime < 450
      && Math.hypot(p.x - downPos.x, p.y - downPos.y) < 14) {
      input.clickedAt = { x: p.x, y: p.y };
    }
    downPos = null;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  window.addEventListener('keydown', (e) => {
    ensureAudio(G);
    const key = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
    if (!e.repeat) {
      input.keysPressed.add(key);
      if (key === ' ' && !input.down) input.pressed = true;
    }
    input.keysDown.add(key);
    if (key === ' ') input.down = true;
  });

  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    input.keysDown.delete(key);
    if (key === ' ') {
      input.down = false;
      input.released = true;
    }
  });

  window.addEventListener('blur', () => {
    input.down = false;
    input.keysDown.clear();
  });
}

// Called at the end of every frame by main.js.
function clearEdges() {
  input.pressed = false;
  input.released = false;
  input.keysPressed.clear();
  input.clickedAt = null;
}

const keyPressed = (...keys) => keys.some((k) => input.keysPressed.has(k));
const keyDown = (...keys) => keys.some((k) => input.keysDown.has(k));

// Hit-test the buttons registered during the last draw. Returns the button
// id that was clicked this frame, or null.
function clickedButton(G) {
  if (!input.clickedAt) return null;
  const { x, y } = input.clickedAt;
  for (let i = G.buttons.length - 1; i >= 0; i--) {
    const b = G.buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

function hovered(G, b) {
  return input.x >= b.x && input.x <= b.x + b.w && input.y >= b.y && input.y <= b.y + b.h;
}
