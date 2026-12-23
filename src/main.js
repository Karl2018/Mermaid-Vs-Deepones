// Boot, fixed 60 Hz loop, integer scaling and scene switching.
import { W, H, TICK } from './config.js';
import { input, initInput, pollInput, releaseAll } from './core/input.js';
import { audio } from './core/audio.js';
import { settings, save, qualifies } from './core/storage.js';
import { newCanvas } from './gfx/pixel.js';
import { text } from './gfx/font.js';
import { buildMermaid } from './gfx/mermaid.js';
import { buildEnemies } from './gfx/enemies.js';
import { buildItems } from './gfx/items.js';
import { buildDagon } from './gfx/dagon.js';
import { buildTentacle } from './gfx/shoggoth.js';
import { portrait } from './gfx/portrait.js';
import { getBackground } from './gfx/backgrounds.js';
import { World } from './game/world.js';
import { Title } from './scenes/title.js';
import { Intro, Ending, Credits, NameEntry } from './scenes/cutscene.js';
import { Play } from './scenes/play.js';

const screen = document.getElementById('game'), out = screen.getContext('2d', { alpha: false });
const frame = newCanvas(W, H), g = frame.getContext('2d', { alpha: false });
g.imageSmoothingEnabled = false;
let scale = 1, scan = null;

/** Largest whole-number scale (in device pixels) that fits; fractional only below 1x. */
function resize() {
  const d = window.devicePixelRatio || 1, box = document.getElementById('stage').getBoundingClientRect(), s = Math.min(box.width * d / W, box.height * d / H);
  scale = s >= 1 ? Math.floor(s) : s; const w = Math.max(1, Math.round(W * scale)), h = Math.max(1, Math.round(H * scale));
  if (screen.width !== w || screen.height !== h) { screen.width = w; screen.height = h; }
  screen.style.width = w / d + 'px'; screen.style.height = h / d + 'px'; out.imageSmoothingEnabled = false; scan = null;
}
function scanlines() {
  const c = newCanvas(screen.width, screen.height), q = c.getContext('2d'), n = Math.max(2, Math.round(scale));
  q.fillStyle = 'rgba(0,0,0,0.32)'; for (let y = n - Math.ceil(n / 3); y < c.height; y += n) q.fillRect(0, y, c.width, Math.ceil(n / 3));
  const v = q.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.45, c.width / 2, c.height / 2, c.width * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,0.45)'); q.fillStyle = v; q.fillRect(0, 0, c.width, c.height);
  return c;
}

const SCENES = { title: Title, intro: Intro, play: Play, ending: Ending, credits: Credits, name: NameEntry };
const game = {
  art: null, world: null, scene: null, name: '', debug: new URLSearchParams(location.search).get('debug') === '1', boxes: false, fps: 60, fade: 0,
  go(name, o) { this.name = name; this.scene = new SCENES[name](this, o); this.fade = 1; },
  /** End of a run: record the score if it earned a place. */
  finish(score, level) { if (qualifies(score)) this.go('name', { score, level }); else this.go('title', 'scores'); },
};

function tick() {
  pollInput();
  if (input.hit.mute && game.name !== 'name') { settings.mute = !settings.mute; save(); audio.apply(); }
  if (game.debug && game.name === 'title') for (const c of input.codes) { const b = { Digit4: 'young', Digit5: 'split', Digit6: 'elder', Digit7: 'dagon' }[c]; if (b || /^Digit[1-3]$/.test(c)) { game.go('play', b ? { boss: b } : { level: +c[5] - 1 }); return; } }
  if (game.fade > 0) game.fade = Math.max(0, game.fade - 0.06);
  game.scene.update();
}
function render() {
  g.globalAlpha = 1; game.scene.draw(g);
  if (game.fade > 0) { g.globalAlpha = game.fade; g.fillStyle = '#02030a'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  if (settings.mute) text(g, 'Muted', W - 5, H - 12, '#8ab0c8', 1);
  if (game.debug) text(g, `${Math.round(game.fps)} FPS`, W - 5, 32, '#8af05a', 1);
  out.drawImage(frame, 0, 0, W, H, 0, 0, screen.width, screen.height);
  if (settings.crt) out.drawImage(scan || (scan = scanlines()), 0, 0);
}
let last = 0, acc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (game.manual) return;
  const dt = Math.min(100, now - last); last = now; acc += dt; if (dt > 0) game.fps += (1000 / dt - game.fps) * 0.05;
  if (Math.abs(acc - TICK) < 1.2) acc = TICK; // absorb vsync jitter on 60 Hz displays
  let n = 0; while (acc >= TICK && n < 6) { tick(); acc -= TICK; n++; } if (n === 6) acc = 0;
  render();
}

function progress(s, k) { g.fillStyle = '#05060f'; g.fillRect(0, 0, W, H); text(g, s, W / 2, 96, '#b8d8e8', 0.5); g.fillStyle = '#22407a'; g.fillRect(W / 2 - 50, 112, 100, 4); g.fillStyle = '#ffe07a'; g.fillRect(W / 2 - 50, 112, Math.round(100 * k), 4); out.drawImage(frame, 0, 0, W, H, 0, 0, screen.width, screen.height); return new Promise(r => setTimeout(r, 0)); }
async function boot() {
  resize(); addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
  initInput(screen, e => { const r = screen.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; });
  input.onGesture = () => audio.unlock();
  document.addEventListener('visibilitychange', () => { audio.setHidden(document.hidden); if (document.hidden) { releaseAll(); if (game.scene && game.scene.pause) game.scene.pause(); } });
  addEventListener('blur', () => { if (game.scene && game.scene.pause && !game.manual) game.scene.pause(); });
  const A = game.art = {}, jobs = [
    ['Braiding hair', () => { A.mermaid = buildMermaid(); A.portrait = portrait(); }], ['Hatching Deep Ones', () => { A.enemies = buildEnemies(); }], ['Polishing pearls', () => { A.items = buildItems(); A.tentacle = buildTentacle('elder'); }],
    ['Waking Dagon', () => { A.dagon = buildDagon(); }], ['Growing coral', () => getBackground(0)], ['Flooding Innsmouth', () => getBackground(1)], ["Raising Y'ha-nthlei", () => getBackground(2)],
  ];
  for (let i = 0; i < jobs.length; i++) { await progress(jobs[i][0], i / jobs.length); jobs[i][1](); }
  game.world = new World(A); game.go('title'); last = performance.now(); requestAnimationFrame(loop);
  if (game.debug) window.__game = Object.assign(game, { step: n => { for (let i = 0; i < n; i++) tick(); }, render, input, audio, settings });
}
boot();
