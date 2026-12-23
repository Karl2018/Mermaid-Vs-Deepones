// Deep Ones and sea hazards. All face left and share a small set of palettes.
import { PixBuf, makePal, bake } from './pixel.js';

const TAU = Math.PI * 2;
const DEEP = {
  out: '#0b1420',
  skin: ['#14403a', '#22705a', '#3fa36c', '#8fdc84'],
  belly: ['#6b7a4a', '#a8b46a', '#e4e8a0'],
  fin: ['#5a2038', '#a03a48', '#e0705a'],
  eye: ['#c88a10', '#ffd83a', '#fff7b8'], pup: '#1a0a10',
  gum: '#7a1f38', tooth: '#fdf6dc',
  wood: ['#4a2f22', '#8a5c38', '#c8965a'], metal: ['#4a5a70', '#93a9bd', '#eaf6ff'],
};
const pal = over => makePal({ ...DEEP, ...over });
const P_SWIM = pal({});
const P_SPEAR = pal({ skin: ['#1b3358', '#2d5f92', '#4a9cc0', '#a4e4e0'], fin: ['#6a3a10', '#c0761e', '#ffc04a'] });
const P_CHARGE = pal({ skin: ['#4a1626', '#8c2a34', '#cf5340', '#ffa468'], fin: ['#2a1238', '#55266a', '#8f4aa0'], belly: ['#7a5548', '#c09a78', '#f4dcb0'] });
const P_PRIEST = pal({ robe: ['#2a1048', '#4d2280', '#7f42b8', '#c084e8'], gold: ['#8a5a1e', '#e0a838', '#fff2a8'], glow: ['#157a5a', '#3df0a0', '#dcffe8'] });
const P_DIVE = pal({ brass: ['#5a3018', '#a3642a', '#dca048', '#ffe6a0'], suit: ['#2c2a3c', '#504c60', '#807c8c', '#b8b4b4'], glass: ['#0c2c2a', '#1c6a50', '#8cf0a0'], rope: '#c8b080' });
const P_ANGLER = pal({ skin: ['#20142e', '#40284e', '#6c4470', '#a87898'], lure: ['#1f8a9a', '#6cf8f0', '#ffffff'], fin: ['#3a1a3a', '#7a3460', '#c05a80'] });
const P_JELLY = makePal({ out: '#3a1458', bell: ['#6a2a98', '#b04ad0', '#f088ec', '#ffd8fc'], tent: ['#7a3ab0', '#d070e8'], core: ['#e08838', '#ffe08a'] });
const P_MINE = makePal({ out: '#0c0e18', iron: ['#242c3c', '#46546a', '#7c90a4', '#c8dce4'], rust: ['#6a3020', '#b05a30'], lamp: ['#5a1018', '#ff3a2a', '#ffd0a0'] });

/** Bulging eye + gaping frog mouth, shared by every Deep One. */
function face(b, P, x, y, { r = 3, open = 0, w = 7 } = {}) {
  b.ellipse(x + 1, y + r + 2.5 + open * 0.5, w * 0.62, 1.2 + open * 1.6, P.gum);
  const my = Math.round(y + r + 2);
  for (let i = -Math.floor(w / 2); i <= w / 2; i += 2) { b.set(x + 1 + i, my, P.tooth); if (open) b.set(x + 2 + i, my + 1 + open * 2, P.tooth); }
  b.part(P.out, t => t.ellipse(x, y, r, r, P.eye, { bias: 0.15, dith: 0.2 }));
  b.rect(Math.round(x - r + 1), Math.round(y - 1), 2, 3, P.pup);
  b.set(Math.round(x), Math.round(y - 2), P.eye[2]);
}
const scale = (x, y) => ((x * 2 + y * 3) % 7 === 0 ? -0.2 : 0);
const ridge = (b, P, pts, h) => b.part(P.out, t => t.poly(pts, P.fin, (x, y) => ((x + y) & 1 ? 0.35 : 0.75) + h));
const web = (t, P, x, y, d, s = 3) => { // webbed hand or foot
  for (const a of [-0.6, 0, 0.6]) t.line(x, y, x + Math.cos(d + a) * s, y + Math.sin(d + a) * s, P.skin[2]);
  t.line(x + Math.cos(d - 0.4) * (s - 1), y + Math.sin(d - 0.4) * (s - 1), x + Math.cos(d + 0.4) * (s - 1), y + Math.sin(d + 0.4) * (s - 1), P.fin[1]);
};

function swimmer(f) {
  const b = new PixBuf(34, 28), P = P_SWIM, a = f / 4 * TAU, k = Math.sin(a) * 2.6;
  b.part(P.out, t => { t.limb([[21, 16, 2.6], [26, 18 + k, 1.9], [30, 17 + k * 1.3, 1.2]], P.skin, { bias: -0.2 }); web(t, P, 30, 17 + k * 1.3, 0.2, 3); });
  b.part(P.out, t => { t.limb([[21, 14, 2.8], [26, 13 - k, 2], [30, 13 - k * 1.3, 1.3]], P.skin); web(t, P, 30, 13 - k * 1.3, -0.1, 3); });
  ridge(b, P, [[10, 7], [14, 1 + k * 0.3], [15, 5], [19, 2 + k * 0.3], [20, 7], [24, 6], [23, 12], [12, 10]], 0);
  b.part(P.out, t => { t.ellipse(17, 13, 7.5, 5.2, P.skin, { tex: scale, rot: 0.12 }); t.ellipse(14.5, 16, 5, 2.2, P.belly); });
  b.part(P.out, t => t.ellipse(10, 11.5, 6.8, 6.3, P.skin, { bias: 0.05 }));
  b.set(16, 12, P.fin[0]); b.set(17, 13, P.fin[0]); b.set(16, 14, P.fin[0]);
  face(b, P, 8, 9, { open: f & 1, w: 8 });
  b.part(P.out, t => { t.limb([[14, 17, 1.8], [10, 21 - k * 0.6, 1.6], [6, 21 - k, 1.3]], P.skin); web(t, P, 6, 21 - k, Math.PI, 3); });
  return bake(b, P, 16, 14);
}

function spear(b, P, x, y, len = 22) {
  b.part(P.out, t => { t.line(x, y, x + len, y, P.wood[1]); t.line(x + 3, y, x + 8, y, P.wood[2]); t.stamp(['..aab', 'abbc.', '..aab'], x - 5, y - 1, { a: P.metal[1], b: P.metal[2], c: P.metal[0] }); });
}
// pose: 0-3 tread water, 4 aim, 5 thrown
function spearman(f) {
  const b = new PixBuf(40, 36), P = P_SPEAR, k = Math.sin(f / 4 * TAU) * 1.8, aim = f === 4, thr = f === 5, cx = 22;
  b.part(P.out, t => { t.limb([[cx + 2, 23, 2.6], [cx + 5, 28 + k, 2], [cx + 7, 32, 1.3]], P.skin, { bias: -0.2 }); web(t, P, cx + 7, 32, 0.9, 3); });
  b.part(P.out, t => { t.limb([[cx - 1, 23, 2.8], [cx - 2, 28 - k, 2.1], [cx + 1, 32, 1.4]], P.skin); web(t, P, cx + 1, 32, 1.4, 3); });
  ridge(b, P, [[cx, 6], [cx + 6, 1], [cx + 6, 6], [cx + 10, 6], [cx + 7, 11], [cx + 10, 14], [cx + 5, 18]], 0);
  b.part(P.out, t => { t.ellipse(cx + 1, 18, 5, 7.2, P.skin, { tex: scale }); t.ellipse(cx - 1.5, 19.5, 3, 5, P.belly); });
  b.part(P.out, t => t.ellipse(cx - 2, 9, 6.6, 6, P.skin, { bias: 0.05 }));
  face(b, P, cx - 4, 7, { open: aim || thr ? 1 : 0, w: 8 });
  if (aim) spear(b, P, 11, 12, 24); else if (!thr) spear(b, P, 8, 20 + Math.round(k * 0.4), 22);
  b.part(P.out, t => {
    if (aim) t.limb([[cx + 2, 14, 2.2], [cx + 8, 16, 1.8], [cx + 8, 12.5, 1.7]], P.skin);
    else if (thr) { t.limb([[cx + 1, 14, 2.2], [cx - 6, 15, 1.8], [cx - 12, 14, 1.5]], P.skin); web(t, P, cx - 12, 14, Math.PI, 3); }
    else t.limb([[cx + 2, 14, 2.2], [cx + 4, 19, 1.8], [cx - 3, 20.5 + k * 0.4, 1.7]], P.skin);
  });
  return bake(b, P, cx, 17);
}

// 0-3 cruise, 4-5 wind-up, 6-7 dash
function charger(f) {
  const b = new PixBuf(42, 32), P = P_CHARGE, dash = f >= 6, wind = f === 4 || f === 5;
  const k = Math.sin((f & 3) / 4 * TAU + 0.6) * (dash ? 3 : 2.2), sq = wind ? 2 : 0;
  b.part(P.out, t => t.poly([[31 - sq, 15], [40 - sq, 6 + k], [37 - sq, 15 + k * 0.4], [40 - sq, 25 + k]], P.fin, (x, y) => ((x + y) & 1) ? 0.4 : 0.75));
  ridge(b, P, [[14, 8], [23, 0], [23, 5], [29, 3], [27, 11]], 0);
  b.part(P.out, t => {
    t.limb([[18, 15, 8 + sq * 0.6], [27, 15.5, 6], [34 - sq, 15 + k * 0.3, 2.6]], P.skin, { tex: scale });
    t.ellipse(17, 20.5, 8, 2.6, P.belly);
  });
  b.part(P.out, t => t.poly([[17, 20], [25, 28 - (dash ? 3 : 0)], [23, 19]], P.fin, x => (x & 1) ? 0.4 : 0.7));
  b.part(P.out, t => { // bony ram head
    t.ellipse(11, 14, 8.2, 7.2, P.skin, { bias: 0.06 });
    t.poly([[3, 9], [-1 + sq, 5], [8, 5]], P.belly, () => 0.8); t.poly([[8, 7], [7, 0], [13, 6]], P.belly, () => 0.7);
  });
  face(b, P, 8, 11, { r: 2.6, open: wind || dash ? 1 : 0, w: 9 });
  b.line(4, 7, 11, 9, P.out); b.line(5, 8, 10, 9, P.skin[0]);
  b.set(21, 11, P.skin[0]); b.set(22, 13, P.skin[0]); b.set(21, 15, P.skin[0]);
  b.part(P.out, t => { // clawed arm: tucked while cruising, thrown forward in the dash
    const h = dash ? [9, 25] : wind ? [27, 27] : [15, 26 + k * 0.4];
    t.limb([[20, 17, 2.8], [(20 + h[0]) / 2 + 3, 23, 2.4], [h[0], h[1], 1.8]], P.skin, { bias: 0.08 });
    for (const a of [-0.5, 0.1, 0.7]) t.line(h[0], h[1], h[0] - Math.cos(a) * 4, h[1] + Math.sin(a) * 4, P.belly[2]);
  });
  return bake(b, P, 18, 16);
}

// 0-3 float, 4-5 cast
function priest(f) {
  const b = new PixBuf(38, 40), P = P_PRIEST, k = Math.sin((f & 3) / 4 * TAU), cast = f > 3, cx = 21;
  b.part(P.out, t => t.poly([[cx - 5, 13], [cx + 6, 13], [cx + 10, 28], [cx + 11 + k, 37], [cx + 6, 33 + k], [cx + 2, 38 - k], [cx - 2, 34 + k], [cx - 6, 37], [cx - 7, 26]], P.robe,
    (x, y) => 0.75 - (x - cx + 7) / 28 + (((x + (y >> 3)) % 5) === 0 ? -0.25 : 0)));
  for (let y = 15; y < 34; y++) { b.set(cx - 3, y, P.gold[1]); if (y % 4 === 0) { b.set(cx - 4, y, P.gold[2]); b.set(cx - 2, y, P.gold[0]); } }
  b.part(P.out, t => t.ellipse(cx, 13.5, 7, 3, P.robe, { bias: 0.1 }));
  b.part(P.out, t => t.ellipse(cx - 1, 9, 6.6, 5.8, P.skin));
  face(b, P, cx - 3, 8, { r: 2.7, open: cast ? 1 : 0, w: 7 });
  b.part(P.out, t => { t.poly([[cx - 6, 6], [cx - 6, 2], [cx - 3, 4], [cx - 1, 1], [cx + 1, 4], [cx + 5, 2], [cx + 5, 6]], P.gold, x => 0.9 - (x - cx + 6) / 16); });
  b.set(cx - 1, 4, P.glow[1]);
  const sx = cast ? 7 : 9, sy = cast ? 9 : 12 + k;
  b.part(P.out, t => { t.line(sx, sy, sx + 2, 36, P.gold[1]); t.line(sx + 1, sy, sx + 3, 36, P.gold[0]); });
  b.part(P.out, t => t.ellipse(sx + 0.5, sy - 2, cast ? 4.2 : 3.2, cast ? 4.2 : 3.2, P.glow, { bias: cast ? 0.2 : 0 }));
  b.part(P.out, t => t.limb([[cx - 1, 17, 3], [cx - 6, 20, 2.8], [sx + 4, 20, 2.4]], P.robe));
  b.part(P.out, t => t.ellipse(sx + 2, 20, 1.9, 1.9, P.skin));
  return bake(b, P, 19, 20);
}

function diver(f) {
  const b = new PixBuf(34, 40), P = P_DIVE, k = Math.sin(f / 4 * TAU) * 2, cx = 17;
  b.part(P.out, t => t.limb([[cx + 3, 25, 3], [cx + 5, 30 + k * 0.6, 2.4], [cx + 5, 35, 2.2]], P.suit, { bias: -0.15 }));
  b.part(P.out, t => t.limb([[cx - 2, 25, 3], [cx - 4, 30 - k * 0.6, 2.4], [cx - 4, 35, 2.2]], P.suit));
  b.part(P.out, t => { t.ellipse(cx + 5.5, 36.5, 3.6, 2, P.brass); t.ellipse(cx - 5, 36.5, 3.6, 2, P.brass); });
  b.part(P.out, t => t.limb([[cx + 5, 17, 2.4], [cx + 10, 20 - k, 2.1], [cx + 11, 25 - k, 1.7]], P.suit, { bias: -0.1 }));
  b.part(P.out, t => t.ellipse(cx, 21, 6.4, 6.8, P.suit, { tex: (x, y) => y % 5 === 0 ? -0.18 : 0 }));
  b.rect(cx - 6, 25, 12, 2, P.wood[1]); b.rect(cx - 2, 25, 3, 2, P.brass[3]);
  b.part(P.out, t => { t.limb([[cx - 5, 17, 2.4], [cx - 10, 20 + k, 2.1], [cx - 12, 25 + k, 1.7]], P.suit); web(t, P, cx - 12, 26 + k, 1.9, 4); });
  b.part(P.out, t => t.ellipse(cx, 15, 7.4, 2.6, P.brass));
  b.part(P.out, t => t.ellipse(cx, 8.5, 8, 7.6, P.brass, { bias: 0.04 }));
  b.part(P.brass[0], t => t.ellipse(cx - 2, 8.5, 4.6, 4.4, P.glass, { bias: -0.15 }));
  b.ellipse(cx - 3.5, 8, 1.6, 1.9, P.eye[1]); b.ellipse(cx + 0.5, 8, 1.4, 1.7, P.eye[1]); b.set(cx - 4, 8, P.pup); b.set(cx, 8, P.pup);
  b.line(cx - 4, 11, cx + 1, 11, P.tooth); b.set(cx - 3, 11, P.pup); b.set(cx - 1, 11, P.pup);
  b.set(cx + 6, 5, P.brass[3]); b.set(cx + 6, 12, P.brass[0]); b.set(cx + 1, 2, P.brass[3]);
  b.part(P.out, t => t.limb([[cx + 7, 8, 1.6], [cx + 12, 10 + k * 0.5, 1.4], [cx + 13, 15, 1.2]], P.suit));
  return bake(b, P, 17, 20);
}

// 0-3 swim, 4-5 lunge with the jaw wide open
function angler(f) {
  const b = new PixBuf(48, 38), P = P_ANGLER, k = Math.sin((f & 3) / 4 * TAU) * 2, op = f > 3 ? 1 : 0;
  b.part(P.out, t => t.poly([[36, 20], [46, 11 + k], [43, 20], [46, 29 + k]], P.fin, x => (x & 1) ? 0.4 : 0.75));
  ridge(b, P, [[20, 11], [25, 5], [27, 9], [33, 6], [34, 14]], 0);
  b.part(P.out, t => { t.limb([[20, 20, 12], [29, 20, 8.5], [37, 20 + k * 0.3, 3.4]], P.skin, { tex: scale }); });
  b.part(P.out, t => { // jaws
    t.poly([[4, 14 - op * 3], [18, 16], [21, 21], [18, 27], [5, 27 + op * 3], [8, 21]], P.gum);
    t.limb([[4, 27 + op * 3.5, 2], [12, 31 + op * 2, 3], [21, 29, 3]], P.skin, { bias: -0.1 });
  });
  for (let i = 0; i < 6; i++) { const x = 5 + i * 2.4; b.poly([[x, 14.5 - op * 3 + i * 0.6], [x + 2, 14.5 - op * 3 + i * 0.6], [x + 0.6, 20 - op * 2]], P.tooth); b.poly([[x, 27 + op * 3], [x + 2, 27 + op * 3], [x + 1, 22 + op * 2]], P.tooth); }
  b.part(P.out, t => t.ellipse(15, 11, 3, 3, P.eye, { bias: 0.1 })); b.rect(13, 10, 2, 3, P.pup);
  b.part(P.out, t => t.limb([[21, 9, 1.1], [17, 3, 0.9], [10, 2 + k * 0.4, 0.9], [6, 5 + k * 0.6, 0.9]], P.skin));
  b.part(P.out, t => t.ellipse(5.5, 7 + k * 0.6, 3.1, 3.1, P.lure, { bias: 0.1 }));
  b.part(P.out, t => t.poly([[24, 22], [32, 28 - k], [26, 27]], P.fin, () => 0.6));
  return bake(b, P, 22, 20);
}

function jelly(f) {
  const b = new PixBuf(28, 38), P = P_JELLY, a = f / 6 * TAU, q = Math.sin(a), rx = 10.5 + q * 1.4, ry = 8.5 - q * 1.2;
  for (let i = 0; i < 5; i++) {
    const x = 5.5 + i * 4.2; let px = x, py = 12;
    for (let j = 0; j < 22 - Math.abs(i - 2) * 3; j++) { const nx = x + Math.sin(a - j * 0.35 + i) * (1 + j * 0.09); b.line(px, py, nx, 12 + j, P.tent[(j >> 1) & 1]); px = nx; py = 12 + j; }
  }
  b.part(P.out, t => t.limb([[12, 13, 2.4], [13 + q, 20, 1.8], [12 - q, 25, 1]], P.bell, { dith: 1 }));
  b.part(P.out, t => t.limb([[16, 13, 2.2], [15 - q, 19, 1.6], [16 + q, 23, 1]], P.bell, { dith: 1, bias: -0.1 }));
  b.part(P.out, t => { t.ellipse(14, 10, rx, ry, P.bell, { dith: 0.9 }); for (let y = 13; y < 20; y++) for (let x = 0; x < 28; x++) if (y > 13 + ((x >> 1) & 1)) t.set(x, y, 0); });
  b.ellipse(14, 9.5, 3, 2.4, P.core[0]); b.ellipse(13.5, 9, 1.7, 1.4, P.core[1]); b.set(9, 5, P.bell[3]); b.set(10, 4, P.bell[3]);
  return bake(b, P, 14, 13);
}

function mine(f) {
  const b = new PixBuf(28, 28), P = P_MINE;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; b.part(P.out, t => t.limb([[14 + Math.cos(a) * 7, 14 + Math.sin(a) * 7, 1.7], [14 + Math.cos(a) * 11.5, 14 + Math.sin(a) * 11.5, 1.3]], P.iron)); }
  b.part(P.out, t => t.ellipse(14, 14, 8.6, 8.6, P.iron, { tex: (x, y) => (y === 14 ? -0.3 : 0) }));
  b.set(10, 18, P.rust[0]); b.set(11, 18, P.rust[1]); b.set(17, 9, P.rust[0]); b.set(18, 18, P.rust[1]); b.set(18, 19, P.rust[0]);
  b.part(P.out, t => t.ellipse(14, 11.5, 2.6, 2.6, f ? P.lamp[1] : P.lamp[0]));
  if (f) b.set(13, 11, P.lamp[2]);
  return bake(b, P);
}
/** Lone thrown spear, for the projectile. */
function thrownSpear() {
  const b = new PixBuf(28, 5); spear(b, P_SPEAR, 6, 2, 20); return bake(b, P_SPEAR, 12, 2);
}

export function buildEnemies() {
  const mk = (fn, n) => Array.from({ length: n }, (_, i) => fn(i));
  return {
    swimmer: mk(swimmer, 4), spearman: mk(spearman, 6), charger: mk(charger, 8), priest: mk(priest, 6),
    diver: mk(diver, 4), angler: mk(angler, 6), jelly: mk(jelly, 6), mine: mk(mine, 2), spear: thrownSpear(),
  };
}
