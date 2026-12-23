// Particles, explosions, warning zones, lightning arcs and score pop-ups (all pooled).
import { Pool, TAU, rand } from '../core/util.js';
import { newCanvas } from '../gfx/pixel.js';
import { draw } from '../gfx/pixel.js';
import { text } from '../gfx/font.js';
import { settings } from '../core/storage.js';

const HATCH = [0, 1].map(k => {
  const c = newCanvas(8, 8), g = c.getContext('2d');
  g.fillStyle = k ? '#ffb040' : '#ff3048';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 8 < 3) g.fillRect(x, y, 1, 1);
  return c;
});
export class Fx {
  constructor(items) {
    this.it = items;
    this.parts = new Pool(420, () => ({}));
    this.booms = new Pool(48, () => ({}));
    this.arcs = new Pool(24, () => ({ p: new Float32Array(16) }));
    this.pops = new Pool(24, () => ({}));
    this.zones = new Pool(16, () => ({}));
    this.pat = null;
  }
  clear() { for (const k of ['parts', 'booms', 'arcs', 'pops', 'zones']) this[k].clear(); }
  part(x, y, vx, vy, life, color, o = {}) {
    const p = this.parts.get(); if (!p) return;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = p.max = life; p.color = color; p.size = o.size || 1; p.drag = o.drag || 0.96; p.grav = o.grav || 0; p.bubble = o.bubble || 0;
  }
  burst(x, y, n, colors, speed = 2, life = 26, o) { for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(0.3, 1) * speed; this.part(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.5, 1) * life, colors[i % colors.length], o); } }
  bubble(x, y, n = 1) { for (let i = 0; i < n; i++) this.part(x + rand(-4, 4), y + rand(-3, 3), rand(-0.4, 0.1), rand(-0.7, -0.3), rand(40, 90), '#c8f8ff', { drag: 0.995, bubble: 1 + (Math.random() * 2.4 | 0) }); }
  boom(x, y, delay = 0) { const b = this.booms.get(); if (b) { b.x = x; b.y = y; b.t = -delay; } }
  explode(x, y, size = 1) {
    this.boom(x, y);
    for (let i = 1; i < size * 2; i++) this.boom(x + rand(-10, 10) * size, y + rand(-10, 10) * size, i * 3);
    this.burst(x, y, 9 * size, ['#fff0a0', '#ff9a40', '#e03a4a', '#ffffff'], 1.6 + size * 0.7, 24, { size: size > 1 ? 2 : 1 });
    this.bubble(x, y, 3);
  }
  arc(x0, y0, x1, y1) {
    const a = this.arcs.get(); if (!a) return;
    a.life = 9; a.n = 8;
    for (let i = 0; i < 8; i++) { const t = i / 7, j = i && i < 7 ? 5 : 0; a.p[i * 2] = x0 + (x1 - x0) * t + rand(-j, j); a.p[i * 2 + 1] = y0 + (y1 - y0) * t + rand(-j, j); }
  }
  pop(x, y, s, color = '#fff0a0') { const p = this.pops.get(); if (p) { p.x = x; p.y = y; p.s = s; p.color = color; p.life = 40; } }
  /** Telegraph an area for `time` ticks before danger arrives. */
  zone(x, y, w, h, time, kind = 0) { const z = this.zones.get(); if (z) { z.x = x; z.y = y; z.w = w; z.h = h; z.t = 0; z.time = time; z.kind = kind; } return z; }
  update() {
    this.parts.update(p => { p.x += p.vx; p.y += p.vy; p.vx *= p.drag; p.vy = p.vy * p.drag + p.grav; return --p.life <= 0; });
    this.booms.update(b => ++b.t >= 28);
    this.arcs.update(a => --a.life <= 0);
    this.pops.update(p => { p.y -= 0.45; return --p.life <= 0; });
    this.zones.update(z => ++z.t >= z.time);
  }
  drawZones(g) {
    if (!this.pat) this.pat = HATCH.map(c => g.createPattern(c, 'repeat'));
    this.zones.each(z => {
      const k = z.t / z.time, blink = settings.reduceFlash ? 0.5 : 0.36 + 0.24 * Math.sin(z.t * (0.25 + k * 0.45));
      const grow = Math.min(1, z.t / 8), h = z.h * grow, w = z.w < z.h ? z.w * grow : z.w, x = Math.round(z.x + (z.w - w) / 2), y = Math.round(z.y + (z.h - h) / 2);
      g.save(); g.globalAlpha = blink; g.translate(-(z.t >> 1) % 8, 0); g.fillStyle = this.pat[z.kind];
      g.fillRect(x + (z.t >> 1) % 8, y, Math.round(w), Math.round(h)); g.restore();
      g.fillStyle = z.kind ? '#ffd080' : '#ff7a80';
      if (z.w >= z.h) { g.fillRect(x, y, Math.round(w), 1); g.fillRect(x, y + Math.round(h) - 1, Math.round(w), 1); }
      else { g.fillRect(x, y, 1, Math.round(h)); g.fillRect(x + Math.round(w) - 1, y, 1, Math.round(h)); }
      if (z.t % 16 < 11 || settings.reduceFlash) text(g, '!', Math.min(370, Math.max(12, z.x + (z.w > 240 ? 14 : z.w / 2))), Math.min(200, Math.max(20, z.y + (z.h > 150 ? 30 : z.h / 2 - 3))), '#ffffff', 0.5);
    });
  }
  draw(g) {
    this.parts.each(p => {
      const x = Math.round(p.x), y = Math.round(p.y);
      g.fillStyle = p.color;
      if (p.bubble) { const r = p.bubble; g.fillRect(x - r + 1, y - r, r * 2 - 1, 1); g.fillRect(x - r + 1, y + r, r * 2 - 1, 1); g.fillRect(x - r, y - r + 1, 1, r * 2 - 1); g.fillRect(x + r, y - r + 1, 1, r * 2 - 1); return; }
      const s = p.size > 1 && p.life < p.max * 0.4 ? 1 : p.size; g.fillRect(x, y, s, s);
    });
    this.booms.each(b => { if (b.t >= 0) draw(g, this.it.boom[Math.min(6, b.t >> 2)], b.x, b.y); });
    this.arcs.each(a => {
      for (const [c, w] of [['#7a58ff', 1], ['#e8fbff', 0]]) {
        g.fillStyle = c;
        for (let i = 0; i < a.n - 1; i++) {
          const x0 = a.p[i * 2], y0 = a.p[i * 2 + 1], x1 = a.p[i * 2 + 2], y1 = a.p[i * 2 + 3], n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
          for (let j = 0; j <= n; j++) g.fillRect(Math.round(x0 + (x1 - x0) * j / n) - w, Math.round(y0 + (y1 - y0) * j / n) - w, 1 + w * 2, 1 + w * 2);
        }
      }
    });
    this.pops.each(p => text(g, p.s, p.x, p.y, p.color, 0.5));
  }
}
