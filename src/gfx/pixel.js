// Palette-indexed pixel rasteriser.
// Every sprite in the game is built as a grid of palette indices (0 = transparent) and
// is then baked to an offscreen canvas. Shapes are quantised to 3-5 shade ramps with
// ordered dithering, so the result is true limited-palette pixel art, never vector art.

const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);
export const bayer = (x, y) => B4[((y & 3) << 2) | (x & 3)];

const LX = -0.45, LY = -0.72, LZ = 0.53; // key light: upper left

/** Build a palette. Values are a hex colour (-> index) or an array dark->light (-> ramp). */
export function makePal(def) {
  const p = { colors: [null] };
  for (const k in def) {
    const v = def[k];
    if (Array.isArray(v)) p[k] = v.map(c => p.colors.push(c) - 1);
    else p[k] = p.colors.push(v) - 1;
  }
  p.u32 = toU32(p.colors);
  p.flash = toU32(p.colors.map(c => c && mix(c, '#ffffff', 0.72)));
  return p;
}
/** Same layout as `def`, with some keys replaced (classic palette swap). */
export const swapPal = (def, over) => makePal({ ...def, ...over });

const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const toU32 = cs => Uint32Array.from(cs, c => {
  if (!c) return 0;
  const [r, g, b] = hex(c);
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
});

export function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export class PixBuf {
  constructor(w, h, wrap = false) {
    this.w = w; this.h = h; this.wrap = wrap;
    this.d = new Uint8Array(w * h);
  }
  clear() { this.d.fill(0); return this; }
  set(x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (this.wrap) x = ((x % this.w) + this.w) % this.w;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[y * this.w + x] = c;
  }
  get(x, y) {
    if (this.wrap) x = ((x % this.w) + this.w) % this.w;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.d[y * this.w + x];
  }
  /** Put a ramp colour chosen by light level l (0..1), with ordered dithering. */
  shade(x, y, ramp, l, dith = 0.5) {
    const n = ramp.length;
    let i = Math.floor(l * n + bayer(x, y) * dith);
    this.set(x, y, ramp[i < 0 ? 0 : i >= n ? n - 1 : i]);
  }
  ellipse(cx, cy, rx, ry, ramp, o = {}) {
    const { dith = 0.5, bias = 0, tex, rot = 0 } = o;
    const R = Math.max(rx, ry) + 1, cs = Math.cos(rot), sn = Math.sin(rot);
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const u = (dx * cs + dy * sn) / rx, v = (-dx * sn + dy * cs) / ry;
      const q = u * u + v * v;
      if (q > 1) continue;
      if (typeof ramp === 'number') { this.set(x, y, ramp); continue; }
      const nz = Math.sqrt(1 - q), nx = u * cs - v * sn, ny = u * sn + v * cs;
      let l = 0.5 + 0.55 * (nx * LX + ny * LY + nz * LZ) - 0.08 + bias;
      if (tex) l += tex(x, y, u, v);
      this.shade(x, y, ramp, l, dith);
    }
    return this;
  }
  /** Tapered tube through points [x,y,r]. Used for limbs, tails, hair and tentacles. */
  limb(pts, ramp, o = {}) {
    const { dith = 0.5, bias = 0, tex } = o;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y, r] of pts) {
      x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r);
    }
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      let best = 1, bx = 0, by = 0, along = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1];
        const L = dx * dx + dy * dy || 1;
        let t = ((px - a[0]) * dx + (py - a[1]) * dy) / L;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const r = a[2] + (b[2] - a[2]) * t;
        const ex = (px - a[0] - dx * t) / r, ey = (py - a[1] - dy * t) / r, q = ex * ex + ey * ey;
        if (q < best) { best = q; bx = ex; by = ey; along = i + t; }
      }
      if (best >= 1) continue;
      if (typeof ramp === 'number') { this.set(x, y, ramp); continue; }
      let l = 0.5 + 0.55 * (bx * LX + by * LY + Math.sqrt(1 - best) * LZ) - 0.08 + bias;
      if (tex) l += tex(x, y, along, best);
      this.shade(x, y, ramp, l, dith);
    }
    return this;
  }
  /** Filled polygon. `f(x,y)` gives light level when `c` is a ramp. */
  poly(pts, c, f = () => 0.5, dith = 0.5) {
    let y0 = 1e9, y1 = -1e9;
    for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= y1; y++) {
      const xs = [], sy = y + 0.5;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= sy) !== (b[1] <= sy)) xs.push(a[0] + (sy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++)
          typeof c === 'number' ? this.set(x, y, c) : this.shade(x, y, c, f(x, y), dith);
    }
    return this;
  }
  rect(x, y, w, h, c, f, dith = 0.5) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
      typeof c === 'number' ? this.set(x + i, y + j, c) : this.shade(x + i, y + j, c, f ? f(x + i, y + j) : 0.5, dith);
    return this;
  }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) this.set(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c);
    return this;
  }
  /** Stamp ASCII pixel rows. `map` turns a character into a palette index; '.'/' ' skip. */
  stamp(rows, x, y, map, flip = false) {
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) {
        const ch = r[flip ? r.length - 1 - i : i];
        if (ch !== '.' && ch !== ' ' && map[ch] !== undefined) this.set(x + i, y + j, map[ch]);
      }
    });
    return this;
  }
  /** Dark outline on transparent pixels that touch filled ones. */
  outline(c) {
    const src = this.d.slice(), { w, h } = this;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (src[i]) continue;
      if ((x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y > 0 && src[i - w]) || (y < h - 1 && src[i + w])) this.d[i] = c;
    }
    return this;
  }
  /** Draw a body part on its own layer so it gets its own outline, then merge it. */
  part(c, fn) {
    const t = new PixBuf(this.w, this.h, this.wrap);
    fn(t);
    if (c) t.outline(c);
    for (let i = 0; i < t.d.length; i++) if (t.d[i]) this.d[i] = t.d[i];
    return this;
  }
  blit(src, ox, oy, flip = false) {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const v = src.d[y * src.w + (flip ? src.w - 1 - x : x)];
      if (v) this.set(ox + x, oy + y, v);
    }
    return this;
  }
  /** Write into a canvas using a palette's packed colours. */
  paint(canvas, u32) {
    const g = canvas.getContext('2d');
    if (!canvas._img || canvas._img.width !== this.w || canvas._img.height !== this.h) {
      canvas._img = g.createImageData(this.w, this.h);
      canvas._u32 = new Uint32Array(canvas._img.data.buffer);
    }
    const out = canvas._u32, d = this.d;
    for (let i = 0; i < d.length; i++) out[i] = u32[d[i]];
    g.putImageData(canvas._img, 0, 0);
    return canvas;
  }
  toCanvas(pal, u32 = pal.u32) {
    const c = this.paint(newCanvas(this.w, this.h), u32);
    c._img = c._u32 = null;
    return c;
  }
}

/** Bake a buffer to a sprite: normal canvas, hit-flash canvas and anchor point. */
export function bake(buf, pal, ox = buf.w >> 1, oy = buf.h >> 1) {
  return { c: buf.toCanvas(pal), f: buf.toCanvas(pal, pal.flash), w: buf.w, h: buf.h, ox, oy };
}
/** Bake straight from ASCII rows. */
export function fromAscii(rows, pal, map, outline) {
  const pad = outline ? 1 : 0;
  const b = new PixBuf(Math.max(...rows.map(r => r.length)) + pad * 2, rows.length + pad * 2);
  b.stamp(rows, pad, pad, map);
  if (outline) b.outline(outline);
  return bake(b, pal);
}
export function draw(g, s, x, y, flash = false) {
  g.drawImage(flash ? s.f : s.c, Math.round(x - s.ox), Math.round(y - s.oy));
}
export function drawFlip(g, s, x, y, flash = false) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(-1, 1);
  g.drawImage(flash ? s.f : s.c, -s.ox, -s.oy);
  g.restore();
}
