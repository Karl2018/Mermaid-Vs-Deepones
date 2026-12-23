// Keyboard, gamepad, touch and pointer merged into one set of virtual buttons.
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'fire', KeyZ: 'fire', KeyX: 'throw', KeyC: 'bomb', KeyP: 'pause', Escape: 'pause', KeyM: 'mute', Enter: 'ok', NumpadEnter: 'ok', Backspace: 'back',
};
const BTN = ['left', 'right', 'up', 'down', 'fire', 'throw', 'bomb', 'pause', 'mute', 'ok', 'back'];
const PAD = { 0: 'fire', 7: 'fire', 5: 'fire', 2: 'throw', 6: 'throw', 1: 'bomb', 3: 'bomb', 9: 'pause', 8: 'mute', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const zero = () => Object.fromEntries(BTN.map(b => [b, false]));

export const input = {
  held: zero(), hit: zero(), ax: 0, ay: 0, touch: false,
  pointer: { x: -1, y: -1, click: false, moved: false },
  codes: [],            // raw key codes pressed this tick (debug keys, name entry)
  onGesture: null,      // called on the first real user gesture, to unlock audio
};
const src = { key: zero(), pad: zero(), touch: zero() }, queued = zero();
const stick = { x: 0, y: 0 }; let padAx = 0, padAy = 0, queuedCodes = [], click = false, moved = false;
const press = (s, b) => { if (!src[s][b]) queued[b] = true; src[s][b] = true; };
const release = (s, b) => { src[s][b] = false; };
const gesture = () => input.onGesture && input.onGesture();

/** Release everything, e.g. when the window loses focus. */
export function releaseAll() { for (const s in src) for (const b of BTN) src[s][b] = false; stick.x = stick.y = 0; }

export function initInput(canvas, toGame) {
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const b = KEYS[e.code];
    if (b || /^(Digit|F[1-9]$)/.test(e.code)) { if (b) e.preventDefault(); }
    if (e.repeat) return;
    gesture(); queuedCodes.push(e.code);
    if (b) press('key', b);
  });
  addEventListener('keyup', e => { const b = KEYS[e.code]; if (b) release('key', b); });
  addEventListener('blur', releaseAll);
  canvas.addEventListener('pointermove', e => { const p = toGame(e); input.pointer.x = p.x; input.pointer.y = p.y; moved = true; });
  canvas.addEventListener('pointerdown', e => {
    gesture();
    const p = toGame(e); input.pointer.x = p.x; input.pointer.y = p.y; click = true;
    if (e.pointerType === 'touch') showTouch();
  });
  addEventListener('pointerup', gesture);
  if (matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch')) showTouch();
  initTouch();
}

function showTouch() { if (!input.touch) { input.touch = true; document.body.classList.add('touch'); dispatchEvent(new Event('resize')); } }
function initTouch() {
  const pad = document.getElementById('stick'), nub = document.getElementById('nub');
  let id = null;
  const move = e => {
    const r = pad.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    nub.style.transform = `translate(${x * R * 0.6}px, ${y * R * 0.6}px)`;
    stick.x = m < 0.18 ? 0 : x; stick.y = m < 0.18 ? 0 : y;
    const D = { left: x < -0.5, right: x > 0.5, up: y < -0.5, down: y > 0.5 }; // lets the stick drive menus
    for (const b in D) D[b] ? press('touch', b) : release('touch', b);
  };
  const end = e => { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; nub.style.transform = ''; for (const b of ['left', 'right', 'up', 'down']) release('touch', b); };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); gesture(); id = e.pointerId; pad.setPointerCapture(id); move(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  for (const el of document.querySelectorAll('[data-btn]')) {
    const b = el.dataset.btn;
    el.addEventListener('pointerdown', e => { e.preventDefault(); gesture(); el.setPointerCapture(e.pointerId); el.classList.add('on'); press('touch', b); });
    const up = () => { el.classList.remove('on'); release('touch', b); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  document.addEventListener('contextmenu', e => { if (input.touch) e.preventDefault(); });
}
function pollPad() {
  padAx = padAy = 0;
  const now = zero();
  let any = false;
  for (const p of (navigator.getGamepads ? navigator.getGamepads() : [])) {
    if (!p || !p.connected) continue;
    any = true;
    for (const i in PAD) if (p.buttons[i] && p.buttons[i].pressed) now[PAD[i]] = true;
    const x = p.axes[0] || 0, y = p.axes[1] || 0;
    if (Math.hypot(x, y) > 0.25) { padAx = x; padAy = y; if (x < -0.5) now.left = true; if (x > 0.5) now.right = true; if (y < -0.5) now.up = true; if (y > 0.5) now.down = true; }
  }
  if (any) gesturePad(now);
  for (const b of BTN) now[b] ? press('pad', b) : release('pad', b);
}
const gesturePad = now => { if (BTN.some(b => now[b] && !src.pad[b])) gesture(); };

/** Latch input for one fixed update. */
export function pollInput() {
  pollPad();
  for (const b of BTN) { input.held[b] = src.key[b] || src.pad[b] || src.touch[b]; input.hit[b] = queued[b]; queued[b] = false; }
  input.codes = queuedCodes; queuedCodes = [];
  input.pointer.click = click; input.pointer.moved = moved; click = moved = false;
  let x = stick.x || padAx, y = stick.y || padAy;
  if (!x && !y) { x = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0); y = (input.held.down ? 1 : 0) - (input.held.up ? 1 : 0); }
  const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  input.ax = x; input.ay = y;
}
