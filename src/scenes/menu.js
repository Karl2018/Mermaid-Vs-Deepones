// Shared list menu: works with keys, stick, pad, mouse and taps.
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { settings, save } from '../core/storage.js';
import { text, textWidth } from '../gfx/font.js';
import { W } from '../config.js';

export class Menu {
  /** items: { label | () => label, act, adj(dir) } */
  constructor(items, { x = W / 2, y = 100, gap = 14, back = null } = {}) { Object.assign(this, { items, x, y, gap, back }); this.i = 0; this.t = 0; }
  label(it) { return typeof it.label === 'function' ? it.label() : it.label; }
  update() {
    this.t++; const n = this.items.length, h = input.hit, p = input.pointer;
    if (h.up || h.down) { this.i = (this.i + (h.down ? 1 : n - 1)) % n; audio.sfx('move'); }
    const over = this.items.findIndex((it, k) => Math.abs(p.y - (this.y + k * this.gap + 3)) < this.gap / 2 && Math.abs(p.x - this.x) < Math.max(56, textWidth(this.label(it)) / 2 + 14));
    if (p.moved && over >= 0 && over !== this.i) { this.i = over; audio.sfx('move'); }
    const it = this.items[this.i];
    if ((h.left || h.right) && it.adj) { it.adj(h.right ? 1 : -1); audio.sfx('move'); return; }
    if (p.click && over >= 0) { this.i = over; const q = this.items[over]; if (q.adj) { q.adj(p.x < this.x ? -1 : 1); audio.sfx('move'); } else { audio.sfx('select'); q.act(); } return; }
    if (h.fire || h.ok) { if (it.act) { audio.sfx('select'); it.act(); } else if (it.adj) { it.adj(1); audio.sfx('move'); } return; }
    if ((h.back || h.pause) && this.back) { audio.sfx('back'); this.back(); }
  }
  draw(g) {
    this.items.forEach((it, k) => {
      const on = k === this.i, s = this.label(it), y = this.y + k * this.gap; text(g, s, this.x, y, on ? '#ffe07a' : '#b8d8e8', 0.5);
      if (on) { const w = textWidth(s) / 2 + 9 + Math.round(Math.sin(this.t * 0.12)); text(g, '>', this.x - w, y, '#ff9df0', 0.5); text(g, '<', this.x + w, y, '#ff9df0', 0.5); }
    });
  }
}
const bar = n => '#'.repeat(0) + '['.concat('='.repeat(n), '-'.repeat(10 - n), ']');
/** Options, used from the title and from the pause screen. */
export function optionsMenu(back, y = 72) {
  const step = (k, lo, hi, wrap) => d => { let v = settings[k] + d; if (wrap) v = v > hi ? lo : v < lo ? hi : v; settings[k] = Math.max(lo, Math.min(hi, v)); save(); audio.apply(); };
  const flip = k => () => { settings[k] = !settings[k]; save(); audio.apply(); };
  return new Menu([
    { label: () => `Music ${bar(settings.music)}`, adj: step('music', 0, 10) },
    { label: () => `Effects ${bar(settings.sfx)}`, adj: step('sfx', 0, 10) },
    { label: () => `Sound: ${settings.mute ? 'Muted' : 'On'}`, adj: flip('mute') },
    { label: () => `Screen shake: ${['Off', 'Gentle', 'Full'][settings.shake]}`, adj: step('shake', 0, 2, true) },
    { label: () => `Reduced flashing: ${settings.reduceFlash ? 'On' : 'Off'}`, adj: flip('reduceFlash') },
    { label: () => `CRT scanlines: ${settings.crt ? 'On' : 'Off'}`, adj: flip('crt') },
    { label: 'Back', act: back },
  ], { y, back });
}
/** Dark framed panel with cut corners. */
export function panel(g, x, y, w, h, a = 0.86) {
  g.globalAlpha = a; g.fillStyle = '#080a20'; g.fillRect(x + 2, y, w - 4, h); g.fillRect(x, y + 2, w, h - 4); g.globalAlpha = 1;
  g.fillStyle = '#e0a838'; g.fillRect(x + 3, y + 1, w - 6, 1); g.fillRect(x + 3, y + h - 2, w - 6, 1); g.fillRect(x + 1, y + 3, 1, h - 6); g.fillRect(x + w - 2, y + 3, 1, h - 6);
  g.fillStyle = '#fff2a8'; for (const [i, j] of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]]) g.fillRect(x + i, y + j, 1, 1);
}
