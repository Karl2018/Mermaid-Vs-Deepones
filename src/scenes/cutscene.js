// Intro, ending, credits and high-score entry.
import { W, H } from '../config.js';
import { rand, clamp, TAU } from '../core/util.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { addScore } from '../core/storage.js';
import { draw } from '../gfx/pixel.js';
import { text, wrap, logo } from '../gfx/font.js';
import { sunrise } from '../gfx/portrait.js';
import { getBackground, drawBackground } from '../gfx/backgrounds.js';
import { INTRO, ENDING, CREDITS } from '../data/story.js';
import { panel } from './menu.js';

const PH = 150; // picture height; the caption sits below
let dawn = null;
const shade = (g, a, c = '#02030a') => { if (a <= 0) return; g.globalAlpha = Math.min(1, a); g.fillStyle = c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
const PIC = {
  reef(g, A, t) {
    drawBackground(g, getBackground(0), 40 + t * 0.4, t); for (let i = 0; i < 3; i++) draw(g, A.enemies.jelly[((t >> 3) + i * 2) % 6], 90 + i * 100, 52 + Math.sin(t * 0.03 + i * 2) * 8);
    g.save(); g.translate(290, 116); g.rotate(-Math.PI / 2); g.drawImage(A.items.thrown[(t >> 3) & 3].c, -20, -8); g.restore(); // the trident, upright in its shrine
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 0.02; g.fillStyle = i & 1 ? '#fff2a8' : '#8ffcff'; g.fillRect(Math.round(290 + Math.cos(a) * 28), Math.round(112 + Math.sin(a) * 34), 2, 2); }
    draw(g, A.mermaid.swimBare[(t / 8 | 0) % 6], 40 + t * 0.35, 96 + Math.sin(t * 0.04) * 6);
  },
  rise(g, A, t) {
    drawBackground(g, getBackground(1), t * 0.3, t);
    for (let i = 0; i < 9; i++) draw(g, A.enemies.swimmer[((t >> 3) + i) & 3], W + 40 + (i % 3) * 46 + i * 12 - t * 0.7, 34 + (i * 37) % 92 + Math.sin(t * 0.05 + i) * 5);
    draw(g, A.enemies.priest[(t >> 4) & 3], 318 - t * 0.12, 92); draw(g, A.enemies.spearman[(t >> 3) & 3], 366 - t * 0.2, 78); draw(g, A.enemies.charger[(t >> 3) & 3], 420 - t * 0.35, 120);
  },
  dagon(g, A, t) {
    drawBackground(g, getBackground(2), 100 + t * 0.1, t); const y = Math.max(8, 130 - t * 0.35), k = clamp((t - 60) / 200, 0, 1);
    draw(g, A.dagon.arms.get(-50, -46 + Math.sin(t * 0.03) * 8, 0, true, false), 130 + 40, y + 64); draw(g, A.dagon.torso, 130, y); draw(g, A.dagon.head[t > 230 ? 2 : 0], 210, y + 42); shade(g, 0.62 - k * 0.4);
    g.fillStyle = '#ffc828'; g.fillRect(190, Math.round(y + 20), 7, 11); g.fillRect(188, Math.round(y + 22), 11, 7); g.fillStyle = '#140408'; g.fillRect(191, Math.round(y + 19), 3, 13);
  },
  trident(g, A, t) {
    drawBackground(g, getBackground(0), 300 + t * 0.2, t); shade(g, 0.3, '#0a1440'); const x = Math.min(110, -80 + t * 2.4); draw(g, A.portrait, x, 6 + Math.sin(t * 0.03) * 2);
    if (t > 90) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * 0.03, r = 14 + (t * 0.7 + i * 9) % 30; g.fillStyle = i & 1 ? '#ffffff' : '#8ffcff'; g.fillRect(Math.round(x + 122 + Math.cos(a) * r), Math.round(39 + Math.sin(a) * r), 2, 2); }
  },
  fall(g, A, t) {
    const s = Math.round(rand(-2, 2) * clamp(1 - t / 300, 0, 1)); g.save(); g.translate(s, 0); drawBackground(g, getBackground(2), 60, t); const y = 20 + t * 0.32;
    draw(g, A.dagon.torsoRage, 180, y); draw(g, A.dagon.headRage[1], 252, y + 62); shade(g, 0.25); for (let i = 0; i < 10; i++) draw(g, A.items.debris[i % 3], (i * 83) % 380, ((t * (1.1 + i % 3 * 0.4) + i * 47) % 220) - 20);
    if (t % 23 < 12) draw(g, A.items.boom[(t % 23) >> 1], 200 + (t * 7) % 130, 60 + (t * 3) % 80); draw(g, A.mermaid.up[(t / 6 | 0) % 6], 80 + t * 0.1, 100 - t * 0.12); g.restore();
  },
  ascend(g, A, t) {
    const k = clamp((t - 110) / 70, 0, 1); drawBackground(g, getBackground(k < 0.5 ? 1 : 0), 120 + t * 0.3, t); shade(g, 1 - Math.abs(k - 0.5) * 2, k < 0.5 ? '#0a1a22' : '#1a5a9e');
    draw(g, A.mermaid.up[(t / 5 | 0) % 6], 120 + t * 0.35, 122 - t * 0.2); for (let i = 0; i < 26; i++) { g.fillStyle = '#c8f8ff'; g.fillRect((i * 61 + Math.sin(t * 0.05 + i) * 4) % W | 0, 215 - (t * (0.6 + i % 4 * 0.25) + i * 31) % 215 | 0, 1 + i % 2, 1 + i % 2); }
  },
  surface(g, A, t) { dawn = dawn || sunrise(); g.drawImage(dawn, 0, -20); draw(g, A.portrait, 14, 16 + Math.sin(t * 0.02)); g.fillStyle = '#fffce0'; for (let i = 0; i < 24; i++) if ((t + i * 13) % 60 < 26) g.fillRect(210 + (i * 37) % 84, 112 + (i * 17) % 40, 2, 1); },
};
class Slides {
  constructor(game, pages, song, done) { this.game = game; this.pages = pages; this.done = done; this.i = 0; this.t = 0; this.out = 0; audio.play(song); }
  update() {
    this.t++; const p = this.pages[this.i], n = Math.min(p.text.length, (this.t - 20) * 0.7 | 0), h = input.hit;
    if (this.t > 20 && n < p.text.length && this.t % 4 === 0) audio.sfx('type');
    if (this.out) { if (++this.out > 22) { this.out = 0; this.t = 0; if (++this.i >= this.pages.length) { this.i = this.pages.length - 1; this.t = 9999; this.done(); } } return; }
    if (h.pause || h.back) { this.done(); return; }
    if (h.fire || h.ok || input.pointer.click) { if (n < p.text.length) this.t = Math.ceil(p.text.length / 0.7) + 24; else this.out = 1; } else if (this.t > p.text.length / 0.7 + 260) this.out = 1;
  }
  draw(g) {
    const p = this.pages[this.i]; g.save(); g.beginPath(); g.rect(0, 0, W, PH); g.clip(); PIC[p.scene](g, this.game.art, this.t); g.restore();
    g.fillStyle = '#05060f'; g.fillRect(0, PH, W, H - PH); g.fillStyle = '#e0a838'; g.fillRect(0, PH, W, 1); g.fillStyle = '#8a5a1e'; g.fillRect(0, PH + 1, W, 1);
    const n = Math.max(0, (this.t - 20) * 0.7 | 0); let used = 0; wrap(p.text, 336).forEach((l, i) => { const s = l.slice(0, Math.max(0, n - used)); used += l.length + 1; if (s) text(g, s, 24, PH + 11 + i * 12, '#d8ecf8'); });
    if (n > p.text.length && this.t % 40 < 26) text(g, '>', W - 14, H - 14, '#ffe07a', 1); text(g, input.touch ? 'II: skip' : 'Esc: skip', W - 8, 6, '#ffffff', 1);
    shade(g, Math.max(1 - this.t / 20, this.out / 20));
  }
}
export class Intro extends Slides { constructor(game) { super(game, INTRO, 'title', () => game.go('play')); } }
export class Ending extends Slides { constructor(game, o) { super(game, ENDING, 'victory', () => game.go('credits', { ...o, from: 'ending' })); } }

export class Credits {
  constructor(game, o = {}) { this.game = game; this.o = o; this.t = 0; this.y = 0; this.L = logo('The End', ['#8a5a1e', '#e0a838', '#ffe07a', '#fff8d0'], 4); audio.play('victory'); }
  exit() { if (this.o.from === 'ending') this.game.finish(this.o.score, 4); else this.game.go('title'); }
  update() { this.t++; this.y += input.held.fire || input.held.down ? 1.8 : 0.45; if ((this.t > 15 && (input.hit.pause || input.hit.back || input.hit.ok)) || this.y > H + CREDITS.length * 15 + 150) this.exit(); }
  draw(g) {
    dawn = dawn || sunrise(); g.drawImage(dawn, 0, 0); shade(g, 0.55, '#0a0820'); const A = this.game.art; let y = H + 10 - this.y;
    if (this.o.from === 'ending') g.drawImage(this.L, Math.round(W / 2 - this.L.width / 2), Math.round(y - 4)); y += 60;
    for (const [k, s] of CREDITS) { if (y > -40 && y < H + 40) { if (k[0] === 's') { const e = A.enemies[k.slice(2)]; draw(g, e[(this.t >> 3) % Math.min(4, e.length)], 130, y + 4); text(g, s, 164, y, '#ffffff'); } else if (s) text(g, s, W / 2, y, k === 'h' ? '#ffe07a' : '#ffffff', 0.5); } y += k[0] === 's' ? 40 : 15; }
    draw(g, A.mermaid.swim[(this.t / 7 | 0) % 6], 50, 176 + Math.sin(this.t * 0.04) * 5); text(g, 'Hold fire to speed up', W - 8, 6, '#c8b0d8', 1);
  }
}
/** Arcade-style three-letter entry; also accepts typed letters. */
export class NameEntry {
  constructor(game, o) { this.game = game; this.o = o; this.t = 0; this.n = ['A', 'A', 'A']; this.i = 0; if (o.level < 4) audio.play('gameover'); }
  update() {
    this.t++; const h = input.hit, AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!'; let typed = false;
    for (const c of input.codes) { const m = /^Key([A-Z])$/.exec(c); if (m && this.t > 20) { this.n[this.i] = m[1]; this.i = Math.min(2, this.i + 1); typed = true; audio.sfx('move'); } }
    if (typed) return;
    if (h.up || h.down) { const k = AB.indexOf(this.n[this.i]); this.n[this.i] = AB[(k + (h.up ? 1 : AB.length - 1)) % AB.length]; audio.sfx('move'); }
    if (h.left || h.back) this.i = Math.max(0, this.i - 1); if (h.right) this.i = Math.min(2, this.i + 1);
    const p = input.pointer; if (p.click) { const k = Math.round((p.x - 160) / 32); if (p.y > 80 && p.y < 150 && k >= 0 && k < 3) { this.i = k; const q = AB.indexOf(this.n[k]); this.n[k] = AB[(q + (p.y < 112 ? 1 : AB.length - 1)) % AB.length]; audio.sfx('move'); } }
    if (this.t > 20 && (h.ok || h.fire || (p.click && p.y > 160))) { if (this.i < 2 && !p.click) { this.i++; audio.sfx('move'); } else { audio.sfx('select'); addScore(this.n.join(''), this.o.score, this.o.level); this.game.go('title', 'scores'); } }
  }
  draw(g) {
    drawBackground(g, getBackground(2), this.t * 0.3, this.t); panel(g, 62, 30, 260, 156); text(g, 'A new high score!', W / 2, 44, '#ff9df0', 0.5); text(g, this.o.score, W / 2, 62, '#ffe07a', 0.5);
    this.n.forEach((c, k) => { const x = 160 + k * 32, on = k === this.i; g.fillStyle = on ? '#22407a' : '#101630'; g.fillRect(x - 12, 100, 24, 24); if (on) { text(g, '~', x, 90 - 2, '#101630', 0.5); for (let j = 0; j < 4; j++) { g.fillStyle = '#ffe07a'; g.fillRect(x - j, 91 + j, j * 2 + 1, 1); g.fillRect(x - j, 132 - j, j * 2 + 1, 1); } } g.save(); g.translate(x, 105); g.scale(2, 2); text(g, c, 0, 0, on ? '#ffffff' : '#8ab0c8', 0.5); g.restore(); });
    text(g, 'Up and down choose, fire confirms', W / 2, 150, '#8ab0c8', 0.5); text(g, 'Done', W / 2, 168, '#ffe07a', 0.5);
  }
}
