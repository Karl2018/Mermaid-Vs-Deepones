// Father Dagon: three phases, two articulated arms, a stolen monolith and a beating heart.
import { CFG, W, H } from '../config.js';
import { clamp, lerp, rand, TAU, ease } from '../core/util.js';
import { audio } from '../core/audio.js';
import { settings } from '../core/storage.js';
import { draw } from '../gfx/pixel.js';
import { HEART_AT } from '../gfx/dagon.js';

const C = CFG.boss.dagon, REST = { x: 214, y: 12 };
const NEAR = { x: 106, y: 84 }, FAR = { x: 40, y: 64 }, HEAD = { x: 80, y: 42 };
const DECK = [['swipe', 'blast', 'chop', 'summon'], ['slam', 'blast', 'sweep', 'debris'], ['spiral', 'swipe', 'whirl', 'rings', 'chop', 'curtain']];

export class Dagon {
  constructor(w) {
    this.id = 'dagon'; this.max = this.hp = C.hp * w.diff.boss; this.x = REST.x; this.y = 250; this.t = 0; this.st = 0; this.state = 'enter'; this.phase = 0;
    this.flash = 0; this.triCd = 0; this.vuln = false; this.dying = false; this.done = false; this.jaw = 0; this.headX = 0; this.headY = 0; this.jx = 0; this.deck = []; this.dark = 0;
    this.near = { x: 250, y: 300, tx: 0, ty: 0, k: 0.08, mode: 0 }; this.far = { x: 220, y: 300, tx: 0, ty: 0, k: 0.08, mode: 0 };
    this.waves = []; this.vortex = null; this.mono = null; this.danger = null; this.light = 0;
    this.idleHands();
  }
  go(s) { this.state = s; this.st = 0; }
  get heart() { return { x: this.x + HEART_AT.x, y: this.y + HEART_AT.y }; }
  get mouth() { return { x: this.x + this.headX + HEAD.x - 46, y: this.y + this.headY + HEAD.y + 20 }; }
  get rage() { return this.phase === 2; }
  idleHands() {
    const s = Math.sin(this.t * 0.035), n = this.near, f = this.far;
    n.tx = this.x + NEAR.x - 96 + s * 4; n.ty = this.y + NEAR.y + (this.mono ? 26 : 34) + s * 6; n.k = 0.09; n.mode = this.mono ? 1 : 0;
    f.tx = this.x + FAR.x - 46 - s * 4; f.ty = this.y + FAR.y - 44 + Math.cos(this.t * 0.03) * 7; f.k = 0.08; f.mode = 0;
  }
  next() { if (!this.deck.length) { this.deck = [...DECK[this.phase]]; if (this.deck[0] === this.lastAtk) this.deck.push(this.deck.shift()); } this.lastAtk = this.deck.shift(); return this.lastAtk; }

  damage(d, w) {
    if (!this.vuln || this.dying) return;
    this.hp -= d; this.flash = 4; const f = this.hp / this.max;
    if (this.hp <= 0) { this.hp = 0; this.dying = true; this.vuln = false; this.calm(w); this.go('die'); audio.stop(); audio.sfx('roar', 1.3); w.killAll(); w.slow(50); w.flash(1); w.shake(14); return; }
    if ((this.phase === 0 && f <= C.phase2) || (this.phase === 1 && f <= C.phase3)) { // hold at the threshold while the scene plays
      this.hp = this.max * (this.phase === 0 ? C.phase2 : C.phase3); this.vuln = false; this.calm(w); this.go(this.phase === 0 ? 'toPhase2' : 'toPhase3'); audio.sfx('roar'); w.shake(9);
    }
  }
  calm(w) { w.clearShots(true); w.fx.zones.clear(); this.waves = []; this.vortex = null; this.danger = null; this.deck = []; }
  bombHit(d, w) { this.damage(d, w); }
  hitTest(x, y, r) {
    const hx = this.x + this.headX + 68, hy = this.y + this.headY + 42;
    if (this.rage) {
      const h = this.heart; if (Math.hypot(x - h.x, y - h.y) < 17 + r) return { mult: C.heartMult };
      if (Math.abs(y - h.y) < 19 && x < h.x) return null; // the open chest lets shots through
    }
    const m = this.rage ? C.rageBodyMult : 1;
    if (((x - hx) / 48) ** 2 + ((y - hy) / 32) ** 2 < 1) return { mult: m, tink: this.rage };
    return x > this.x + 40 && y > this.y + 62 ? { mult: this.rage ? m : C.bodyMult, tink: this.rage } : null;
  }
  aimPoint() { return this.rage ? this.heart : { x: this.x + 60, y: this.y + 44 }; }
  touches(px, py, r) {
    if (px + r > this.x + 44 && py > this.y + 30) return true;
    const d = this.danger; // only a striking hand, inside its marked lane, can hurt
    if (d) {
      const h = d.hand; if (Math.hypot(px - h.x, py - h.y) < d.r + r) return true;
      if (d.lane && Math.abs(py - d.lane) < d.half - 3 && px > h.x) return true;
      if (d.box && Math.abs(px - d.box.x) < d.box.w + r && Math.abs(py - d.box.y) < d.box.h + r) return true;
    }
    for (const v of this.waves) if (Math.abs(px - v.x) < 8 + r && py + r > H - 12 - v.h) return true;
    return !!(this.vortex && this.vortex.k > 0.9 && Math.hypot(px - this.vortex.x, py - this.vortex.y) < 11 + r);
  }

  update(w) {
    this.t++; this.st++; if (this.flash > 0) this.flash--; if (this.triCd > 0) this.triCd--;
    this.jx = 0; const s = this.state;
    if (!this.dying && s !== 'enter') { this.y = REST.y + Math.sin(this.t * 0.03) * 2.5; this.headX = lerp(this.headX, 0, 0.1); this.headY = lerp(this.headY, Math.sin(this.t * 0.03 + 0.8) * 2, 0.1); this.jaw = lerp(this.jaw, 0, 0.12); }
    this[s](w);
    for (const h of [this.near, this.far]) { h.x = lerp(h.x, h.tx, h.k); h.y = lerp(h.y, h.ty, h.k); }
    this.updateWaves(w); this.updateWhirl(w);
    if (this.mono) { this.mono.x = this.near.x; this.mono.y = this.near.y; }
    if (this.rage && !this.dying && this.t % 48 === 0) audio.sfx('beat');
  }
  roar(w, n = 7) { audio.sfx('roar'); w.shake(n); this.jaw = 1; }

  /* ---- entrance: darkness, two burning eyes, then the god rises ---- */
  enter(w) {
    this.dark = this.st < 200 ? Math.min(0.78, this.st / 60) : Math.max(0, this.dark - 0.02);
    if (this.st === 30) audio.sfx('slam'); if (this.st < 200 && this.st % 12 === 0) { w.shake(2 + this.st / 60); w.fx.bubble(rand(220, 380), 205, 4); }
    this.y = lerp(250, REST.y, ease(clamp((this.st - 60) / 170, 0, 1))); this.idleHands(); this.near.ty += 30; this.near.k = this.far.k = 0.12;
    if (this.st === 236) this.roar(w, 14);
    if (this.st > 236) { this.jaw = 1; this.headX = Math.sin(this.st * 0.9) * 2; }
    if (this.st > 300) { this.vuln = true; this.go('idle'); }
  }
  idle(w) { this.idleHands(); if (this.st > C.gap[this.phase] / w.diff.rate) this.go(this.next()); }

  /* ---- claw attacks ---- */
  swipe(w, half = C.swipeLane / 2, hand = this.near) {
    const warn = Math.round(C.swipeWarn * w.diff.warn), s = this.st;
    if (s === 1) { this.ly = clamp(w.player.y, 40, 178); w.fx.zone(0, this.ly - half, 232, half * 2, warn); audio.sfx('warn'); }
    if (s < warn) { hand.tx = this.x + 72; hand.ty = lerp(this.ly, this.y + 20, 0.4); hand.k = 0.1; hand.mode = this.mono ? 1 : 0; this.jaw = 0.5; }
    else if (s === warn) { hand.y = this.ly; hand.x = 238; audio.sfx('dash'); this.danger = { hand, r: 15, lane: this.ly, half }; if (this.mono) { this.mono.flat = true; } }
    else if (s < warn + C.swipeTime) { hand.mode = this.mono ? 1 : 2; hand.k = 1; hand.tx = 238 - (238 - 22) * ease((s - warn) / C.swipeTime); hand.ty = this.ly; w.fx.part(hand.x + rand(30), hand.y + rand(-half, half), 2, 0, 16, '#d8fff4', { size: 2 }); }
    else if (s < warn + C.swipeTime + 12) { hand.tx = 22; }
    else if (s === warn + C.swipeTime + 12) { this.danger = null; if (this.mono) this.mono.flat = false; if (this.rage && !this.again) { this.again = true; this.go('swipe'); return; } }
    else { this.again = false; this.idleHands(); if (s > warn + C.swipeTime + 40) this.go('idle'); }
  }
  sweep(w) { this.swipe(w, 28); }
  chop(w) { // far claw slams straight down a marked column
    const warn = Math.round(C.chopWarn * w.diff.warn), s = this.st, h = this.far;
    if (s === 1) { this.cx = clamp(w.player.x, 40, 196); w.fx.zone(this.cx - 23, 0, 46, H, warn); audio.sfx('warn'); }
    if (s < warn) { h.tx = this.cx; h.ty = 6; h.k = 0.13; h.mode = 0; this.jaw = 0.4; }
    else if (s === warn) { audio.sfx('dash'); this.danger = { hand: h, r: 19 }; }
    else if (s < warn + 14) { h.k = 1; h.tx = this.cx; h.ty = lerp(6, 188, ease((s - warn) / 13)); }
    else if (s === warn + 14) { audio.sfx('slam'); w.shake(7); w.fx.burst(this.cx, 200, 18, ['#a8bcc0', '#6e8298', '#ffffff'], 2.6, 30, { size: 2 }); }
    else if (s === warn + 26) this.danger = null;
    else if (s > warn + 30) { this.idleHands(); if (s > warn + 56) this.go('idle'); }
  }
  blast(w) { // mouth glows, an aiming line tracks her, then a volley
    const warn = Math.round(C.blastWarn * w.diff.warn), s = this.st, m = this.mouth; this.idleHands(); this.jaw = 1;
    if (s === 1) { audio.sfx('charge'); audio.sfx('warn'); }
    if (s < warn) { this.aiming = s / warn; const a = rand(TAU); w.fx.part(m.x + Math.cos(a) * 20, m.y + Math.sin(a) * 20, -Math.cos(a) * 1.6, -Math.sin(a) * 1.6, 12, '#b8fbff', { drag: 1, size: 2 }); return; }
    this.aiming = 0; const q = s - warn, n = C.blasts + (this.phase ? 1 : 0);
    if (q % 20 === 0 && q / 20 < n) { w.aim('blast', m.x, m.y, C.blastSpeed); if (this.phase) for (const a of [-0.38, 0.38]) w.aim('orb', m.x, m.y, 2.1, a); audio.sfx('blast'); this.headX = 5; w.shake(2); }
    if (q > n * 20) this.go('idle');
  }
  summon(w) {
    this.idleHands(); this.far.ty = 20; this.far.tx = this.x + 6;
    if (this.st === 1) this.roar(w); if (this.st < 40) this.jaw = 1;
    if (this.st === 40) for (let i = 0; i < 4; i++) w.spawn('swimmer', W + 14 + i * 22, 52 + (i & 1) * 100, { amp: 24, phase: i, drop: i === 3 && w.player.hearts < 2 ? 'heart' : null });
    if (this.st === 90) w.spawn('charger', W + 20, w.player.y, {});
    if (this.st > 150) this.go('idle');
  }

  /* ---- phase two: tears a monolith from the seabed ---- */
  toPhase2(w) {
    const n = this.near, s = this.st; this.idleHands();
    if (s < 50) { this.jaw = 1; this.jx = rand(-2, 2); }
    if (s > 40 && s <= 110) { n.tx = 214; n.ty = 216; n.k = 0.1; n.mode = 1; if (s % 10 === 0) { w.shake(4); audio.sfx('explode'); w.fx.burst(214, 204, 8, ['#a8bcc0', '#42506e', '#54ffc8'], 2.6, 32, { size: 2 }); } }
    if (s === 110) { this.mono = { x: n.x, y: n.y, flat: false }; audio.sfx('slam'); w.shake(11); w.fx.burst(214, 200, 30, ['#a8bcc0', '#6e8298', '#54ffc8'], 4, 44, { size: 2 }); }
    if (s > 110) { n.tx = 226; n.ty = 74; n.k = 0.06; n.mode = 1; }
    if (s === 165) this.roar(w, 10); if (s > 165) this.jaw = 1;
    if (s > 215) { this.phase = 1; this.vuln = true; this.go('idle'); }
  }
  slam(w) { // monolith crashes down in a marked column and sends waves along the floor
    const warn = Math.round(C.slamWarn * w.diff.warn), s = this.st, n = this.near;
    if (s === 1) { this.cx = clamp(w.player.x, 60, 186); w.fx.zone(this.cx - 22, 0, 44, H, warn); w.fx.zone(0, H - 58, this.cx - 24, 46, warn + 10, 1); audio.sfx('warn'); }
    if (s < warn) { n.tx = this.cx; n.ty = 8; n.k = 0.1; n.mode = 1; this.jaw = 0.5; }
    else if (s === warn) { audio.sfx('dash'); this.danger = { hand: n, r: 14, box: { x: this.cx, y: 0, w: 15, h: 52 } }; }
    else if (s < warn + 11) { n.k = 1; n.tx = this.cx; n.ty = lerp(8, 152, ease((s - warn) / 10)); this.danger.box.y = n.y; }
    else if (s === warn + 11) {
      audio.sfx('slam'); w.shake(13); w.fx.burst(this.cx, 200, 34, ['#a8bcc0', '#6e8298', '#54ffc8'], 4, 40, { size: 2 });
      this.waves.push({ x: this.cx - 14, v: -C.waveSpeed, h: 40, t: 0 }, { x: this.cx + 14, v: C.waveSpeed, h: 40, t: 0 }); this.rocks(w, 3, 26);
    } else if (s === warn + 26) this.danger = null;
    else if (s > warn + 34) { this.idleHands(); if (s > warn + 90) this.go('idle'); }
  }
  debris(w) {
    this.idleHands(); this.near.ty = this.y + 34; if (this.st === 1) this.roar(w, 9); if (this.st < 46) this.jaw = 1;
    if (this.st % 30 === 10 && this.st < 150) this.rocks(w, 2, 0);
    if (this.st % 8 === 0 && this.st < 130) w.shake(2); if (this.st > 210) this.go('idle');
  }
  /** Drop masonry in marked columns; one always targets her, the rest spread out. */
  rocks(w, n, delay) {
    const used = []; for (let i = 0; i < n; i++) {
      let x = i ? rand(20, 214) : clamp(w.player.x, 20, 214); for (let k = 0; k < 12 && used.some(u => Math.abs(u - x) < 48); k++) x = rand(20, 214);
      if (used.some(u => Math.abs(u - x) < 48)) continue; used.push(x); w.rock(x, Math.round(C.debrisWarn * w.diff.warn) + delay);
    }
  }
  updateWaves(w) { for (let i = this.waves.length - 1; i >= 0; i--) { const v = this.waves[i]; v.t++; v.x += v.v; if (v.t % 2 === 0) w.fx.part(v.x + rand(-7, 7), H - 14 - rand(v.h), -v.v * 0.3, -rand(1), 20, '#d8fff4', { size: 2 }); if (v.x < -20 || v.x > 236) this.waves.splice(i, 1); } }

  /* ---- phase three: chest torn open, heart exposed ---- */
  toPhase3(w) {
    const n = this.near, s = this.st; this.jx = rand(-2, 2);
    if (s < 70) { n.tx = 210; n.ty = 60; n.k = 0.09; n.mode = 1; this.jaw = 1; if (s % 9 === 0) { w.fx.explode(this.x + 70 + rand(-24, 24), this.y + 130 + rand(-24, 24), 1.3); audio.sfx('explode'); w.shake(4); } }
    if (s === 70) { const m = this.mono || n; this.mono = null; audio.sfx('bigboom'); w.shake(14); w.flash(0.9); w.fx.burst(m.x, m.y, 50, ['#a8bcc0', '#6e8298', '#42506e', '#54ffc8'], 5, 56, { size: 2, grav: 0.05 }); this.phase = 2; for (let i = 0; i < 6; i++) w.fx.boom(m.x + rand(-12, 12), m.y + rand(-50, 50), i * 3); }
    if (s > 70) this.idleHands();
    if (s === 100) this.roar(w, 16); if (s > 100) { this.jaw = 1; this.headX = Math.sin(s) * 2.5; }
    if (s > 165) { this.vuln = true; this.go('idle'); }
  }
  /** Shared wind-up: motes stream into the heart before any bullet pattern. */
  gather(w) {
    const warn = Math.round(C.patternWarn * w.diff.warn), h = this.heart; this.idleHands(); this.jaw = 0.5;
    if (this.st === 1) { audio.sfx('charge'); audio.sfx('warn'); }
    if (this.st < warn) { this.light = this.st / warn; for (let i = 0; i < 2; i++) { const a = rand(TAU), r = 34; w.fx.part(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, -Math.cos(a) * 1.9, -Math.sin(a) * 1.9, 17, i ? '#ff7a50' : '#fff0a0', { drag: 1, size: 2 }); } }
    else this.light = 0;
    return this.st - warn;
  }
  spiral(w) { const q = this.gather(w), h = this.heart; if (q >= 0 && q < 190 && q % 7 === 0) { for (let k = 0; k < 3; k++) { const a = q * 0.031 + k * TAU / 3; w.shot(k & 1 ? 'star' : 'orb', h.x - 8, h.y, Math.cos(a) * 1.55, Math.sin(a) * 1.55); } audio.sfx('enemyShot'); } if (q > 225) this.go('idle'); }
  rings(w) { // each ring leaves one wide, visible gap
    const q = this.gather(w), h = this.heart; if (q >= 0 && q % 44 === 0 && q / 44 < 4) { const gap = Math.PI + rand(-0.55, 0.55); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; if (Math.abs(((a - gap + Math.PI * 3) % TAU) - Math.PI) < 0.3) continue; w.shot('orb', h.x, h.y, Math.cos(a) * 1.65, Math.sin(a) * 1.65); } audio.sfx('blast'); this.jaw = 1; }
    if (q > 215) this.go('idle');
  }
  curtain(w) { // walls of water stones with a moving doorway
    const q = this.gather(w); if (q >= 0 && q % 52 === 0 && q / 52 < 4) { const door = q === 0 ? (this.door = clamp(w.player.y, 50, 170)) : (this.door = clamp(this.door + rand(-46, 46), 42, 176)); for (let y = 14; y < 206; y += 12) if (Math.abs(y - door) > 25) w.shot('star', this.x + 40, y, -1.9, 0); audio.sfx('blast'); }
    if (q > 230) this.go('idle');
  }
  whirl(w) {
    this.idleHands(); if (this.st < 60) this.jaw = 1;
    if (this.st === 1) { this.vortex = { x: 104, y: 108, t: 0, k: 0 }; audio.sfx('roar'); audio.sfx('warn'); w.shake(8); w.fx.zone(82, 86, 44, 44, 80); }
    if (this.st > 1 && !this.vortex) this.go('idle');
  }
  updateWhirl(w) {
    const v = this.vortex; if (!v) return; v.t++; v.k = Math.min(1, v.t / 80, Math.max(0, (C.whirlTime + 80 - v.t) / 40));
    const p = w.player, dx = v.x - p.x, dy = v.y - p.y, d = Math.hypot(dx, dy) || 1, pull = C.whirlPull * v.k * (d < 150 ? 1 : 0.75); // always weaker than her own speed
    p.pushX += dx / d * pull - dy / d * pull * 0.35; p.pushY += dy / d * pull + dx / d * pull * 0.35;
    if (v.t > 90 && v.t % 34 === 0 && v.t < C.whirlTime + 40) { const a = v.t * 0.7; for (let i = 0; i < 3; i++) { const b = a + i * TAU / 3; w.shot('orb', v.x + Math.cos(b) * 12, v.y + Math.sin(b) * 12, Math.cos(b) * 1.1, Math.sin(b) * 1.1); } }
    if (v.t > C.whirlTime + 80) this.vortex = null;
  }

  /* ---- death: stagger, ruptures, arms fall, light breaks through, final blast ---- */
  die(w) {
    const s = this.st, h = this.heart; this.jaw = s < 260 ? 0.6 + 0.6 * Math.sin(s * 0.3) : 1; this.jx = rand(-2, 2) * (s < 420 ? 1 : 0);
    if (s < 170) { this.headX = Math.sin(s * 0.35) * 6; this.headY = Math.cos(s * 0.27) * 4; this.idleHands(); this.near.tx += Math.sin(s * 0.3) * 20; this.far.ty += Math.cos(s * 0.25) * 16; this.near.k = 0.16; }
    else { for (const [a, o] of [[this.near, NEAR], [this.far, FAR]]) { a.tx = this.x + o.x - 46; a.ty = this.y + o.y + 92; a.k = 0.05; } this.headY = lerp(this.headY, 22, 0.02); this.headX = lerp(this.headX, -8, 0.02); }
    if (s % (s < 170 ? 11 : 7) === 0 && s < 430) { w.fx.explode(this.x + rand(30, 150), this.y + rand(20, 180), s < 170 ? 1.4 : 2.2); audio.sfx('explode'); w.shake(s < 170 ? 4 : 7); }
    if (s === 170) { audio.sfx('roar', 1.4); w.shake(12); w.flash(0.7); }
    if (s > 230 && s < 430) { this.light = Math.min(1, (s - 230) / 170); this.beams = this.light; if (s % 3 === 0) w.fx.burst(h.x, h.y, 2, ['#fff0a0', '#ff7a50', '#ffffff'], 5, 40, { size: 2 }); }
    if (s === 430) { this.beams = 0; this.light = 0; audio.sfx('bigboom'); w.shake(20); w.flash(1.4); for (let i = 0; i < 22; i++) w.fx.boom(this.x + rand(20, 160), rand(10, 206), i * 2); w.fx.burst(h.x, h.y, 120, ['#fff0a0', '#ff7a50', '#e0203c', '#ffffff', '#c8644c'], 7, 90, { size: 2, grav: 0.03 }); }
    if (s > 440) { this.y += (s - 440) * 0.02; if (s % 10 === 0) { w.shake(4); w.fx.bubble(this.x + rand(150), 190, 5); audio.sfx('explode'); } }
    if (s > 600) this.done = true;
  }

  /* ---- drawing ---- */
  draw(g, w) {
    const A = w.art.dagon, R = this.rage, fl = this.flash > 2 && !settings.reduceFlash, x = this.x + this.jx, y = this.y;
    const arm = (h, o, far) => { const sx = x + o.x, sy = y + o.y, s = A.arms.get(h.x - sx, h.y - sy, h.mode, far, R); draw(g, s, sx, sy, fl && !far); };
    if (this.vortex) this.drawWhirl(g);
    arm(this.far, FAR, true);
    draw(g, R ? A.torsoRage : A.torso, x, y, fl && !R);
    if (R) { const h = this.heart, f = this.t % 48; if (this.light > 0) { g.globalAlpha = 0.35 * this.light; g.fillStyle = '#ffd070'; for (let r = 30; r > 8; r -= 7) disc(g, h.x, h.y, r * (0.7 + this.light * 0.4)); g.globalAlpha = 1; } draw(g, A.heart[f < 6 ? 1 : f < 12 ? 2 : f < 18 ? 3 : f < 24 ? 1 : 0], h.x + this.jx, h.y, fl); }
    draw(g, (R ? A.headRage : A.head)[this.jaw > 0.7 ? 2 : this.jaw > 0.25 ? 1 : 0], x + HEAD.x + this.headX, y + HEAD.y + this.headY, fl && !R);
    if (this.mono) { const m = this.mono; if (m.flat) { g.save(); g.translate(Math.round(m.x + 20), Math.round(m.y)); g.rotate(-Math.PI / 2); g.drawImage(A.monolith.c, -20, -56); g.restore(); } else draw(g, A.monolith, m.x - 4, m.y); }
    arm(this.near, NEAR, false);
    if (this.aiming) { // dotted sight line and swelling orb
      const m = this.mouth, p = w.player, n = 26; g.fillStyle = '#ff7a80'; for (let i = 1; i < n; i++) if ((i + (this.t >> 2)) % 3) g.fillRect(Math.round(lerp(m.x, p.x, i / n)), Math.round(lerp(m.y, p.y, i / n)), 2, 2);
      g.fillStyle = '#35c6e8'; disc(g, m.x, m.y, 3 + this.aiming * 7); g.fillStyle = '#ffffff'; disc(g, m.x, m.y, 1 + this.aiming * 4);
    }
    for (const v of this.waves) for (let i = 0; i < 9; i++) { const X = v.x - v.v * i * 1.7, top = v.h * (1 - i / 9) * (0.85 + 0.15 * Math.sin(v.t * 0.7 + i)); g.fillStyle = i < 1 ? '#ffffff' : i < 4 ? '#b8fbff' : i < 7 ? '#35c6e8' : '#0f6a8a'; for (let j = 0; j < top; j += i > 5 ? 2 : 1) g.fillRect(Math.round(X), Math.round(H - 12 - j), 5, 1); }
    if (this.beams) { const h = this.heart; g.globalAlpha = settings.reduceFlash ? 0.3 : 0.6; g.fillStyle = '#fff0c0'; for (let i = 0; i < 9; i++) { const a = i * 0.7 + this.t * 0.012, L = 260 * this.beams; for (let r = 10; r < L; r += 3) { const k = 1 + r * 0.05; if ((r / 3 + i) % 4) g.fillRect(Math.round(h.x + Math.cos(a) * r - k / 2), Math.round(h.y + Math.sin(a) * r - k / 2), Math.ceil(k), Math.ceil(k)); } } g.globalAlpha = 1; }
  }
  /** Darkness and glowing eyes, drawn over the scene during the entrance. */
  drawOver(g) {
    if (this.dark <= 0) return; g.fillStyle = '#02030a'; g.globalAlpha = this.dark; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    if (this.st < 215) { const x = this.x + HEAD.x - 16, y = this.y + HEAD.y - 17, k = clamp((this.st - 70) / 30, 0, 1); if (k) { g.globalAlpha = k * Math.min(1, this.dark * 1.6); g.fillStyle = '#ffc828'; disc(g, x, y, 7); disc(g, x + 20, y + 4, 3); disc(g, x - 22, y + 3, 3); g.fillStyle = '#140408'; g.fillRect(Math.round(x) - 3, Math.round(y) - 5, 3, 11); g.globalAlpha = 1; } }
  }
  drawWhirl(g) {
    const v = this.vortex, k = v.k, cols = ['#0f6a8a', '#35c6e8', '#b8fbff'];
    for (let a = 0; a < 5; a++) for (let i = 0; i < 54; i++) { const r = 8 + i * 1.7, q = a * TAU / 5 + i * 0.12 - v.t * 0.13; g.fillStyle = cols[i % 3]; const s = i < 14 ? 4 : i < 34 ? 3 : 2; if ((i * 7 + v.t) % 9 < 7 * k) g.fillRect(Math.round(v.x + Math.cos(q) * r * k), Math.round(v.y + Math.sin(q) * r * 0.85 * k), s, s); }
    g.fillStyle = '#02030a'; disc(g, v.x, v.y, 10 * k); g.fillStyle = '#ff7a80'; for (let i = 0; i < 20; i++) { const q = i / 20 * TAU + v.t * 0.1; if (i % 3) g.fillRect(Math.round(v.x + Math.cos(q) * 12 * k), Math.round(v.y + Math.sin(q) * 12 * k), 1, 1); }
  }
}
/** Pixel-stepped filled disc. */
function disc(g, x, y, r) { x = Math.round(x); y = Math.round(y); r = Math.round(r); for (let j = -r; j <= r; j++) { const q = Math.floor(Math.sqrt(r * r - j * j)); g.fillRect(x - q, y + j, q * 2 + 1, 1); } }
