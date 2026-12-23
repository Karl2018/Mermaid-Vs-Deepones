// Large cutscene art: the mermaid's portrait and the sunrise panorama.
import { PixBuf, makePal, mix, bayer, bake } from './pixel.js';
import { MER } from './mermaid.js';

const P = makePal({ ...MER, skin: ['#6a3030', '#9c5042', '#cc7a58', '#f0a878', '#ffd8ac'], hair: ['#34104e', '#5c2088', '#8a34b4', '#c04fd6', '#f088f0', '#ffc4ff'], blush: '#e88070', lash: '#1a0c26', iris: ['#0c5a63', '#1fa39a', '#7af0d0'] });

/** Bust in profile, looking right, trident over her shoulder. */
export function portrait() {
  const b = new PixBuf(150, 150);
  const lock = (pts, bias, out = P.out) => b.part(out, t => t.limb(pts, P.hair, { bias: bias - 0.12, dith: 0.9, tex: (x, y, a, q) => Math.sin(q * 9 + a * 0.6) * 0.09 }));
  // far hair
  lock([[70, 34, 22], [44, 48, 20], [22, 70, 14], [8, 96, 8], [2, 118, 2]], -0.16);
  lock([[62, 50, 20], [44, 76, 17], [30, 104, 12], [14, 130, 4]], -0.08);
  // trident behind the shoulder
  b.part(P.out, t => { t.limb([[122, 30, 2.4], [96, 150, 2.4]], P.gold); });
  b.part(P.out, t => { t.limb([[106, 28, 2.6], [122, 33, 3], [139, 36, 2.6]], P.gold); for (const [x0, y0, x1, y1] of [[106, 28, 111, 5], [122, 32, 128, 2], [139, 36, 144, 13]]) t.limb([[x0, y0, 2.4], [x1, y1, 0.8]], P.gold, { bias: 0.1 }); });
  for (const [x, y] of [[111, 8], [128, 5], [144, 16]]) b.part(P.out, t => t.poly([[x - 4, y + 3], [x + 1, y - 5], [x + 4, y + 4]], P.gold, () => 0.8));
  b.part(P.out, t => t.ellipse(122, 33, 4, 4.4, P.glow)); b.set(121, 31, P.white); b.set(120, 32, P.white);
  // torso and armour
  b.part(P.out, t => t.limb([[40, 128, 15], [64, 122, 17], [86, 127, 14]], P.skin, { dith: 0.7 }));
  b.part(P.out, t => t.limb([[66, 88, 9], [64, 108, 10]], P.skin, { bias: -0.16 }));
  b.part(P.out, t => t.limb([[64, 142, 27], [64, 170, 26]], P.arm, { dith: 0.7, tex: (x, y) => { const row = Math.floor(y / 6), u = ((x + (row & 1) * 5) % 10) - 4.5, r = Math.hypot(u, y - row * 6); return r > 4.2 && r < 5.4 ? -0.3 : 0; } }));
  b.part(P.out, t => t.limb([[40, 128, 3], [64, 137, 3], [89, 127, 3]], P.gold)); // breastplate rim
  b.part(P.out, t => { for (let i = 0; i < 11; i++) t.ellipse(46 + i * 4, 113 + Math.sin(i / 10 * Math.PI) * 9, 2.4, 2.4, P.gold, { bias: 0.1 }); }); b.part(P.out, t => t.ellipse(66, 126, 3.6, 4.4, P.glow));
  // face in three-quarter profile
  b.part(P.out, t => {
    t.ellipse(72, 54, 25, 27, P.skin, { dith: 0.6, bias: 0.06 });
    t.poly([[84, 60], [96, 66], [98, 72], [92, 83], [80, 89], [66, 84], [58, 72]], P.skin, (x, y) => 0.86 - (y - 58) / 60 - Math.max(0, 74 - x) / 60, 0.6);
    t.poly([[94, 53], [101, 65], [99, 68], [93, 68]], P.skin, () => 0.9);
  });
  b.line(97, 67, 100, 66, P.skin[1]); b.line(94, 69, 97, 68, P.skin[2]);
  b.part(0, t => { t.poly([[88, 75], [94, 73], [97, 74], [95, 76]], P.lip); t.poly([[88, 76], [95, 77], [92, 80], [88, 78]], P.blush); }); b.line(87, 75, 96, 75, P.hair[0]);
  for (let y = 64; y < 71; y++) for (let x = 72; x < 82; x++) if (Math.hypot((x - 77) / 5, (y - 67) / 3.4) < 1 && (x + y) & 1) b.set(x, y, P.blush);
  // eye
  b.ellipse(83, 57, 6.4, 5.4, P.white); b.ellipse(85.5, 57, 3.8, 5, P.iris, { bias: 0 }); b.ellipse(86, 57, 1.8, 3.2, P.lash); b.set(84, 54, P.white); b.set(85, 54, P.white); b.set(84, 55, P.white); b.set(87, 60, P.arm[2]);
  for (let i = 0; i < 14; i++) { const x = 76 + i, y = 53 - Math.sin((i + 1) / 15 * Math.PI) * 2.6; b.set(x, y, P.lash); b.set(x, y + 1, P.lash); } b.line(76, 53, 73, 50, P.lash); b.line(77, 54, 73, 52, P.lash); b.line(78, 62, 88, 62, P.skin[1]);
  b.line(78, 45, 84, 42, P.hair[1]); b.line(84, 42, 91, 45, P.hair[1]); b.line(78, 46, 84, 43, P.hair[1]);
  // ear fin
  b.part(P.out, t => t.poly([[56, 58], [40, 46], [44, 56], [37, 60], [45, 64], [42, 72], [55, 68]], P.fin, (x, y) => 0.4 + (56 - x) / 34 + ((x + y) % 4 === 0 ? -0.2 : 0)));
  // near hair and fringe
  lock([[78, 27, 11], [60, 26, 16], [44, 38, 15], [33, 58, 13], [30, 82, 12], [34, 108, 9], [28, 134, 3]], 0.04);
  lock([[52, 32, 12], [45, 52, 8], [47, 76, 7], [54, 98, 6], [52, 118, 2]], 0.12);
  lock([[66, 26, 11], [82, 28, 9], [93, 36, 6], [97, 46, 2]], 0.1);
  // coral circlet
  b.part(P.out, t => t.limb([[50, 27, 2.6], [70, 34, 2.8], [92, 35, 2.4]], P.gold, { bias: 0.08 }));
  for (const [x, y, h] of [[60, 30, 9], [70, 32, 13], [80, 34, 10]]) b.part(P.out, t => t.limb([[x, y, 2.3], [x + 1, y - h, 1]], P.gold, { bias: 0.1 })); b.part(P.out, t => t.ellipse(71, 34, 3.4, 3.8, P.glow)); b.set(70, 33, P.white);
  return bake(b, P, 0, 0);
}
/** Dawn over a calm sea, 384x216. */
export function sunrise() {
  const sky = ['#2a2358', '#4a3478', '#7e4488', '#c0587e', '#f08068', '#ffb060', '#ffe08a'], sea = ['#16244e', '#22407a', '#3a68a0', '#7a8cb0', '#ffc890'];
  const Q = makePal({ sky, sea, sun: ['#ffd070', '#fff0b0', '#fffce0'], cl: ['#9a4a86', '#e07a80', '#ffc89a'], rock: ['#141430', '#26284c', '#44466e', '#8a6478'], w: '#fff4d0', lamp: '#ffe89a', out: '#0c0c22' });
  const b = new PixBuf(384, 216), hz = 128, sx = 250;
  for (let y = 0; y < hz; y++) for (let x = 0; x < 384; x++) b.shade(x, y, Q.sky, y / hz * 0.9 + Math.max(0, 0.34 - Math.hypot(x - sx, y - hz) / 260), 1.1);
  b.ellipse(sx, hz - 6, 26, 26, Q.sun, { bias: 0.25 });
  for (const [x, y, w] of [[60, 34, 50], [130, 52, 36], [320, 40, 48], [210, 26, 30], [352, 72, 34], [40, 80, 40], [170, 84, 28]]) for (let i = 0; i < 6; i++) b.ellipse(x + (i - 2.5) * w * 0.3, y + Math.sin(i * 2) * 3, w * 0.24, 4 + (i % 3) * 1.6, Q.cl, { bias: (y - 40) / 160, dith: 0.9 });
  for (let y = hz; y < 216; y++) for (let x = 0; x < 384; x++) { const d = (y - hz) / (216 - hz), glint = Math.abs(x - sx + Math.sin(y * 0.9) * 6) < 10 + d * 46 && (Math.sin(y * 1.7 + x * 0.09) > 0.15); b.shade(x, y, Q.sea, glint ? 0.95 - d * 0.1 : 0.62 - d * 0.55 + (Math.sin(y * (2.2 - d) + Math.sin(x * 0.05) * 1.5) > 0.75 ? 0.2 : 0), 0.9); }
  b.part(Q.out, t => t.poly([[318, 136], [330, 120], [346, 114], [366, 118], [384, 112], [384, 138]], Q.rock, (x, y) => 0.95 - (y - 110) / 30));
  b.part(Q.out, t => t.poly([[346, 116], [349, 72], [359, 72], [362, 116]], Q.rock, (x, y) => (Math.floor((y - 72) / 9) & 1 ? 0.95 : 0.45) - (x - 346) / 40)); b.part(Q.out, t => t.rect(349, 62, 10, 10, Q.lamp)); b.part(Q.out, t => t.poly([[347, 62], [354, 54], [361, 62]], Q.rock, () => 0.5));
  b.part(Q.out, t => t.poly([[0, 216], [0, 178], [22, 170], [60, 174], [104, 168], [140, 184], [170, 216]], Q.rock, (x, y) => 0.8 - (y - 168) / 52 + bayer(x >> 1, y >> 1) * 0.3));
  return b.toCanvas(Q);
}
export { mix };
