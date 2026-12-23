export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = a => a[(Math.random() * a.length) | 0];
export const ease = t => t * t * (3 - 2 * t);
export const easeOut = t => 1 - (1 - t) * (1 - t);
export const hit = (ax, ay, aw, ah, bx, by, bw, bh) => Math.abs(ax - bx) < aw + bw && Math.abs(ay - by) < ah + bh; // half extents

/** Fixed-size object pool. `list[0..n)` are live; freed objects are swapped to the tail. */
export class Pool {
  constructor(size, make) { this.list = Array.from({ length: size }, make); this.n = 0; }
  /** Returns a recycled object, or null when the pool is exhausted. */
  get() { return this.n < this.list.length ? this.list[this.n++] : null; }
  free(i) { const l = this.list, o = l[i]; l[i] = l[--this.n]; l[this.n] = o; }
  clear() { this.n = 0; }
  /** Update every live object; `fn` returns true when the object should be recycled. */
  update(fn) { for (let i = this.n - 1; i >= 0; i--) if (fn(this.list[i], i)) this.free(i); }
  each(fn) { for (let i = 0; i < this.n; i++) fn(this.list[i], i); }
}
