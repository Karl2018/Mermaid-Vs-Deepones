// Original 5x7 pixel typeface plus a large bevelled logo renderer.
import { PixBuf, makePal } from './pixel.js';

const SHEETS = [
  ['ABCDEFGHIJKL', `
.###. ####. .#### ####. ##### ##### .#### #...# ##### ..### #...# #....
#...# #...# #.... #...# #.... #.... #.... #...# ..#.. ...#. #..#. #....
#...# #...# #.... #...# #.... #.... #.... #...# ..#.. ...#. #.#.. #....
##### ####. #.... #...# ####. ####. #..## ##### ..#.. ...#. ##... #....
#...# #...# #.... #...# #.... #.... #...# #...# ..#.. ...#. #.#.. #....
#...# #...# #.... #...# #.... #.... #...# #...# ..#.. #..#. #..#. #....
#...# ####. .#### ####. ##### #.... .###. #...# ##### .##.. #...# #####`],
  ['MNOPQRSTUVWX', `
#...# #...# .###. ####. .###. ####. .#### ##### #...# #...# #...# #...#
##.## ##..# #...# #...# #...# #...# #.... ..#.. #...# #...# #...# #...#
#.#.# #.#.# #...# #...# #...# #...# #.... ..#.. #...# #...# #...# .#.#.
#.#.# #.#.# #...# ####. #...# ####. .###. ..#.. #...# #...# #.#.# ..#..
#...# #..## #...# #.... #.#.# #.#.. ....# ..#.. #...# #...# #.#.# .#.#.
#...# #...# #...# #.... #..#. #..#. ....# ..#.. #...# .#.#. ##.## #...#
#...# #...# .###. #.... .##.# #...# ####. ..#.. .###. ..#.. #...# #...#`],
  ['YZ0123456789', `
#...# ##### .###. ..#.. .###. ####. #..#. ##### .###. ##### .###. .###.
#...# ....# #..## .##.. #...# ....# #..#. #.... #.... ....# #...# #...#
.#.#. ...#. #.#.# ..#.. ....# ....# #..#. ####. #.... ...#. #...# #...#
..#.. ..#.. #.#.# ..#.. ..##. .###. ##### ....# ####. ...#. .###. .####
..#.. .#... #.#.# ..#.. .#... ....# ...#. ....# #...# ..#.. #...# ....#
..#.. #.... ##..# ..#.. #.... ....# ...#. #...# #...# ..#.. #...# ....#
..#.. ##### .###. ##### ##### ####. ...#. .###. .###. ..#.. .###. .###.`],
  [".,!?:'-+/()x", `
..... ..... ..#.. .###. ..... ..#.. ..... ..... ....# ...#. .#... .....
..... ..... ..#.. #...# ..#.. ..#.. ..... ..#.. ....# ..#.. ..#.. .....
..... ..... ..#.. ....# ..... .#... ..... ..#.. ...#. .#... ...#. #...#
..... ..... ..#.. ...#. ..... ..... .###. ##### ..#.. .#... ...#. .#.#.
..... ..... ..... ..#.. ..... ..... ..... ..#.. .#... .#... ...#. ..#..
..... ..#.. ..... ..... ..#.. ..... ..... ..#.. #.... ..#.. ..#.. .#.#.
..#.. .#... ..#.. ..#.. ..... ..... ..... ..... #.... ...#. .#... #...#`],
  ['%<>*=_"#&~[]', `
##..# ...#. .#... ..... ..... ..... .#.#. .#.#. .##.. ..... .###. .###.
##..# ..#.. ..#.. ..#.. ..... ..... .#.#. .#.#. #..#. ..... .#... ...#.
...#. .#... ...#. #.#.# ##### ..... ..... ##### #.#.. .#... .#... ...#.
..#.. #.... ....# .###. ..... ..... ..... .#.#. .#... #.#.# .#... ...#.
.#... .#... ...#. #.#.# ##### ..... ..... ##### #.#.# ...#. .#... ...#.
#..## ..#.. ..#.. ..#.. ..... ..... ..... .#.#. #..#. ..... .#... ...#.
#..## ...#. .#... ..... ..... ##### ..... .#.#. .##.# ..... .###. .###.`],
];
const GLYPH = {};
for (const [chars, art] of SHEETS) {
  const rows = art.trim().split('\n').map(r => r.split(' '));
  [...chars].forEach((ch, i) => { GLYPH[ch] = rows.map(r => r[i]); });
}
const LOGO_D = ['####.', '.#..#', '.#..#', '.#..#', '.#..#', '.#..#', '####.']; // serifs keep a rounded D from reading as O
const NARROW = { '.': [2, 1], ',': [1, 2], '!': [2, 1], ':': [2, 1], "'": [1, 2], 'I': [0, 5], '1': [1, 4], ' ': [0, 3] };
const adv = ch => (NARROW[ch] ? NARROW[ch][1] : 5) + 1;
const norm = s => String(s).toUpperCase().replace(/×/g, 'x').replace(/X(?=\d)/g, 'x');

const atlases = new Map();
function atlas(color) {
  let a = atlases.get(color);
  if (a) return a;
  const keys = Object.keys(GLYPH), P = makePal({ s: '#060812', f: color });
  const b = new PixBuf(keys.length * 8, 9);
  a = { map: {} };
  keys.forEach((ch, i) => {
    a.map[ch] = i * 8;
    const n = NARROW[ch] ? NARROW[ch][0] : 0;
    b.part(P.s, t => t.stamp(GLYPH[ch].map(r => r.slice(n)), i * 8 + 1, 1, { '#': P.f }));
  });
  a.c = b.toCanvas(P);
  atlases.set(color, a);
  return a;
}
export function textWidth(s) { let w = 0; for (const ch of norm(s)) w += adv(ch); return w - 1; }

/** Draw outlined text. align: 0 left, 0.5 centre, 1 right. */
export function text(g, s, x, y, color = '#ffffff', align = 0) {
  s = norm(s);
  const a = atlas(color);
  x = Math.round(x - (align ? textWidth(s) * align : 0)); y = Math.round(y);
  for (const ch of s) {
    const sx = a.map[ch];
    if (sx !== undefined) g.drawImage(a.c, sx, 0, 7, 9, x - 1, y - 1, 7, 9);
    x += adv(ch);
  }
}
/** Word wrap to a pixel width. */
export function wrap(s, w) {
  const out = []; let line = '';
  for (const word of s.split(' ')) {
    const t = line ? line + ' ' + word : word;
    if (textWidth(t) > w && line) { out.push(line); line = word; } else line = t;
  }
  out.push(line);
  return out;
}

/** Scale2x: doubles pixel art while keeping diagonal edges clean. */
function scale2x(src, w, h) {
  const g = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[y * w + x]), o = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = g(x, y), a = g(x, y - 1), b = g(x + 1, y), c = g(x - 1, y), d = g(x, y + 1), i = (y * 2) * (w * 2) + x * 2;
    o[i] = c === a && c !== d && a !== b ? a : p; o[i + 1] = a === b && a !== c && b !== d ? b : p;
    o[i + w * 2] = d === c && d !== b && c !== a ? c : p; o[i + w * 2 + 1] = b === d && b !== a && d !== c ? d : p;
  }
  return o;
}
/** Chunky logo lettering: enlarged glyphs, bevel, gradient ramp and heavy outline. */
export function logo(s, ramp, k = 2, outline = '#12061e', edge = '#ffffff') {
  s = norm(s);
  const w = textWidth(s) + 2, h = 9;
  let d = new Uint8Array(w * h), x = 1, W = w, H = h;
  for (const ch of s) {
    const n = NARROW[ch] ? NARROW[ch][0] : 0;
    if (GLYPH[ch]) (ch === 'D' ? LOGO_D : GLYPH[ch]).forEach((r, j) => [...r.slice(n)].forEach((c, i) => { if (c === '#') d[(j + 1) * w + x + i] = 1; }));
    x += adv(ch);
  }
  for (let i = 1; i < k; i *= 2) { d = scale2x(d, W, H); W *= 2; H *= 2; }
  const P = makePal({ o: outline, sh: '#05030c', r: ramp, e: edge }), b = new PixBuf(W + 4, H + 5);
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (d[y * W + i]) {
    const top = !d[(y - 1) * W + i], bot = !d[(y + 1) * W + i];
    if (top) b.set(i + 2, y + 2, P.e); else b.shade(i + 2, y + 2, P.r, bot ? 0 : 1 - (y - k) / (7 * k), 0.8);
  }
  b.outline(P.o); b.outline(P.o);
  const sh = new PixBuf(b.w + 1, b.h + 2);
  for (let y = 0; y < b.h; y++) for (let i = 0; i < b.w; i++) if (b.get(i, y)) { sh.set(i, y + 1, P.sh); sh.set(i + 1, y + 2, P.sh); }
  sh.blit(b, 0, 0);
  return sh.toCanvas(P);
}

