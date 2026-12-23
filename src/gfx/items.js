// Projectiles, pick-ups, HUD icons and small effects, authored as ASCII pixel grids.
import { PixBuf, makePal, bake, fromAscii } from './pixel.js';

const P = makePal({
  out: '#120a24', w: '#ffffff', c1: '#0f6a8a', c2: '#35c6e8', c3: '#b8fbff',
  y1: '#a85a18', y2: '#f0a830', y3: '#fff0a0', r1: '#7a1430', r2: '#e03a4a', r3: '#ff9a94',
  g1: '#1c6a30', g2: '#5cc848', g3: '#d8ff90', p1: '#4a1a7a', p2: '#a044d8', p3: '#f0a8ff',
  b1: '#23407a', b2: '#4a86d8', b3: '#b0dcff', s1: '#4a4a5c', s2: '#8a90a4', s3: '#d8e0ec', k: '#241424',
  o1: '#8a3018', o2: '#f0742c', o3: '#ffd080',
});
const M = {
  '#': P.out, W: P.w, a: P.c1, b: P.c2, c: P.c3, d: P.y1, e: P.y2, f: P.y3, r: P.r1, s: P.r2, t: P.r3,
  g: P.g1, h: P.g2, i: P.g3, p: P.p1, q: P.p2, v: P.p3, l: P.b1, m: P.b2, n: P.b3, x: P.s1, y: P.s2, z: P.s3, k: P.k, 1: P.o1, 2: P.o2, 3: P.o3,
};
const S = (rows, o = true) => fromAscii(rows.trim().split('\n').map(r => r.trim()), P, M, o ? P.out : 0);

const A = {
  bolt: ['...abbbc....\n.abbcccWWc..\nabbcWWWWWWWc\n.abbcccWWc..\n...abbbc....', '....abbc....\n..abbccWWc..\nabbcWWWWWWWc\n..abbccWWc..\n....abbc....'],
  zap: ['..e...e.....\n.fff.effff..\nefWWfWWWWWWf\n.ffe.ffff...\n....e..e....', '....e...e...\n..ffe.ffff..\nfWWfWWWWWWff\n.efff.efff..\n..e....e....'],
  star: ['...s...\n..sts..\n.stWts.\nstWWWts\n.stWts.\n..sts..\n...s...', '.......\n.s.s.s.\n..tWt..\n.sWWWs.\n..tWt..\n.s.s.s.\n.......'],
  orb: ['..ss..\n.sttr.\nstWtsr\nsttssr\n.ssrr.\n..rr..', '..tt..\n.tWts.\ntWWtss\nttttss\n.tsss.\n..ss..'],
  slime: ['..hh...\n.hiih..\nhiWihg.\nhiihhgg\nghhhgg.\n.gggg..', '.......\n.hhhh..\nhiWiihh\nhiihhgg\n.ghhggg\n..ggg..'],
  curse: ['...qq....\n.qvvvqq..\n.vWvvqqp.\nqvv#v#qp.\nqvv#v#qp.\n.qvvvvqp.\n..q#q#p..\n...ppp...', '....qq...\n..qqvvq..\n.qvWvvqp.\nqvv#v#qp.\nqvv#v#qp.\npqvvvvq..\n.p#q#q...\n..ppp....'],
  blast: ['....bbbb....\n..bbccccbb..\n.bcccWWccbb.\n.bcWWWWWccb.\nbccWWWWWWcba\nbccWWWWWccba\nbcccWWWcccba\n.bccccccbba.\n.bbccccbbaa.\n..abbbbbaa..\n....aaaa....', '....bbbb....\n..bccccccb..\n.bccWWWWccb.\n.ccWWWWWWcb.\nbcWWWWWWWccb\nbcWWWWWWWcba\nbccWWWWWccba\n.bccWWWccba.\n.abccccbbba.\n..aabbbbaa..\n....aaaa....'],
  shard: ['..yz..\n.yzzy.\nyzzyyx\nyzyyxx\n.yyxx.\n..xx..', '.yyy..\nyzzyx.\nyzyyyx\n.yyyxx\n.xyxx.\n..x...'],
  pearl: ['.nnn.\nnWWnm\nnWnmm\nnnmml\n.mll.', '.nnn.\nnWWnm\nnWnmm\nnnmml\n.mll.'],
};
const ICON = { // 12x12 power-up emblems
  prong: '..f..f..f...\n..e..f..e...\n..e..e..e...\n..ee.e.ee...\n...eeeee....\n.....e......\n.....d......\n.....e......\n.....d......\n.....e......\n.....d......',
  lightning: '......ff....\n.....ff.....\n....ff......\n...fff......\n..ffffff....\n....fff.....\n...fff......\n...ff.......\n..ff........\n..f.........\n.f..........',
  seahorse: '...22......\n..2332.....\n22WW#32....\n2.2332.....\n...2332....\n....2332...\n....2332...\n....2321...\n...2321....\n.1.232.....\n.12221.....',
  shield: '...nnnn....\n.nnWWWnnm..\n.nWWWnnnm..\nnWWnnnnnmm.\nnWnnnnnnmm.\nnnnnnnnmmm.\nnnnnnnmmml.\n.nnnnmmml..\n.mmmmmmll..\n...llll....',
  swift: 'cc...cc.....\nbcc..bcc....\n.bcc..bcc...\n..bcc..bcc..\n...bcc..bcc.\n...bcc..bcc.\n..bcc..bcc..\n.bcc..bcc...\nbcc..bcc....\ncc...cc.....',
  heart: '.sss...sss.\nsttss.sssss\ntWtsssssssr\ntttsssssssr\nsssssssssrr\n.sssssssrr.\n..sssssrr..\n...sssrr...\n....srr....\n.....r.....',
  bomb: '......cc...\n...bb..cc..\n.bbccbb.cc.\nbccWWccb.c.\nbcWWcccba..\nbccccccba..\nbbcccccba..\n.bbccbba...\n..aabaa....',
};
const HUD = {
  heart: '.ss.ss.\nstsssss\nttssssr\nsssssrr\n.sssrr.\n..srr..\n...r...', heartOff: '.xx.xx.\nxkkxkkx\nxkkkkkx\nxkkkkkx\n.xkkkx.\n..xkx..\n...x...',
  life: '..vvv..\n.vffff.\nvqqq322\nqq33#3.\nq.333..\n..bb...\n.ee....', bomb: '..bbb..\n.bcWcb.\nbcWccba\nbcccbba\nbbcbbaa\n.bbbaa.\n..aaa..',
  prong: 'f.f.f..\ne.e.e..\neeeee..\n..e....\n..d....\n..e....\n..d....', lightning: '...ff..\n..ff...\n.ffff..\n...ff..\n..ff...\n.ff....\n.f.....',
  seahorse: '.222...\n2W32...\n..232..\n...32..\n..232..\n.232...\n..22...', shield: '.nnnn..\nnWWnnm.\nnWnnnm.\nnnnnmm.\n.nmml..\n..ll...', swift: 'c..c...\nbc.bc..\n.bc.bc.\n..bc.bc\n.bc.bc.\nbc.bc..\nb..b...',
};
const HORSE = ['..2222....\n.233332...\n223#W332..\n2..23332..\n...e2332..\n..e233332.\n..e233332.\n...23332..\n...2332...\n..2332....\n..232..2..\n..2322.2..\n...22222..', '..2222....\n.233332...\n223#W332..\n2..23332..\n...e2332..\n...e33332.\n...e33332.\n...23332..\n...2332...\n...2332...\n...232.2..\n...23222..\n....222...'];

function bubble(f) { // carrier bubble with a travelling glint
  const b = new PixBuf(22, 22), a = f * 0.35;
  for (let y = 0; y < 22; y++) for (let x = 0; x < 22; x++) {
    const d = Math.hypot(x - 10.5, y - 10.5);
    if (d < 10.4 && d >= 9.3) b.set(x, y, P.c3); else if (d < 9.3 && d >= 8.2 && ((x + y) & 1)) b.set(x, y, P.c2);
  }
  for (const [r, t, c] of [[7, 3.9, P.w], [7, 4.1, P.w], [7, 4.3, P.c3], [6, 4.05, P.w], [7, 0.8, P.c2], [7, 1, P.c2]]) b.set(10.5 + Math.cos(t + Math.sin(a) * 0.3) * r, 10.5 + Math.sin(t + Math.sin(a) * 0.3) * r, c);
  return bake(b, P);
}
function boom(f) { // 7-frame explosion: white core, fire ramp, breaking into smoke rings
  const b = new PixBuf(36, 36), k = f / 6, R = 5 + k * 12;
  const cols = [P.w, P.y3, P.y2, P.o2, P.r2, P.r1];
  for (let y = 0; y < 36; y++) for (let x = 0; x < 36; x++) {
    const dx = x - 17.5, dy = y - 17.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const rim = R * (0.86 + 0.14 * Math.sin(a * 5 + f) + 0.08 * Math.sin(a * 11 - f * 2)), hole = k > 0.35 ? (k - 0.35) * 1.5 * rim : 0;
    if (d > rim || d < hole) continue;
    if (k > 0.6 && ((x * 7 + y * 13 + f * 5) % 10) / 10 < (k - 0.6) * 1.9) continue;
    const q = (d - hole) / (rim - hole + 0.1);
    b.set(x, y, cols[Math.min(5, Math.floor(q * 3.2 + k * 3.4))]);
  }
  return bake(b, P);
}
function thrown(f) { // spinning energy round the charged trident
  const b = new PixBuf(44, 17);
  b.part(P.out, t => { t.line(4, 8, 30, 8, P.y2); t.line(4, 7, 28, 7, P.y3); t.line(30, 3, 30, 13, P.y2); t.line(30, 3, 37, 3, P.y3); t.line(30, 13, 37, 13, P.y2); t.line(30, 8, 40, 8, P.y3); t.line(31, 4, 36, 4, P.y2); t.line(31, 12, 36, 12, P.y3); });
  for (let i = 0; i < 40; i++) { const y = 8 + Math.sin(i * 0.45 + f * 1.57) * (5 - i * 0.09); b.set(i, Math.round(y), i & 1 ? P.c3 : P.c2); }
  return bake(b, P, 24, 8);
}

export function buildItems() {
  const o = { icon: {}, hud: {}, P };
  for (const k in A) o[k] = A[k].map(r => S(r));
  for (const k in ICON) o.icon[k] = S(ICON[k]);
  for (const k in HUD) o.hud[k] = S(HUD[k]);
  o.horse = HORSE.map(r => S(r));
  o.bubble = [0, 1, 2, 3, 4, 5, 6, 7].map(bubble);
  o.boom = [0, 1, 2, 3, 4, 5, 6].map(boom);
  o.thrown = [0, 1, 2, 3].map(thrown);
  o.debris = [0, 1, 2].map(i => { // falling masonry
    const R = 6 + i * 2.2, b = new PixBuf(24, 24), Q = makePal({ out: '#080a16', r: ['#20283c', '#3a4660', '#5e7088', '#9ab0b8'], g: '#4af0b8' });
    const pts = []; for (let a = 0; a < 7; a++) { const t = a / 7 * 6.283 + i, r = R * (0.8 + 0.25 * Math.sin(a * 2.7 + i * 2)); pts.push([12 + Math.cos(t) * r, 12 + Math.sin(t) * r]); }
    b.part(Q.out, t => t.poly(pts, Q.r, (x, y) => 0.95 - (x + y - 24 + 2 * R) / (4 * R) + ((x * 5 + y * 3) % 7 === 0 ? -0.25 : 0)));
    b.line(9, 10, 12, 13, Q.g); b.line(12, 13, 10, 15, Q.g);
    return bake(b, Q);
  });
  return o;
}
