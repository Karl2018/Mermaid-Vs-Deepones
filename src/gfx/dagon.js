// Father Dagon. A colossal torso rising out of the abyss, built from separate layers:
// torso (with a chest that splits open), head with three jaw positions, and two arms
// posed by inverse kinematics and cached per pose.
import { PixBuf, makePal, swapPal, bake } from './pixel.js';
import { RUNES } from './backgrounds.js';

const TAU = Math.PI * 2;
const DEF = {
  out: '#050810',
  sk: ['#0e2230', '#17404a', '#28695f', '#4f9c72', '#a8dc90'],
  be: ['#3c4038', '#6e7450', '#a8a870', '#e4dca0'],
  fi: ['#2a1030', '#5c1f48', '#a03c50', '#e8805c'],
  eye: ['#b86a08', '#ffc828', '#fffac0'], pup: '#140408',
  gum: ['#30081c', '#6c1834', '#a83048'], to: ['#a89878', '#f0e8c0', '#ffffff'],
  gold: ['#6a3c14', '#c88a2c', '#ffe690'], glyph: '#54ffc8',
  ht: ['#7a0820', '#e0203c', '#ff7a50', '#fff0a0'],
};
const PN = makePal(DEF);
const PR = swapPal(DEF, { sk: ['#260c1e', '#551a30', '#8c3440', '#c8644c', '#ffc07a'], eye: ['#ff3a1a', '#ff9a50', '#ffffff'], fi: ['#1c0a30', '#44186a', '#8a34a8', '#e07ae8'] });

const scales = (x, y) => { // overlapping, staggered scallops
  const row = Math.floor(y / 5), v = y - row * 5, u = (((x + (row & 1) * 5) % 10) + 10) % 10 - 4.5;
  const r = Math.hypot(u, v * 1.15);
  return r > 4 && r <= 5.1 ? -0.2 : r > 5.1 ? -0.08 : v < 2 ? 0.06 : 0;
};

function torso(P, open) {
  const b = new PixBuf(178, 206);
  // back fins
  b.part(P.out, t => {
    for (let i = 0; i < 5; i++) t.poly([[112 + i * 11, 44 + i * 17], [140 + i * 9, 4 + i * 21], [150 + i * 8, 56 + i * 22]], P.fi, (x, y) => ((x * 2 - y + 400) % 9 < 2 ? 0.2 : 0.85 - (x - 110) / 110));
  });
  // bulk
  b.part(P.out, t => t.limb([[92, 58, 40], [98, 104, 56], [104, 170, 62], [106, 230, 66]], P.sk, { tex: scales, bias: 0.02, dith: 0.7 }));
  b.part(P.out, t => t.ellipse(128, 60, 34, 28, P.sk, { tex: scales, bias: -0.06 }));
  b.part(P.out, t => t.ellipse(62, 66, 28, 24, P.sk, { tex: scales, bias: 0.04 }));
  // belly plates
  b.part(P.out, t => {
    for (let i = 0; i < 9; i++) {
      const y = 70 + i * 16, w = 25 + Math.min(i, 4) * 3.4;
      t.ellipse(70 + i * 1.4, y + 8, w, 10.5, P.be, { bias: -0.02 - i * 0.03, tex: (x, yy) => (yy > y + 13 ? -0.2 : 0) + ((x * 7 + yy * 3) % 17 === 0 ? -0.2 : 0) });
      t.line(70 + i * 1.4 - w * 0.86, y + 15, 70 + i * 1.4 + w * 0.86, y + 15, P.be[0]);
    }
  });
  // golden collar with glyph stones
  b.part(P.out, t => {
    for (let i = 0; i <= 26; i++) { const a = i / 26, x = 38 + a * 82, y = 58 + Math.sin(a * Math.PI) * 20 - a * 6; t.ellipse(x, y, 4, 4.4, P.gold, { bias: 0.05 }); }
  });
  for (let i = 1; i < 6; i++) { const a = i / 6, x = 38 + a * 82, y = 58 + Math.sin(a * Math.PI) * 20 - a * 6; b.part(P.out, t => t.ellipse(x, y + 2, 3.4, 3.8, P.glyph)); b.set(x - 1, y + 1, P.to[2]); }
  // barnacles
  for (const [x, y, r] of [[134, 84, 4], [142, 92, 3], [131, 94, 3], [148, 150, 5], [139, 158, 3], [118, 130, 3], [152, 118, 4], [126, 184, 4], [44, 120, 3]]) {
    b.part(P.out, t => t.ellipse(x, y, r, r * 0.9, P.be)); b.ellipse(x, y, r * 0.4, r * 0.35, P.out);
  }
  if (open) { // sundered chest: ribs and the cavity where the heart sits
    b.part(P.out, t => t.poly([[52, 122], [60, 116], [74, 114], [90, 118], [98, 128], [96, 146], [90, 158], [76, 164], [62, 160], [52, 148]], P.gum, (x, y) => 0.95 - Math.hypot(x - 75, y - 139) / 26 * 0.4 - 0.45));
    for (let i = 0; i < 4; i++) {
      const y = 122 + i * 11;
      b.part(P.out, t => t.limb([[50 - (i === 1 || i === 2 ? 3 : 0), y - 4, 3], [56, y - 1, 2.4], [62, y + 3, 1.2]], P.to));
      b.part(P.out, t => t.limb([[100 + (i === 1 || i === 2 ? 3 : 0), y - 4, 3], [94, y - 1, 2.4], [88, y + 3, 1.2]], P.to));
    }
  }
  return bake(b, P, 0, 0);
}
export const HEART_AT = { x: 75, y: 139 };

function head(P, jaw) { // jaw 0 shut, 1 half, 2 wide
  const b = new PixBuf(136, 124), J = jaw * 9;
  // crest of spines and webbing
  b.part(P.out, t => {
    const sp = [[58, 30, 44, 4], [72, 26, 66, 0], [86, 26, 90, 0], [98, 32, 113, 6], [106, 42, 129, 22], [108, 54, 133, 42]];
    for (let i = 0; i < sp.length - 1; i++) { const a = sp[i], c = sp[i + 1]; t.poly([[a[0], a[1]], [a[2] + 1, a[3] + 5], [(a[2] + c[2]) / 2 * 0.85 + (a[0] + c[0]) / 2 * 0.15, (a[3] + c[3]) / 2 + 12], [c[2] - 1, c[3] + 5], [c[0], c[1]]], P.fi, (x, y) => ((x + y) % 6 < 2 ? 0.3 : 0.7)); }
    for (const [x0, y0, x1, y1] of sp) t.limb([[x0, y0, 3], [x1, y1, 0.9]], P.fi, { bias: 0.1 });
  });
  // lower jaw
  b.part(P.out, t => { t.limb([[92, 74, 15], [64, 80 + J, 12], [34, 78 + J * 1.7, 8]], P.sk, { tex: scales, bias: -0.1 }); });
  b.part(P.out, t => { for (let i = 0; i < 7; i++) t.limb([[38 + i * 8, 87 + J * (1.6 - i * 0.12), 2.6], [36 + i * 8 + Math.sin(i * 2) * 2, 98 + J * (1.6 - i * 0.12) + (i % 3) * 5, 0.8]], P.fi); }); // barbels
  if (jaw) {
    b.part(P.out, t => t.poly([[18, 62], [90, 58], [96, 72], [66, 74 + J], [28, 72 + J * 1.6]], P.gum, (x, y) => (x > 74 ? 0 : 0.2 + (y - 60) / 90)));
    b.part(P.out, t => t.limb([[78, 72 + J * 0.4, 5], [56, 71 + J * 0.9, 4.5], [40, 69 + J * 1.1, 2.6]], P.fi, { bias: 0.1 }));
  }
  // cranium and snout
  b.part(P.out, t => {
    t.limb([[84, 48, 30], [58, 46, 23], [32, 52, 15], [22, 56, 11]], P.sk, { tex: scales, dith: 0.7, bias: 0.03 });
  });
  b.part(P.out, t => t.limb([[16, 64, 3.6], [40, 65, 4.2], [66, 65, 4.4], [90, 60, 4.6]], P.sk, { bias: 0.05 })); // upper lip
  for (let i = 0; i < 11; i++) { // teeth
    const x = 16 + i * 6.6, L = (i % 3 === 0 ? 11 : 7) + (jaw ? 1 : 0);
    b.part(P.out, t => t.poly([[x, 67], [x + 5, 67], [x + 2, 67 + L]], P.to, (X) => 0.9 - (X - x) / 8));
    if (i < 9) { const y = 77 + J * (1.6 - i * 0.12), X = x + 6; b.part(P.out, t => t.poly([[X, y - 2], [X + 5, y - 2], [X + 2.5, y - (i % 2 ? 11 : 7)]], P.to, (q) => 0.8 - (q - X) / 8)); }
  }
  // brow ridge, main eye and two lesser eyes
  b.part(P.out, t => t.ellipse(55, 42, 11.5, 10.5, P.sk, { bias: -0.2 }));
  b.part(P.out, t => t.ellipse(54, 43, 8.6, 8, P.eye, { bias: 0.1 }));
  b.ellipse(51, 43, 2, 6.4, P.pup); b.ellipse(56, 39, 1.6, 1.4, P.to[2]);
  b.part(P.out, t => t.limb([[40, 37, 3], [54, 31, 4.6], [70, 35, 3.4]], P.sk, { bias: 0.12 }));
  for (const [x, y, r] of [[74, 47, 4.4], [32, 46, 3.6]]) { b.part(P.out, t => t.ellipse(x, y, r, r, P.eye, { bias: 0.1 })); b.ellipse(x - 1, y, 1, r * 0.75, P.pup); }
  // gills
  for (let i = 0; i < 4; i++) b.part(0, t => { t.limb([[94 + i * 5, 46 + i, 1.4], [98 + i * 4.4, 56 + i, 1.8], [94 + i * 4, 68, 1.2]], P.fi[1]); t.limb([[93 + i * 5, 46 + i, 0.9], [97 + i * 4.4, 56 + i, 0.9], [93 + i * 4, 68, 0.8]], P.out); });
  // crown of a drowned king
  b.part(P.out, t => t.limb([[46, 25, 3.2], [66, 18, 3.4], [90, 19, 3.4], [104, 26, 3]], P.gold));
  for (const [x, y, h] of [[50, 22, 9], [62, 17, 12], [76, 15, 15], [90, 17, 12], [101, 23, 9]]) b.part(P.out, t => t.poly([[x - 4, y + 2], [x, y - h], [x + 4, y + 2]], P.gold, X => 0.9 - (X - x + 4) / 9));
  for (const [x, y] of [[62, 18], [77, 16], [91, 18]]) { b.part(P.out, t => t.ellipse(x, y, 2.3, 2.5, P.glyph)); }
  b.set(24, 48, P.out); b.set(25, 49, P.out); b.set(26, 48, P.out); // nostril
  return bake(b, P, 70, 60);
}

function heart(f) {
  const P = PN, b = new PixBuf(40, 44), k = [0, 1, 2, 1][f], s = 1 + k * 0.07;
  b.part(P.out, t => { t.limb([[24, 14, 3.4], [27, 5, 2.4]], P.ht, { bias: -0.2 }); t.limb([[16, 13, 3], [13, 4, 2.2]], P.ht, { bias: -0.1 }); });
  b.part(P.out, t => { t.ellipse(15, 19, 9.5 * s, 9 * s, P.ht, { bias: -0.1 + k * 0.07 }); t.ellipse(24, 19, 8.6 * s, 8.4 * s, P.ht, { bias: -0.14 + k * 0.07 }); t.limb([[20, 21, 11.5 * s], [19, 34 + k, 3.4]], P.ht, { bias: -0.13 + k * 0.07 }); });
  b.line(12, 14, 17, 24, P.ht[0]); b.line(17, 24, 15, 30, P.ht[0]); b.line(17, 24, 24, 20, P.ht[0]); b.line(24, 20, 27, 25, P.ht[0]);
  b.ellipse(13, 15, 2.6, 2, P.ht[3]);
  return bake(b, P, 19, 21);
}

function monolith() {
  const b = new PixBuf(40, 112), P = makePal({ out: '#04060e', r: ['#141a30', '#26304c', '#42506e', '#6e8298', '#a8bcc0'], g: ['#127a6a', '#54ffc8', '#e0fff4'] });
  b.part(P.out, t => {
    t.poly([[7, 12], [18, 2], [30, 8], [33, 60], [36, 108], [4, 109], [6, 60]], P.r, (x, y) => 0.85 - x / 48 + (((x * 5 + y * 11) % 23) === 0 ? -0.3 : 0) + ((y % 27) < 1 ? -0.3 : 0));
    t.poly([[28, 9], [30, 8], [33, 60], [36, 108], [30, 108], [28, 60]], P.r, () => 0.12);
  });
  for (let i = 0; i < 6; i++) RUNES[(i * 3 + 1) % 8].forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') { b.rect(13 + x * 2, 15 + i * 14 + y * 2, 2, 2, P.g[1]); b.set(13 + x * 2, 15 + i * 14 + y * 2, P.g[2]); } }));
  return bake(b, P, 20, 56);
}

/** Arm posed from the shoulder origin (0,0) to a hand offset. */
class ArmCache {
  constructor() { this.m = new Map(); }
  get(dx, dy, mode, far, rage) { // mode: 0 open claw, 1 fist, 2 swipe
    dx = Math.round(dx / 5) * 5; dy = Math.round(dy / 5) * 5;
    const key = `${dx},${dy},${mode},${far | 0},${rage | 0}`;
    let s = this.m.get(key);
    if (s) { this.m.delete(key); this.m.set(key, s); return s; }
    s = armSprite(dx, dy, mode, far, rage ? PR : PN);
    this.m.set(key, s);
    if (this.m.size > 160) this.m.delete(this.m.keys().next().value);
    return s;
  }
}
function armSprite(dx, dy, mode, far, P) {
  const L = Math.hypot(dx, dy) || 1, a = Math.max(48, L * 0.52), c = Math.max(46, L * 0.52);
  const base = Math.atan2(dy, dx), cosA = Math.min(1, Math.max(-1, (a * a + L * L - c * c) / (2 * a * L))), ea = base - Math.acos(cosA);
  const ex = Math.cos(ea) * a, ey = Math.sin(ea) * a, m = 44;
  const x0 = Math.min(0, dx, ex) - m, y0 = Math.min(0, dy, ey) - m, W = Math.ceil(Math.max(0, dx, ex) + m - x0), H = Math.ceil(Math.max(0, dy, ey) + m - y0);
  const b = new PixBuf(W, H), q = (x, y, r) => [x - x0, y - y0, r], bias = far ? -0.18 : 0.02, k = far ? 0.84 : 1;
  const fa = Math.atan2(dy - ey, dx - ex);
  b.part(P.out, t => t.poly([q(ex - 4, ey - 6), q(ex + Math.cos(ea) * 14 - Math.sin(ea) * -26, ey + Math.sin(ea) * 14 - 24), q((ex + dx) / 2, (ey + dy) / 2 - 8)], P.fi, (x, y) => ((x + y) % 7 < 2 ? 0.25 : 0.7) + bias));
  b.part(P.out, t => t.limb([q(0, 0, 21 * k), q(ex * 0.5, ey * 0.5, 15 * k), q(ex, ey, 13 * k)], P.sk, { tex: scales, bias }));
  b.part(P.out, t => t.limb([q(ex, ey, 13.5 * k), q((ex + dx) / 2, (ey + dy) / 2, 13 * k), q(dx, dy, 9 * k)], P.sk, { tex: scales, bias: bias + 0.03 }));
  const bw = [(ex + dx * 3) / 4, (ey + dy * 3) / 4]; // bracelet
  b.part(P.out, t => t.limb([q(bw[0] - Math.sin(fa) * 11 * k, bw[1] + Math.cos(fa) * 11 * k, 3.2), q(bw[0] + Math.sin(fa) * 11 * k, bw[1] - Math.cos(fa) * 11 * k, 3.2)], P.gold, { bias }));
  // hand: palm, webbing, four hooked talons
  const da = mode === 2 ? fa + 0.15 : fa, sp = mode === 1 ? 0.28 : mode === 2 ? 0.34 : 0.46, fl = (mode === 1 ? 13 : 21) * k;
  const tip = (i, r, bend = 0) => { const A = da + (i - 1.5) * sp + bend; return [dx + Math.cos(A) * r, dy + Math.sin(A) * r]; };
  if (mode !== 1) b.part(P.out, t => t.poly([q(dx, dy), ...[0, 1, 2, 3].map(i => q(...tip(i, fl * 0.86)))], P.fi, () => 0.55 + bias));
  b.part(P.out, t => t.ellipse(...q(dx, dy), 11.5 * k, 10.5 * k, P.sk, { bias, tex: scales }));
  for (let i = 0; i < 4; i++) {
    const A = tip(i, fl), B = tip(i, fl + 12 * k, (mode === 1 ? 0.9 : 0.22));
    b.part(P.out, t => t.limb([q(...tip(i, 7), 4.6 * k), q(...tip(i, fl * 0.6), 4 * k), q(...A, 3.4 * k)], P.sk, { bias: bias + 0.06 }));
    b.part(P.out, t => t.limb([q(...A, 2.8 * k), q(...B, 0.7)], P.to, { bias }));
  }
  return bake(b, P, Math.round(-x0), Math.round(-y0));
}

export function buildDagon() {
  return {
    torso: torso(PN, false), torsoRage: torso(PR, true),
    head: [0, 1, 2].map(j => head(PN, j)), headRage: [0, 1, 2].map(j => head(PR, j)),
    heart: [0, 1, 2, 3].map(heart), monolith: monolith(), arms: new ArmCache(),
  };
}
