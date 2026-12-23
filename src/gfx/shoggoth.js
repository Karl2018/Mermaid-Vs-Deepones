// Shoggoths: tar-black, tentacled metaball masses rasterised into an indexed buffer a dozen times a second.
// Eyes and mouths continually swell out of the surface, look around, and sink back in.
import { PixBuf, makePal, newCanvas, bayer, bake } from './pixel.js';

const base = {
  out: '#07040f',
  eye: ['#b8c0a0', '#f4f4dc', '#ffffff'], iris: ['#8a1a2a', '#ff4a3a'], pup: '#080410',
  gum: ['#4a0a28', '#8a1c40'], tooth: '#f8f0d0', glow: '#ffe66a',
};
export const SHOG_PAL = {
  young: makePal({ ...base, halo: '#07040f', m: ['#050409', '#0c0b16', '#181826', '#30384e', '#86a0c4'], sl: ['#2c7a3a', '#8af05a'] }),
  split: makePal({ ...base, halo: '#3f7a58', m: ['#040605', '#090d0c', '#121917', '#28382f', '#86b094'], sl: ['#8a6a18', '#ffd84a'], iris: ['#7a4a08', '#ffb020'] }),
  elder: makePal({ ...base, halo: '#6a48a0', m: ['#050308', '#0b0810', '#15101e', '#30244a', '#9c84cc'], sl: ['#18708a', '#5cf0f0'], iris: ['#0a5a7a', '#3af0ff'], glow: '#5cfff0' }),
};
const TAU = Math.PI * 2;

export class Shoggoth {
  /** size: canvas edge. r: body radius. eyes/mouths: how many may exist at once. */
  constructor({ size = 104, r = 34, pal = 'young', eyes = 6, mouths = 2, blobs = 11, seed = 1, fixedEyes = null, arms = 16 }) {
    Object.assign(this, { size, r, nEyes: eyes, nMouths: mouths, seed });
    this.P = SHOG_PAL[pal];
    this.buf = new PixBuf(size, size);
    this.c = newCanvas(size, size);
    this.rnd = mulberry(seed * 7919);
    this.blobs = Array.from({ length: blobs }, (_, i) => ({
      a: i / blobs * TAU + this.rnd() * 0.4, d: 0.56 + this.rnd() * 0.24, s: 0.3 + this.rnd() * 0.2,
      w1: 0.6 + this.rnd() * 1.1, w2: 0.9 + this.rnd() * 1.6, p: this.rnd() * TAU, dir: this.rnd() < 0.5 ? -1 : 1,
    }));
    this.bub = Array.from({ length: 10 }, () => ({ a: this.rnd() * TAU, d: this.rnd() * 0.75, p: this.rnd(), v: 0.5 + this.rnd() * 0.7 }));
    // tentacles ring the body; the last few grow from its face
    this.arms = Array.from({ length: arms }, (_, i) => {
      const front = i >= arms - (arms >> 2), a = front ? 0.5 + this.rnd() * 2.2 : i / (arms - (arms >> 2)) * TAU + this.rnd() * 0.35;
      return { a, front, len: (front ? 0.95 : 1.15 + this.rnd() * 0.35) * (Math.cos(a) < -0.3 ? 0.8 : 1), w: 1.1 + this.rnd() * 0.9, p: this.rnd() * TAU, th: r * (0.13 + this.rnd() * 0.05), c: this.rnd() < 0.5 ? -1 : 1 };
    });
    this.drag = 0;
    this.feats = [];
    if (fixedEyes) for (const [x, y, R] of fixedEyes) this.feats.push({ k: 'eye', x, y, R, life: 1, age: 0, open: 0, want: 0, fixed: true, hurt: 0 });
    this.t = 0; this.sx = 1; this.sy = 1; this.lookX = -1; this.lookY = 0; this.maw = 0; this.agit = 1; this.mawAt = fixedEyes ? [-0.24, 0.66, 0.62] : [-0.42, 0.1, 1]; this.stamp = -99;
  }
  spawnFeature() {
    const eyes = this.feats.filter(f => f.k === 'eye' && !f.fixed).length, mouths = this.feats.filter(f => f.k === 'mouth').length;
    const k = mouths < this.nMouths && this.rnd() < 0.6 ? 'mouth' : eyes < this.nEyes ? 'eye' : null;
    if (!k) return;
    for (let i = 0; i < 8; i++) {
      const a = this.rnd() * TAU, d = Math.sqrt(this.rnd()) * 0.72, x = Math.cos(a) * d - 0.08, y = Math.sin(a) * d;
      const R = k === 'eye' ? 0.09 + this.rnd() * 0.11 : 0.2 + this.rnd() * 0.12;
      if (this.feats.some(f => Math.hypot(f.x - x, f.y - y) < (f.R + R) * 1.15)) continue;
      this.feats.push({ k, x, y, R, age: 0, life: 110 + this.rnd() * 200, open: 0, blink: 40 + this.rnd() * 80, rot: this.rnd() * 0.8 - 0.4 });
      return;
    }
  }
  /** Advance the animation; call once per tick. The bitmap refreshes every 4th tick. */
  tick() {
    this.t++;
    if (this.t % 11 === 0) this.spawnFeature();
    for (let i = this.feats.length - 1; i >= 0; i--) {
      const f = this.feats[i]; f.age++;
      if (f.fixed) { f.open += (f.want - f.open) * 0.14; if (f.hurt > 0) f.hurt--; continue; }
      const left = f.life - f.age;
      f.open = Math.min(1, f.age / 26, left / 26);
      if (f.k === 'eye' && f.age % f.blink < 7) f.open *= 0.15;
      if (left <= 0) this.feats.splice(i, 1);
    }
  }
  render(flash) {
    if (this.t - this.stamp >= 4 || this.t < this.stamp) { this.stamp = this.t; this.raster(); this.lastFlash = null; }
    if (this.lastFlash !== !!flash) { this.buf.paint(this.c, flash ? this.P.flash : this.P.u32); this.lastFlash = !!flash; }
    return this.c;
  }
  /** One writhing tentacle: outline pass, then a shaded pass, then suckers. */
  arm(q, cx, cy, t) {
    const { r, P, buf } = this, N = 9, pts = [];
    let a = q.a, x = cx + Math.cos(a) * r * (q.front ? 0.35 : 0.6) * this.sx, y = cy + Math.sin(a) * r * (q.front ? 0.35 : 0.6) * this.sy;
    for (let i = 0; i <= N; i++) {
      const k = i / N; pts.push([x + this.drag * k * k * 3.2, y, q.th * (1 - k * 0.8) + 0.5]);
      a += Math.sin(t * q.w * 1.6 + q.p - i * 0.75) * 0.42 * k + q.c * 0.24 * k; x += Math.cos(a) * r * q.len / N * 1.15; y += Math.sin(a) * r * q.len / N * 1.15;
    }
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N; i++) {
      const [x0, y0, r0] = pts[i], [x1, y1, r1] = pts[i + 1], dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, g = pass ? 0 : 1.2, m = Math.max(r0, r1) + g;
      for (let Y = Math.floor(Math.min(y0, y1) - m); Y <= Math.max(y0, y1) + m; Y++) for (let X = Math.floor(Math.min(x0, x1) - m); X <= Math.max(x0, x1) + m; X++) {
        const px = X + 0.5 - x0, py = Y + 0.5 - y0, u = Math.max(0, Math.min(1, (px * dx + py * dy) / L)), R = r0 + (r1 - r0) * u + g, ex = (px - dx * u) / R, ey = (py - dy * u) / R;
        if (ex * ex + ey * ey >= 1) continue;
        if (pass) buf.shade(X, Y, P.m, 0.4 - ex * 0.26 - ey * 0.46, 0.7); else buf.set(X, Y, q.front ? P.out : P.halo);
      }
    }
    for (let i = 2; i < N; i++) { const [X, Y, R] = pts[i], [X1, Y1] = pts[i - 1], l = Math.hypot(X - X1, Y - Y1) || 1, s = q.c * R * 0.45; buf.set(X - (Y - Y1) / l * s, Y + (X - X1) / l * s, P.m[4]); }
  }
  raster() {
    const { size: S, r, P, buf } = this, t = this.t / 60 * this.agit, cx = S / 2, cy = S / 2;
    const n = this.blobs.length + 1, bx = new Float32Array(n), by = new Float32Array(n), br = new Float32Array(n);
    bx[0] = cx; by[0] = cy; br[0] = (r * 0.66) ** 2;
    this.blobs.forEach((b, i) => {
      const a = b.a + t * 0.35 * b.dir, d = r * (b.d + 0.1 * Math.sin(t * b.w1 * 2 + b.p));
      bx[i + 1] = cx + Math.cos(a) * d * this.sx; by[i + 1] = cy + Math.sin(a) * d * this.sy;
      br[i + 1] = (r * (b.s + 0.08 * Math.sin(t * b.w2 * 2.4 + b.p))) ** 2;
    });
    const d = buf.d; d.fill(0);
    for (const q of this.arms) if (!q.front) this.arm(q, cx, cy, t);
    const reach = r * 1.75 * Math.max(1, this.sx, this.sy), lo = Math.max(0, Math.floor(cx - reach)), hi = Math.min(S, Math.ceil(cx + reach));
    const m = P.m, isx = 1 / Math.max(0.6, this.sx), isy = 1 / Math.max(0.6, this.sy);
    for (let y = lo; y < hi; y++) for (let x = lo; x < hi; x++) {
      let f = 0, gx = 0, gy = 0;
      for (let i = 0; i < n; i++) {
        const dx = (x + 0.5 - bx[i]) * (i ? 1 : isx), dy = (y + 0.5 - by[i]) * (i ? 1 : isy), q = br[i] / (dx * dx + dy * dy + 2);
        const q2 = q * q; f += q2; gx += dx * q2 * q; gy += dy * q2 * q; // squared falloff keeps lobes distinct
      }
      if (f < 0.94) continue;
      const g = Math.hypot(gx, gy) + 1e-6, e = Math.min(1, 1.9 / f);
      // rim light upper-left, mottled ooze texture
      let l = 0.46 - (gx * 0.5 + gy * 0.78) / g * 0.44 * e;
      l += Math.sin(x * 0.42 + t * 1.4 + Math.sin(y * 0.3) * 2) * Math.sin(y * 0.37 - t) * 0.09;
      let k = Math.floor(l * 5 + bayer(x, y) * 0.8);
      k = k < 0 ? 0 : k > 4 ? 4 : k;
      d[y * S + x] = f < 1.12 ? P.halo : m[k];
    }
    // surface bubbles that rise, swell and pop
    for (const b of this.bub) {
      const ph = (t * b.v * 0.5 + b.p) % 1, a = b.a + Math.floor(t * b.v * 0.5 + b.p) * 2.4, R = 1 + ph * 4.2;
      const x = cx + Math.cos(a) * b.d * r * this.sx, y = cy + Math.sin(a) * b.d * r * this.sy - ph * 4;
      if (!buf.get(x, y)) continue;
      if (ph > 0.9) { for (let i = 0; i < 6; i++) buf.set(x + Math.cos(i) * R * 1.3, y + Math.sin(i) * R * 1.3, m[4]); continue; }
      for (let i = 0; i < 20; i++) { const q = i / 20 * TAU; buf.set(x + Math.cos(q) * R, y + Math.sin(q) * R, q > 3 && q < 5.2 ? m[4] : m[1]); }
    }
    for (const q of this.arms) if (q.front) this.arm(q, cx, cy, t);
    for (const f of this.feats) this.feature(f, cx, cy, t);
    if (this.maw > 0.14) { const [mx, my, k] = this.mawAt; this.mouth(cx + r * mx * this.sx, cy + r * my * this.sy, r * 0.46 * k, r * 0.42 * k * this.maw, 0, 1); }
  }
  feature(f, cx, cy, t) {
    const { r, P, buf } = this, x = cx + f.x * r * this.sx + Math.sin(t * 2 + f.x * 9), y = cy + f.y * r * this.sy + Math.cos(t * 1.7 + f.y * 9);
    f.px = x - cx; f.py = y - cy;
    if (this.maw > 0.14 && !f.fixed && Math.hypot(f.x - this.mawAt[0], f.y - this.mawAt[1]) < 0.55 * this.mawAt[2] + f.R) return; // the great maw swallows nearby features
    if (f.k === 'mouth') { this.mouth(x, y, f.R * r * 1.25, f.R * r * 0.8 * f.open * (0.75 + 0.25 * Math.sin(this.t * 0.2 + f.x * 20)), f.rot, 0); return; }
    const R = Math.max(2, f.R * r * (f.fixed ? 1 : 0.6 + 0.4 * f.open)), o = f.open;
    buf.ellipse(x, y, R + 1.6, R + 1.6, P.m, { bias: -0.12 });
    if (o < 0.12) { buf.ellipse(x, y, R + 0.6, Math.max(1.2, R * 0.5), P.m[1]); buf.line(x - R, y, x + R - 1, y, P.out); return; }
    buf.ellipse(x, y, R + 1, Math.max(1.3, R * o + 1), P.out);
    buf.ellipse(x, y, R, Math.max(0.8, R * o), f.hurt ? P.iris : P.eye, { dith: 0.2, bias: 0.12 });
    const L = Math.hypot(this.lookX, this.lookY) || 1, ox = this.lookX / L * R * 0.38, oy = this.lookY / L * R * 0.38 * o, ir = R * 0.58;
    if (R > 3) buf.ellipse(x + ox, y + oy, ir, Math.min(ir, R * o), P.iris, { bias: 0.1 });
    buf.ellipse(x + ox, y + oy, Math.max(0.8, f.fixed ? ir * 0.34 : ir * 0.55), Math.min(Math.max(1, ir * (f.fixed ? 0.95 : 0.55)), R * o), P.pup);
    buf.set(x - R * 0.35, y - R * 0.4 * o, P.eye[2]);
  }
  mouth(x, y, rx, ry, rot, big) {
    const { P, buf } = this;
    if (ry < 1) { for (let i = -rx; i <= rx; i++) if (buf.get(x + i, y) && buf.get(x + i * 1.3, y)) buf.set(x + i, y + Math.sin(rot) * i, P.out); return; }
    buf.ellipse(x, y, rx + 1.4, ry + 1.4, P.m[1], { rot }); buf.ellipse(x, y, rx + 0.4, ry + 0.5, P.out, { rot });
    buf.ellipse(x, y, rx - 0.6, Math.max(0.6, ry - 0.6), P.gum, { rot, dith: 0.4 });
    if (big) buf.ellipse(x, y + ry * 0.1, rx * 0.55, ry * 0.6, P.out);
    const n = Math.max(3, Math.round(rx / (big ? 1.7 : 1.3)));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n * 2 - 1, e = Math.sqrt(1 - u * u) * ry, len = Math.min(e * 0.8, big ? 5 : 2.5);
      const X = x + u * rx * 0.9, sl = u * rx * Math.sin(rot);
      for (let j = 0; j < len; j++) { buf.set(X, y - e + j + sl, P.tooth); if (j < len * 0.7) buf.set(X + (big ? 1 : 0), y - e + j + sl, P.tooth); if (i & 1 || big) buf.set(X, y + e - 1 - j + sl, P.tooth); }
    }
  }
}
export function mulberry(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/** Pre-baked tentacle segments, thick to thin, for segmented tentacles. */
export function buildTentacle(palName) {
  const P = SHOG_PAL[palName];
  return Array.from({ length: 12 }, (_, i) => {
    const r = 9 - i * 0.62, b = new PixBuf(24, 24);
    b.part(P.halo, t => t.ellipse(12, 12, r, r, P.m, { tex: (x, y) => (x + y) % 5 === 0 ? -0.12 : 0 }));
    if (r > 3) { b.ellipse(12 - r * 0.45, 12 + r * 0.3, r * 0.34, r * 0.34, P.m[4]); b.set(12 - r * 0.45, 12 + r * 0.3, P.gum[1]); }
    return bake(b, P);
  });
}
