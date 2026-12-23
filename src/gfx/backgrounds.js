// Parallax scenery. Each level is a stack of wide, seamlessly tiling pixel strips drawn
// back to front at different scroll speeds, plus light shafts and an ambient glow pass.
import { PixBuf, makePal, mix, bayer } from './pixel.js';
import { mulberry } from './shoggoth.js';

const W = 768, H = 216, TAU = Math.PI * 2;
const haze = (def, col, t) => {
  const o = {}, t0 = t;
  for (const k in def) t = k === 'gl' ? t0 * 0.3 : t0, o[k] = Array.isArray(def[k]) ? def[k].map(c => mix(c, col, t)) : mix(def[k], col, t);
  return makePal(o);
};
/** Smooth noise that repeats every W pixels. */
const wave = (x, seed, f = [1, 2, 3, 5, 8]) => {
  let v = 0;
  f.forEach((n, i) => { v += Math.sin(x / W * TAU * n + seed * (i + 1.7)) / (i + 1.3); });
  return v / 2;
};
function gradient(stops, bands = 9) { // dithered vertical water gradient, 384 wide
  const cols = [];
  for (let i = 0; i < bands; i++) {
    const p = i / (bands - 1) * (stops.length - 1), a = Math.min(stops.length - 2, Math.floor(p));
    cols.push(mix(stops[a], stops[a + 1], p - a));
  }
  const P = makePal({ r: cols }), b = new PixBuf(384, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < 384; x++) {
    let i = Math.floor(y / H * (bands - 0.2) + bayer(x, y) * 1.1 + Math.sin(x / 384 * TAU * 2) * 0.12);
    b.set(x, y, P.r[Math.max(0, Math.min(bands - 1, i))]);
  }
  return b.toCanvas(P);
}
const strip = () => new PixBuf(W, H, true);
/** Rolling hill or rock silhouette with a lit, dithered crest. */
function ridge(b, ramp, base, amp, seed, tex, freq) {
  for (let x = 0; x < W; x++) {
    const top = Math.round(base + wave(x, seed, freq) * amp), slope = wave(x + 2, seed, freq) - wave(x - 2, seed, freq);
    for (let y = top; y < H; y++) {
      const d = y - top;
      b.shade(x, y, ramp, Math.max(0.02, 0.9 - d / 34 + slope * 1.4 + (tex ? tex(x, y, d) : 0)), 1.1);
    }
  }
}
const ground = (seed, base, amp, freq) => x => base + wave(x, seed, freq) * amp;

/* ---------------------------------------------------------------- reef props */
const REEF = {
  out: '#101a3a', sand: ['#8a6a58', '#c09a6c', '#e8cc8c', '#fff0b8'],
  pink: ['#7a1c54', '#c03a7a', '#f0709a', '#ffb8c0'], oran: ['#8a3018', '#d8602a', '#ff9a4a', '#ffd890'],
  viol: ['#3a2078', '#6a40b8', '#a070e8', '#d8b0ff'], teal: ['#0a5a5a', '#189a88', '#58d8a8', '#c0ffd0'],
  kelp: ['#0e4a3a', '#1f7a48', '#50b050', '#a8e060'], rock: ['#2a3a5c', '#465c80', '#6e88a4', '#a0bcc8'],
  wood: ['#33222c', '#5a3c38', '#8a6048', '#b88c60'], dark: '#0c1230',
};
function branch(b, P, ramp, x, y, a, len, r, depth, rnd) {
  const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
  b.limb([[x, y, r], [x1, y1, r * 0.8]], ramp);
  if (depth <= 0) { b.ellipse(x1, y1, r * 1.15, r * 1.15, ramp, { bias: 0.2 }); return; }
  for (const s of [-1, 1]) branch(b, P, ramp, x1, y1, a + s * (0.3 + rnd() * 0.35), len * (0.68 + rnd() * 0.16), r * 0.78, depth - 1, rnd);
}
const place = (dst, src, x, base) => dst.blit(src, Math.round(x - src.w / 2), Math.round(base - src.h));
function coral(P, kind, ramp, s, rnd) {
  const b = new PixBuf(Math.ceil(52 * s), Math.ceil(50 * s)), cx = b.w / 2, by = b.h;
  if (kind === 0) branch(b, P, ramp, cx, by + 1, -Math.PI / 2, 13 * s, 3.4 * s, 3, rnd);
  else if (kind === 1) { // brain coral
    b.ellipse(cx, by, 19 * s, 17 * s, ramp, { tex: (x, y) => (Math.sin(x * 0.9 + Math.sin(y * 0.8) * 2) > 0.45 ? -0.28 : 0) });
  } else if (kind === 2) { // tube sponges
    for (let i = 0; i < 6; i++) {
      const x = cx + (i - 2.5) * 5.6 * s, h = (16 + rnd() * 26) * s;
      b.part(P.out, t => { t.limb([[x, by + 3, 3 * s], [x + (i - 2.5) * 1.4 * s, by - h, 3.4 * s]], ramp); }); b.ellipse(x + (i - 2.5) * 1.4 * s, by - h - 1, 2.2 * s, 1.3 * s, P.dark);
    }
  } else if (kind === 3) { // sea fan
    for (let i = 0; i < 260 * s; i++) {
      const a = -Math.PI / 2 + (rnd() - 0.5) * 2.3, r = Math.sqrt(rnd()) * 38 * s;
      if (((a * 9 | 0) + (r / 3 | 0)) & 1) { const x = cx + Math.cos(a) * r * 0.62, y = by + Math.sin(a) * r; b.shade(x, y, ramp, 0.35 + r / (60 * s), 0.6); b.shade(x + 1, y, ramp, 0.3 + r / (60 * s), 0.6); }
    }
    for (let i = -4; i <= 4; i++) { const a = -Math.PI / 2 + i * 0.26; b.line(cx, by, cx + Math.cos(a) * 24 * s, by + Math.sin(a) * 36 * s, ramp[1]); }
  } else { // table coral
    b.part(P.out, t => { t.limb([[cx, by, 4 * s], [cx, by - 16 * s, 3 * s]], ramp, { bias: -0.2 }); t.ellipse(cx, by - 19 * s, 21 * s, 4.6 * s, ramp); t.ellipse(cx - 5 * s, by - 29 * s, 13 * s, 3.6 * s, ramp, { bias: 0.08 }); });
  }
  return b.outline(P.out);
}
function kelp(P, ramp, h, rnd, lean = 1) {
  const b = new PixBuf(30, h + 4), ph = rnd() * 6;
  let px = 15, py = h + 4;
  for (let i = 0; i < h; i += 2) {
    const x = 15 + Math.sin(i * 0.07 + ph) * 5 * lean, y = h + 2 - i;
    b.line(px, py, x, y, ramp[1]); b.line(px + 1, py, x + 1, y, ramp[2]);
    if (i % 8 === 4) { const s = (i >> 3) & 1 ? 1 : -1; b.poly([[x, y], [x + s * 5, y - 5], [x + s * 9, y - 4], [x + s * 5, y - 1]], ramp, () => 0.5 + s * 0.2); }
    px = x; py = y;
  }
  return b;
}
function shipwreck(P, s = 1) {
  const b = new PixBuf(Math.ceil(210 * s), Math.ceil(130 * s)), q = (x, y) => [x * s, y * s];
  const plank = (x, y) => 0.72 - y / (160 * s) + (Math.floor(y - x * 0.12) % 6 === 0 ? -0.34 : 0) + ((x * 13 + (y / 6 | 0) * 37) % 41 === 0 ? -0.3 : 0);
  b.part(P.out, t => { t.limb([[...q(70, 80), 3 * s], [...q(52, 6), 2 * s]], P.wood); t.limb([[...q(36, 34), 1.6 * s], [...q(84, 22), 1.6 * s]], P.wood); });
  b.part(P.out, t => { t.limb([[...q(128, 84), 3 * s], [...q(142, 34), 2.2 * s]], P.wood); t.limb([[...q(142, 34), 2 * s], [...q(166, 48), 1.3 * s]], P.wood); });
  for (let i = 0; i < 7; i++) { b.line(...q(52 + i * 0.4, 8), ...q(22 + i * 17, 78), P.wood[1]); }
  b.part(P.out, t => t.poly([q(37, 34), q(82, 23), q(76, 58), q(64, 50), q(58, 62), q(46, 52), q(41, 56)], P.rock, (x, y) => 0.8 - (x % 9 < 2 ? 0.3 : 0) - y / (200 * s))); // torn sail
  b.part(P.out, t => t.poly([q(2, 62), q(26, 70), q(90, 78), q(106, 74), q(98, 92), q(110, 104), q(102, 130), q(22, 130), q(10, 96)], P.wood, plank));
  b.part(P.out, t => t.poly([q(122, 76), q(172, 68), q(178, 48), q(206, 44), q(204, 84), q(190, 130), q(116, 130), q(126, 110), q(116, 96)], P.wood, (x, y) => plank(x, y) - 0.06));
  for (let i = 0; i < 4; i++) b.part(P.out, t => t.limb([[...q(98 + i * 7, 128), 1.8 * s], [...q(102 + i * 7, 104 + i * 2), 1.5 * s], [...q(98 + i * 8, 86 + i * 2), 1 * s]], P.wood, { bias: 0.1 }));
  for (const [x, y] of [[30, 90], [50, 93], [70, 95], [150, 92], [170, 90]]) { b.part(P.wood[0], t => t.poly([q(x, y), q(x + 9, y + 1), q(x + 9, y + 9), q(x, y + 8)], P.dark)); }
  for (const [x, y] of [[184, 54], [193, 53]]) b.part(P.wood[3], t => t.poly([q(x, y), q(x + 6, y), q(x + 6, y + 8), q(x, y + 8)], P.dark));
  return b;
}
function reef() {
  const wc = '#2a7ab8', L = [], rnd = mulberry(11);
  L.push({ c: gradient(['#8ff0e0', '#48c0d8', '#2688c4', '#1a5a9e', '#143c78']), v: 0 });
  let P = haze(REEF, '#3f9cc8', 0.72), b = strip();
  ridge(b, P.rock, 158, 26, 3, null, [1, 2, 4, 7]);
  const g1 = ground(3, 158, 26, [1, 2, 4, 7]);
  for (let i = 0; i < 9; i++) { const x = i * 85 + rnd() * 30; place(b, coral(P, [2, 4, 3][i % 3], P.rock, 1 + rnd() * 0.6, rnd), x, g1(x) + 6); }
  L.push({ c: b.toCanvas(P), v: 0.1 });
  P = haze(REEF, wc, 0.5); b = strip();
  place(b, shipwreck(P, 0.8), 190, 186);
  ridge(b, P.rock, 178, 18, 8, null, [2, 3, 5]);
  const g2 = ground(8, 178, 18, [2, 3, 5]), rs = p => [p.pink, p.oran, p.viol, p.teal];
  for (let i = 0; i < 13; i++) { const x = i * 59 + rnd() * 24; if (rnd() < 0.4) place(b, kelp(P, P.kelp, 50 + rnd() * 50 | 0, rnd), x, g2(x) + 4); else place(b, coral(P, i % 5, rs(P)[(rnd() * 4) | 0], 0.8 + rnd() * 0.5, rnd), x, g2(x) + 4); }
  L.push({ c: b.toCanvas(P), v: 0.25 });
  P = haze(REEF, '#1c5c9c', 0.24); b = strip();
  place(b, shipwreck(P, 0.95), 520, 214);
  ridge(b, P.rock, 198, 9, 5, (x, y) => ((x * 3 + y * 5) % 13 === 0 ? 0.2 : 0), [2, 5, 9]);
  const g3 = ground(5, 198, 9, [2, 5, 9]);
  for (let i = 0; i < 12; i++) { const x = i * 64 + rnd() * 26; if (x > 420 && x < 620 && i & 1) continue; if (rnd() < 0.35) place(b, kelp(P, P.kelp, 46 + rnd() * 44 | 0, rnd), x, g3(x) + 4); else place(b, coral(P, (i * 2) % 5, rs(P)[(rnd() * 4) | 0], 0.75 + rnd() * 0.35, rnd), x, g3(x) + 5); }
  L.push({ c: b.toCanvas(P), v: 0.5 });
  P = makePal(REEF); b = strip();
  const g4 = ground(2, 203, 4, [2, 3, 7]);
  for (let i = 0; i < 20; i++) { const x = i * 38 + rnd() * 16; place(b, rnd() < 0.3 ? kelp(P, P.kelp, 16 + rnd() * 20 | 0, rnd) : coral(P, (rnd() * 5) | 0, rs(P)[(rnd() * 4) | 0], 0.36 + rnd() * 0.28, rnd), x, g4(x) + 4); }
  ridge(b, P.sand, 204, 4, 2, (x, y, d) => (Math.sin(x * 0.16 + d * 0.8) > 0.6 ? -0.24 : 0) + ((x * 31 + y * 17) % 97 === 0 ? 0.5 : 0), [2, 3, 7]);
  L.push({ c: b.toCanvas(P), v: 1 });
  P = makePal({ k: ['#0a1a3c', '#0e2850', '#143a66', '#1a4a78'] }); b = strip();
  for (let i = 0; i < 9; i++) place(b, kelp(P, P.k, 20 + rnd() * 22 | 0, rnd, 1.3), i * 86 + rnd() * 40, 218);
  L.push({ c: b.toCanvas(P), v: 1.5, front: true });
  return { layers: L, shaft: '#d8fff0', shaftA: 0.34, mote: ['#c8fff0', '#80d8e8'], water: wc };
}

/* ----------------------------------------------------------- Innsmouth props */
const TOWN = {
  out: '#060c10', wall: ['#1c2c30', '#2c4444', '#446058', '#6c8468'], roof: ['#1a1824', '#2c2c38', '#444850', '#686c68'],
  trim: ['#16201e', '#3a4a40', '#8a9270'], lit: ['#6a8a18', '#c8e838', '#f8ffb0'], pane: ['#0a1a20', '#16343a'],
  stone: ['#18242a', '#2a3c40', '#425a58', '#648078'], iron: ['#0c1216', '#22303a', '#465c64'], glow: ['#1f7a48', '#5cf078', '#e0ffd0'],
  weed: ['#12382a', '#1e5a38', '#3c8848', '#78b858'], dark: '#04080c',
};
function windowPane(b, P, x, y, w, h, lit) {
  b.rect(x - 1, y - 1, w + 2, h + 2, P.trim[1]);
  b.rect(x, y, w, h, lit ? P.lit : P.pane, lit ? (X, Y) => 0.9 - (Y - y) / h * 0.7 : (X, Y) => (X + Y) % 7 < 2 ? 0.9 : 0.1, 0.8);
  b.line(x + (w >> 1), y, x + (w >> 1), y + h - 1, P.trim[0]); b.line(x, y + (h >> 1), x + w - 1, y + (h >> 1), P.trim[0]);
}
function house(P, w, h, rnd, o = {}) { // crooked gambrel-roofed house
  const b = new PixBuf(w + 34, h + 56), x0 = 17, y0 = 50, lean = (rnd() - 0.5) * 10, bt = b.h;
  const lx = y => lean * (1 - (y - y0) / h);
  b.part(P.out, t => t.poly([[x0 + lean, y0], [x0 + w + lean, y0 + 2], [x0 + w, bt], [x0, bt]], P.wall, (x, y) => 0.8 - (x - x0) / w * 0.42 - (y - y0) / h * 0.2 + (y % 5 === 0 ? -0.24 : 0) + ((x * 17 + y * 7) % 43 === 0 ? -0.3 : 0)));
  const ry = o.steep ? 44 : 32, rf = (x, y) => 0.8 - (x - x0) / (w + 12) * 0.5 + ((y % 4 === 0 || (x + (y >> 2) * 3) % 7 === 0) ? -0.22 : 0);
  if (rnd() < 0.8) { const cx = x0 + w * 0.7 + lean; b.part(P.out, t => t.poly([[cx, y0], [cx + 2, y0 - ry - 8], [cx + 11, y0 - ry - 7], [cx + 10, y0]], P.stone, (x, y) => 0.6 - (x - cx) / 24 + (y % 4 === 0 ? -0.25 : 0))); }
  b.part(P.out, t => t.poly([[x0 - 6 + lean, y0 + 4], [x0 + 3 + lean, y0 - ry * 0.55], [x0 + w * 0.32 + lean * 1.4, y0 - ry], [x0 + w * 0.7 + lean * 1.4, y0 - ry + 2], [x0 + w - 2 + lean, y0 - ry * 0.5], [x0 + w + 7 + lean, y0 + 5]], P.roof, rf));
  if (rnd() < 0.7) { const dx = x0 + w * 0.42 + lean, dy = y0 - ry * 0.62; b.part(P.out, t => t.poly([[dx - 9, dy + 4], [dx, dy - 8], [dx + 9, dy + 4]], P.roof, () => 0.85)); b.part(P.out, t => t.rect(dx - 6 | 0, dy + 3 | 0, 12, 12, P.wall, () => 0.5)); windowPane(b, P, dx - 3 | 0, dy + 6 | 0, 6, 7, rnd() < 0.6); }
  const cols = Math.max(2, Math.floor(w / 20)), rows = Math.floor((h - 14) / 26);
  for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) {
    const wy = y0 + 11 + r * 26, wx = x0 + (c + 0.5) * w / cols - 4 + lx(wy);
    if (wy + 14 > bt || rnd() < 0.12) continue;
    const X = Math.round(wx), Y = Math.round(wy + (rnd() - 0.5) * 3);
    windowPane(b, P, X, Y, 8, 11, rnd() < 0.42);
    if (rnd() < 0.3) { b.line(X - 2, Y + 1, X + 9, Y + 8, P.wall[3]); b.line(X - 2, Y + 2, X + 9, Y + 9, P.wall[1]); }
  }
  for (let i = 0; i < w; i += 3) { const L = rnd() * 9; for (let j = 0; j < L; j++) b.shade(x0 + i + Math.sin(j) + lean, y0 + 5 + j, P.weed, 0.6 - j / 14); }
  return b;
}
function church(P) {
  const b = new PixBuf(84, 170);
  b.part(P.out, t => t.poly([[34, 60], [82, 78], [82, 170], [34, 170]], P.wall, (x, y) => 0.55 - (x - 34) / 120 + (y % 6 === 0 ? -0.2 : 0)));
  b.part(P.out, t => t.poly([[30, 62], [58, 44], [84, 80]], P.roof, () => 0.5));
  b.part(P.out, t => t.poly([[10, 56], [40, 56], [42, 170], [8, 170]], P.stone, (x, y) => 0.85 - (x - 8) / 60 + (y % 7 === 0 || (x + (Math.floor(y / 7) & 1) * 5) % 10 === 0 ? -0.24 : 0)));
  b.part(P.out, t => t.poly([[6, 58], [24, 2], [29, 3], [44, 58]], P.roof, (x, y) => 0.9 - (x - 8) / 40 + (y % 4 === 0 ? -0.2 : 0)));
  b.part(P.out, t => t.ellipse(25, 78, 8, 8, P.lit, { bias: -0.1 })); b.line(25, 78, 25, 72, P.out); b.line(25, 78, 29, 80, P.out);
  for (let i = 0; i < 3; i++) windowPane(b, P, 52 + i * 10, 100, 5, 22, i !== 1);
  b.part(P.out, t => t.poly([[18, 170], [18, 144], [25, 136], [32, 144], [32, 170]], P.dark));
  return b;
}
function lamp(P, h) {
  const b = new PixBuf(76, h + 40), x = 38, y = 36;
  for (let j = -36; j < 40; j++) for (let i = -36; i < 38; i++) { const d = Math.hypot(i, j) / 36; if (d < 1 && (1 - d) * 0.75 > bayer(x + i, y + j) + 0.5) b.set(x + i, y + j, d < 0.42 ? P.glow[1] : P.glow[0]); }
  b.part(P.out, t => { t.line(x, y + 6, x, b.h, P.iron[1]); t.line(x + 1, y + 6, x + 1, b.h, P.iron[2]); t.line(x - 4, y + 14, x + 5, y + 14, P.iron[2]); t.rect(x - 2, b.h - 8, 6, 8, P.iron, X => 0.4 + (X - x) / 8); });
  b.part(P.out, t => { t.poly([[x - 5, y - 6], [x + 6, y - 6], [x + 4, y + 6], [x - 3, y + 6]], P.glow, (X, Y) => 1 - Math.hypot(X - x, Y - y) / 11, 0.3); t.poly([[x - 6, y - 6], [x, y - 12], [x + 7, y - 6]], P.iron, () => 0.8); });
  return b;
}
function innsmouth() {
  const L = [], rnd = mulberry(29);
  L.push({ c: gradient(['#2c6a5c', '#205248', '#183c3c', '#102a30', '#0a1a22']), v: 0 });
  let P = haze(TOWN, '#1f5048', 0.72), b = strip();
  for (let i = 0; i < 13; i++) place(b, house(P, 34 + rnd() * 20 | 0, 40 + rnd() * 50 | 0, rnd, { steep: i % 3 === 0 }), i * 59 + rnd() * 10, 200);
  place(b, church(P), 330, 196); ridge(b, P.stone, 192, 8, 4, null, [2, 3, 5]);
  L.push({ c: b.toCanvas(P), v: 0.1 });
  P = haze(TOWN, '#173c3a', 0.45); b = strip();
  for (let i = 0; i < 9; i++) { if (i === 5) { place(b, church(P), 470, 204); continue; } place(b, house(P, 46 + rnd() * 22 | 0, 52 + rnd() * 48 | 0, rnd, { steep: i & 1 }), 20 + i * 85 + rnd() * 14, 206); }
  ridge(b, P.stone, 200, 5, 9, null, [3, 4, 7]);
  L.push({ c: b.toCanvas(P), v: 0.25 });
  P = haze(TOWN, '#0e2426', 0.2); b = strip();
  for (let i = 0; i < 6; i++) place(b, house(P, 56 + rnd() * 26 | 0, 58 + rnd() * 34 | 0, rnd, { steep: i % 3 === 1 }), 60 + i * 128 + rnd() * 20, 212);
  for (let i = 0; i < 4; i++) place(b, lamp(P, 60), 124 + i * 192, 210);
  ridge(b, P.stone, 206, 3, 6, null, [3, 5, 9]);
  L.push({ c: b.toCanvas(P), v: 0.5 });
  P = makePal(TOWN); b = strip();
  for (let i = 0; i < 24; i++) { const x = i * 32; if (i % 8 < 5) b.part(P.out, t => { t.line(x, 186, x, 206, P.iron[2]); t.line(x + 16, 187, x + 16, 206, P.iron[1]); t.line(x, 190, x + 32, 190, P.iron[2]); t.line(x, 197, x + 32, 197, P.iron[1]); }); }
  for (let i = 0; i < 14; i++) place(b, kelp(P, P.weed, 10 + rnd() * 18 | 0, rnd), i * 55 + rnd() * 30, 206);
  for (let x = 0; x < W; x++) for (let y = 203; y < H; y++) { // cobbles
    const row = Math.floor((y - 203) / 5), u = (x + (row & 1) * 4) % 8, v = (y - 203) % 5;
    const e = u === 0 || v === 0;
    b.shade(x, y, P.stone, e ? 0.02 : 0.86 - row * 0.17 - u / 24 + (((x >> 3) * 7 + row * 5) % 4) * 0.05, 0.6);
  }
  L.push({ c: b.toCanvas(P), v: 1 });
  P = makePal({ k: ['#040a0e', '#07131a', '#0a1e24', '#0e2a2e'] }); b = strip();
  for (let i = 0; i < 6; i++) { const x = i * 128 + 30; for (let j = 0; j < 5; j++) b.limb([[x + j * 9, 218, 1.6], [x + j * 9 + 1, 199 + (j % 2) * 3, 1.3]], P.k); b.limb([[x - 4, 203, 1.3], [x + 42, 205, 1.3]], P.k); }
  L.push({ c: b.toCanvas(P), v: 1.5, front: true });
  return { layers: L, shaft: '#9af0b0', shaftA: 0.16, mote: ['#8ac890', '#4a8868'], water: '#1f5048' };
}

/* ----------------------------------------------------------- Y'ha-nthlei props */
const DEEPCITY = {
  out: '#03040c', st: ['#0e1028', '#1a1e42', '#2c3462', '#4a5688', '#7886ac'], gl: ['#0f6a72', '#38e8d0', '#d8fff4'],
  gold: ['#4a3420', '#94682c', '#e8b850'], vio: ['#2a0c44', '#5a1e80', '#a040c8', '#e890ff'], dark: '#02030a',
};
export const RUNES = [
  ['.###.', '#...#', '#.#.#', '#...#', '.###.'], ['#.#.#', '#.#.#', '.###.', '..#..', '..#..'],
  ['#####', '....#', '###.#', '#...#', '#####'], ['.#...', '#.#.#', '...#.', '.#...', '#.#.#'],
  ['#.#.#', '.###.', '##.##', '.###.', '#.#.#'], ['#...#', '.#.#.', '..#..', '.###.', '#.#.#'],
  ['#..#.', '...#.', '##.##', '.#...', '.#..#'], ['##.##', '#.#.#', '..#..', '#.#.#', '##.##'],
];
function rune(b, c, x, y, i, s = 1) {
  RUNES[((i % 8) + 8) % 8].forEach((r, j) => { for (let k = 0; k < 5; k++) if (r[k] === '#') b.rect(Math.round(x + k * s), Math.round(y + j * s), s, s, c); });
}
function pillar(b, glow, P, x, w, y0, y1, seed, s = 1) {
  const l = new PixBuf(w + 28, y1 - y0), cx = 14 + w / 2;
  const sh = (X, Y) => { const u = (X - 14) / w, f = Math.sin(u * Math.PI * (w > 40 ? 5 : 3)); return 0.72 - Math.abs(u - 0.32) * 0.95 + f * 0.08 + ((Y + seed * 7) % 38 < 1 ? -0.3 : 0) + ((X * 11 + Y * 29) % 131 === 0 ? 0.25 : 0); };
  l.part(P.out, t => t.poly([[14, 0], [14 + w, 0], [14 + w, l.h], [14, l.h]], P.st, sh));
  for (const [yy, hh] of [[0, 12], [l.h - 18, 18]]) { l.part(P.out, t => t.poly([[6, yy], [w + 22, yy], [w + 26, yy + hh / 2], [w + 20, yy + hh], [8, yy + hh], [2, yy + hh / 2]], P.st, (X) => 0.8 - Math.abs(X - cx * 0.7) / w)); for (let i = 0; i < (w + 16) / 7; i++) l.rect(8 + i * 7, yy + 4, 4, 4, P.gold, () => 0.6); }
  b.blit(l, Math.round(x - cx), y0);
  for (let y = y0 + 24, i = 0; y < y1 - 30; y += 9 * s, i++) if ((i + seed) % 5 < 3) rune(glow, i % 4 ? P.gl[1] : P.gl[2], x - w * 0.12 - 2.5 * s, y, i * 3 + seed, s);
}
function yhanthlei() {
  const L = [], rnd = mulberry(47);
  L.push({ c: gradient(['#0a0a22', '#10123a', '#1a1a52', '#20205c', '#141442']), v: 0 });
  let P = haze(DEEPCITY, '#20245e', 0.62), b = strip(), g = strip();
  for (let i = 0; i < 7; i++) { // stepped temples and far spires
    const x = i * 110 + 40, w = 70 + (i % 3) * 16, t0 = 96 + (i % 2) * 34;
    for (let k = 0; k < 6; k++) b.rect(Math.round(x - w / 2 + k * 6), t0 + (5 - k) * 0 + (H - t0) - (k + 1) * 18, w - k * 12, 18, P.st, (X, Y) => 0.62 - (X - x) / w * 0.4 + (Y % 18 === (H % 18) ? 0.25 : 0));
    b.poly([[x - 9, H - 106], [x - 2, 44 + (i % 3) * 14], [x + 3, 44 + (i % 3) * 14], [x + 9, H - 106]], P.st, X => 0.7 - (X - x) / 24);
    for (let k = 0; k < 4; k++) rune(g, P.gl[0], x - 2, 78 + (i % 3) * 12 + k * 8, i + k);
  }
  ridge(b, P.st, 196, 8, 2, null, [2, 3, 5]);
  L.push({ c: b.toCanvas(P), v: 0.08, glow: g.toCanvas(P), ph: 0 });
  P = haze(DEEPCITY, '#181a4a', 0.38); b = strip(); g = strip();
  for (let i = 0; i < 4; i++) { // giant arches
    const x = i * 192 + 60;
    for (let a = 0; a <= 40; a++) { const q = Math.PI + a / 40 * Math.PI; b.ellipse(x + Math.cos(q) * 48, 84 + Math.sin(q) * 44, 9, 9, P.st, { bias: -0.05 }); }
    pillar(b, g, P, x - 48, 22, 80, 206, i, 1); pillar(b, g, P, x + 48, 22, 80, 206, i + 3, 1);
    g.ellipse(x, 40, 5, 4, P.gl[0]); g.ellipse(x, 40, 2.4, 3, P.gl[2]);
  }
  ridge(b, P.st, 200, 6, 6, null, [2, 5, 7]);
  L.push({ c: b.toCanvas(P), v: 0.22, glow: g.toCanvas(P), ph: 2 });
  P = haze(DEEPCITY, '#0c0c2c', 0.3); b = strip(); g = strip();
  for (let i = 0; i < 3; i++) { pillar(b, g, P, i * 256 + 90, 54, -14, 214, i * 2 + 1, 2); }
  for (let i = 0; i < 3; i++) { // squatting idols between the pillars
    const x = i * 256 + 216; const l = new PixBuf(64, 78);
    l.part(P.out, t => t.poly([[4, 78], [8, 58], [56, 58], [60, 78]], P.st, (X, Y) => 0.7 - (Y - 58) / 40)); l.part(P.out, t => t.ellipse(32, 46, 19, 18, P.st)); l.part(P.out, t => t.ellipse(32, 24, 15, 14, P.st, { bias: 0.05 }));
    for (let k = 0; k < 5; k++) l.part(P.out, t => t.limb([[22 + k * 5, 32, 2.6], [20 + k * 6, 46 + (k % 2) * 5, 1.8]], P.st)); l.part(P.out, t => t.limb([[14, 40, 5], [8, 56, 4]], P.st)); l.part(P.out, t => t.limb([[50, 40, 5], [56, 56, 4]], P.st));
    place(b, l, x, 210); g.ellipse(x - 6, 154, 2.6, 2, P.gl[1]); g.ellipse(x + 6, 154, 2.6, 2, P.gl[1]); g.set(x - 6, 154, P.gl[2]); g.set(x + 6, 154, P.gl[2]);
  }
  ridge(b, P.st, 206, 3, 3, null, [3, 5, 9]);
  L.push({ c: b.toCanvas(P), v: 0.48, glow: g.toCanvas(P), ph: 4 });
  P = makePal(DEEPCITY); b = strip(); g = strip();
  for (let i = 0; i < 16; i++) { const x = i * 48 + rnd() * 20, h = 8 + rnd() * 16; for (let k = 0; k < 4; k++) b.part(P.out, t => t.limb([[x + k * 4, 208, 2.4], [x + k * 4 + (k - 1.5) * 3, 206 - h * (0.6 + (k % 2) * 0.4), 0.8]], P.vio)); }
  for (let x = 0; x < W; x++) for (let y = 202; y < H; y++) { const d = y - 202, u = (x + d * 1.5) % 48; b.shade(x, y, P.st, d === 0 ? 0.99 : u < 1.5 ? 0.02 : 0.7 - d / 22 + (x * 13 + y * 7) % 59 / 400, 0.7); }
  for (let i = 0; i < 16; i++) rune(g, P.gl[1], i * 48 + 20, 206, i * 5);
  L.push({ c: b.toCanvas(P), v: 1, glow: g.toCanvas(P), ph: 1 });
  P = makePal({ k: ['#02030a', '#060818', '#0c1028', '#141a3a'] }); b = strip();
  for (let i = 0; i < 7; i++) { const x = i * 110 + 20; for (let k = 0; k < 3; k++) b.limb([[x + k * 7, 220, 4 - k * 0.6], [x + k * 9 + 4, 206 - k * 3, 2.4], [x + k * 9 - 2, 197 + k * 5, 1]], P.k); }
  L.push({ c: b.toCanvas(P), v: 1.5, front: true });
  return { layers: L, shaft: '#70b8f0', shaftA: 0.14, mote: ['#58e8d8', '#7058c8'], water: '#181a4a' };
}

/** Dithered beam of light; alpha comes from pixel density, not blending alone. */
function shafts(col) {
  const P = makePal({ s: col });
  return [34, 22, 50].map((w, k) => {
    const b = new PixBuf(w + 96, 180);
    for (let y = 0; y < 180; y++) for (let x = 0; x < w; x++) {
      const e = Math.min(x, w - x) / w * 2, d = e * (1 - y / 180) * 0.95;
      if (d > bayer(x, y + k) + 0.5) b.set(x + 96 - y * 0.5, y, P.s);
    }
    return b.toCanvas(P);
  });
}
const MAKE = [reef, innsmouth, yhanthlei], cache = [];
/** Build (or fetch) the scenery for a level index. */
export function getBackground(i) {
  if (!cache[i]) { const b = MAKE[i](); b.shafts = shafts(b.shaft); cache[i] = b; }
  return cache[i];
}
/** Draw layers behind the action (front=false) or in front of it. */
export function drawBackground(g, bg, scroll, t, front = false) {
  bg.layers.forEach((l, i) => {
    if (!!l.front !== front) return;
    if (!l.v) { g.drawImage(l.c, 0, 0); return; }
    const w = l.c.width, x = -Math.floor(((scroll * l.v) % w + w) % w);
    const put = c => { g.drawImage(c, x, 0); if (x + w < 384) g.drawImage(c, x + w, 0); };
    put(l.c);
    if (l.glow) { g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 0.03 + l.ph); put(l.glow); g.globalAlpha = 1; }
    if (i === 2) {
      for (let k = 0; k < 5; k++) {
        const s = bg.shafts[k % 3], sx = ((k * 97 - scroll * 0.15 + Math.sin(t * 0.006 + k) * 12) % 500 + 500) % 500 - 110;
        g.globalAlpha = bg.shaftA * (0.6 + 0.4 * Math.sin(t * 0.013 + k * 2.1));
        g.drawImage(s, Math.round(sx), 0);
      }
      g.globalAlpha = 1;
    }
  });
}
