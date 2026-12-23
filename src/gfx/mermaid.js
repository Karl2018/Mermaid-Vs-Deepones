// The mermaid heroine: copper-red hair, sun-gold tail, teal armour and a gilded trident.
import { PixBuf, makePal, bake } from './pixel.js';

export const MER = {
  out: '#1a0c26',
  skin: ['#7a3b34', '#b5624a', '#e39a6c', '#ffd0a0'],
  hair: ['#4e0818', '#96101f', '#d42428', '#ff6a50'],
  tail: ['#8a2a1c', '#d2571e', '#f79a2b', '#ffe07a'],
  fin: ['#a8323a', '#ee6a4a', '#ffb765', '#fff0b0'],
  arm: ['#0c5a63', '#1fa39a', '#7af0d0'],
  gold: ['#8a5a1e', '#e0a838', '#fff2a8'],
  white: '#ffffff', eye: '#2a1450', lip: '#c8405a', glow: '#8ffcff',
};
const P = makePal(MER);
export const MUZZLE = { x: 26, y: 1 };   // trident tip relative to the anchor
const W = 62, H = 44, AX = 29, AY = 22;
const OX = 4, OY = 2; // room for the fluke at full swing

function trident(b, hx, hy, ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const at = (u, v) => [hx + c * u - s * v, hy + s * u + c * v];
  b.part(P.out, t => {
    const L = (u0, v0, u1, v1, col) => t.line(...at(u0, v0), ...at(u1, v1), col);
    L(-15, 0, 10, 0, P.gold[1]);
    L(10, -4, 10, 4, P.gold[1]);
    L(10, -4, 14, -4, P.gold[2]); L(10, 4, 14, 4, P.gold[1]); L(10, 0, 16, 0, P.gold[2]);
    t.set(...at(-15, 0).map(Math.round), P.gold[2]);
    t.set(...at(8, 0).map(Math.round), P.glow);
  });
}

/** phase: tail cycle 0..1. o: { ang body tilt, arm: 0 hold /1 thrust, face, noTrident, limp } */
export function mermaidBuf(phase, o = {}) {
  const b = new PixBuf(W, H);
  const { tilt = 0, thrust = 0, face = 'calm', noTrident = false, limp = 0, tri = 0 } = o;
  const w = phase * Math.PI * 2;
  const bob = Math.sin(w) * 0.8;
  const hip = [23 + OX, 22 + OY + bob * 0.5], neck = [31 + OX - limp * 2, 15 + OY + tilt - bob * 0.3], head = [34 + OX - limp * 3, 10 + OY + tilt * 1.4 - bob * 0.3];

  // Far arm, reaching along the shaft
  const hand = [39 + OX + thrust * 3 - limp * 6, 20 + OY + tilt + limp * 5];
  b.part(P.out, t => t.limb([[neck[0] + 1, neck[1] + 1.5, 1.8], [hand[0] - 4, hand[1] - 1.5, 1.4], [hand[0] + 1, hand[1] - 0.2, 1.6]], P.skin, { bias: -0.2 }));
  if (!noTrident && !limp) trident(b, hand[0] - 1 + thrust, 21 + OY + tilt * 0.6, tri);

  // Hair behind the body: three flowing locks
  for (let k = 0; k < 3; k++) b.part(k === 1 ? 0 : P.out, t => {
    const pts = [];
    for (let i = 0; i <= 6; i++) pts.push([head[0] - 1 - i * 2.9, head[1] - 1 + k * 2.4 + Math.sin(w - i * 0.8 - k * 0.7) * i * 0.42 - i * 0.35 + limp * i * -0.5, 3.6 - i * 0.48]);
    t.limb(pts, P.hair, { bias: k === 0 ? 0.08 : -0.1, dith: 0.7 });
  });

  // Tail: a travelling wave that grows toward the fluke
  const tp = [];
  for (let i = 0; i <= 8; i++) {
    const k = i / 8;
    tp.push([hip[0] + 1.5 - i * 2.05, hip[1] + Math.sin(w - i * 0.62) * k * 5 + k * 1.5 + limp * k * 6, 4.4 - k * 3.0]);
  }
  const e = tp[8], e2 = tp[6], dir = Math.atan2(e[1] - e2[1], e[0] - e2[0]) + Math.cos(w - 5.4) * 0.35;
  const pt = (r, a) => [e[0] + Math.cos(dir + a) * r, e[1] + Math.sin(dir + a) * r];
  b.part(P.out, t => {
    const f = (x, y) => 0.95 - Math.hypot(x - e[0], y - e[1]) / 13 + (((x + y * 2) & 3) === 0 ? -0.22 : 0);
    t.poly([pt(-2, 0), pt(5, 0.95), pt(10.5, 0.8), pt(6, 0.25), pt(3.5, 0)], P.fin, f);
    t.poly([pt(-2, 0), pt(5, -0.95), pt(10.5, -0.8), pt(6, -0.25), pt(3.5, 0)], P.fin, f);
  });
  b.part(P.out, t => {
    const m = tp[3];
    t.poly([[m[0] + 3, m[1] + 2], [m[0] - 3, m[1] + 7], [m[0] - 3, m[1] + 1]], P.fin, () => 0.55); // pelvic fin
  });
  b.part(P.out, t => t.limb(tp, P.tail, { dith: 0.4, tex: (x, y) => (((x + (y & 1) * 2) % 4 === 0) ? -0.16 : (y & 1) ? 0.05 : 0) }));

  // Torso, belt and shell armour
  b.part(P.out, t => {
    t.limb([[hip[0] + 1, hip[1] - 0.5, 3.7], [(hip[0] + neck[0]) / 2, (hip[1] + neck[1]) / 2, 2.9], [neck[0] - 1, neck[1] + 1.5, 3.5]], P.arm, { dith: 0.6 });
    t.ellipse(neck[0] + 0.5, neck[1] + 0.2, 3, 1.8, P.skin);
    t.line(hip[0] + 5, hip[1] - 5, neck[0] + 1, neck[1] + 4, P.gold[1]);
    for (let i = -3; i <= 3; i++) t.set(hip[0] + 3.2 + i * 0.35, hip[1] - 1 + i, i & 1 ? P.gold[2] : P.gold[1]);
  });
  // Head
  b.part(P.out, t => {
    t.limb([[neck[0], neck[1] + 1, 1.7], [head[0], head[1], 1.7]], P.skin, { bias: -0.2 });
    t.ellipse(head[0], head[1], 4.6, 4.7, P.skin, { bias: 0.1, dith: 0.3 });
  });
  const hx = Math.round(head[0]), hy = Math.round(head[1]);
  b.part(0, t => { // fringe and crown
    t.ellipse(head[0] - 1.4, head[1] - 3, 4.6, 2.7, P.hair, { bias: 0.12 });
    t.ellipse(head[0] - 3.2, head[1] - 0.4, 2.5, 4.2, P.hair);
  });
  for (const [x, y] of [[-3, -5], [-1, -6], [1, -5]]) b.set(hx + x, hy + y, P.gold[2]);
  for (const x of [-3, -2, -1, 0, 1, 2]) b.set(hx + x, hy - 4, P.gold[1]);
  if (face === 'hurt') { b.set(hx + 1, hy - 1, P.eye); b.set(hx + 2, hy, P.eye); b.set(hx + 3, hy - 1, P.eye); b.set(hx + 2, hy + 3, P.lip); b.set(hx + 3, hy + 3, P.lip); }
  else if (face === 'shut') { b.set(hx + 1, hy, P.eye); b.set(hx + 2, hy, P.eye); b.set(hx + 3, hy, P.eye); }
  else {
    b.set(hx + 1, hy - 1, P.white); b.set(hx + 1, hy, P.white);
    b.set(hx + 2, hy - 1, P.eye); b.set(hx + 2, hy, P.eye); b.set(hx + 1, hy - 2, P.out); b.set(hx + 2, hy - 2, P.out);
    b.set(hx + 3, hy + 2, P.lip); if (face === 'fire') b.set(hx + 2, hy + 3, P.lip);
  }
  // Near arm over the torso, gripping the shaft
  b.part(P.out, t => t.limb([[neck[0] - 1.5, neck[1] + 2, 2.1], [neck[0] + 0.5 - limp * 4, neck[1] + 6 + limp, 1.7], [hand[0] - 6 + thrust * 2 - limp * 3, hand[1] + 1.3 + limp, 1.7]], P.skin));
  b.set(neck[0] - 1, neck[1] + 5, P.gold[2]); b.set(neck[0], neck[1] + 5, P.gold[1]);
  return b;
}

export function buildMermaid() {
  const N = 6, mk = o => Array.from({ length: N }, (_, i) => bake(mermaidBuf(i / N, o), P, AX, AY));
  const single = (ph, o) => bake(mermaidBuf(ph, o), P, AX, AY);
  return {
    swim: mk({}), swimBare: mk({ noTrident: true }),
    up: mk({ tilt: -1.5 }), down: mk({ tilt: 1.5 }),
    fire: mk({ thrust: 1, face: 'fire' }),
    hurt: [0, 0.33].map(p => single(p, { tilt: 2, face: 'hurt', tri: 0.35 })),
    death: [0, 0.15, 0.3, 0.45, 0.6].map((p, i) => single(p, { limp: (i + 1) / 5, tilt: i * 0.6, face: i < 2 ? 'hurt' : 'shut', noTrident: true })),
    pal: P,
  };
}
export { P as merPal };
