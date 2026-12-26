// The three shoggoth bosses: lunging spawn, splitting mass, and the many-eyed elder.
import { CFG, H } from '../config.js';
import { clamp, lerp, rand, pick, TAU } from '../core/util.js';
import { audio } from '../core/audio.js';
import { settings } from '../core/storage.js';
import { Shoggoth } from '../gfx/shoggoth.js';
import { draw } from '../gfx/pixel.js';

const B = CFG.boss;
const GORE = { young: ['#86a0c4', '#0c0b16', '#8af05a'], split: ['#86c094', '#0a120e', '#ffd84a'], elder: ['#b084e0', '#1c1128', '#5cf0f0'] };

class Base {
  constructor(id, w, body) {
    this.id = id; this.c = B[id]; this.max = this.hp = this.c.hp * w.diff.boss; this.body = body; this.x = 460; this.y = 108; this.t = 0; this.st = 0; this.state = 'enter';
    this.flash = 0; this.triCd = 0; this.vuln = false; this.dying = false; this.done = false; this.homeX = 300; this.lastAtk = '';
  }
  go(s) { this.state = s; this.st = 0; }
  get rage() { return this.hp < this.max * 0.5; }
  damage(d, w) {
    if (!this.vuln || this.dying) return;
    this.hp -= d; this.flash = 4;
    if (this.hp <= 0) { this.hp = 0; this.dying = true; this.go('die'); w.clearShots(true); w.fx.zones.clear(); this.onDeath && this.onDeath(w); audio.sfx('roar'); w.killAll(); }
  }
  update(w) {
    this.t++; this.st++; if (this.flash > 0) this.flash--; if (this.triCd > 0) this.triCd--;
    const p = w.player, b = this.body; b.lookX = p.x - this.x; b.lookY = p.y - this.y; b.tick();
    b.drag = lerp(b.drag, clamp((this.px ?? this.x) - this.x, -7, 7), 0.15); this.px = this.x; // tentacles trail behind
    if (this.state === 'enter') {
      this.x = lerp(this.x, this.homeX, 0.028); if (this.st === 40) { audio.sfx('roar'); w.shake(6); } b.maw = clamp(Math.sin(clamp((this.st - 30) / 70, 0, 1) * Math.PI) * 1.4, 0, 1);
      if (this.st > 120) { this.vuln = true; this.go('idle'); }
      return;
    }
    if (this.state === 'die') return this.die(w);
    this.act(w);
  }
  /** Bubbling collapse: chained blasts, then the whole mass bursts. */
  die(w) {
    const b = this.body, k = this.st / 150; b.agit = 4; b.maw = 0.5 + 0.5 * Math.sin(this.st * 0.5); this.jx = rand(-2, 2);
    b.sx = 1 + Math.sin(this.st * 0.4) * 0.12 * (1 + k); b.sy = 1 - Math.sin(this.st * 0.4) * 0.12 * (1 + k);
    if (this.st % 9 === 0) { w.fx.explode(this.x + rand(-32, 32), this.y + rand(-30, 30), 1.4); audio.sfx('explode'); w.shake(3); }
    if (this.st % 5 === 0) w.fx.burst(this.x, this.y, 5, GORE[this.id], 4, 40, { size: 2, grav: 0.04 });
    if (this.st >= 150) {
      for (let i = 0; i < 12; i++) w.fx.boom(this.x + rand(-46, 46), this.y + rand(-42, 42), i * 2);
      w.fx.burst(this.x, this.y, 70, GORE[this.id], 6, 70, { size: 2, grav: 0.05 }); w.shake(12); w.flash(0.8); audio.sfx('bigboom'); this.done = true;
    }
  }
  wobble() { const b = this.body, s = Math.sin(this.t * 0.06) * 0.05; b.sx = lerp(b.sx, 1 + s, 0.12); b.sy = lerp(b.sy, 1 - s, 0.12); }
  hover(ax = 8, ay = 34) { this.x = lerp(this.x, this.homeX + Math.sin(this.t * 0.013) * ax, 0.05); this.y = lerp(this.y, 108 + Math.sin(this.t * 0.02) * ay, 0.05); }
  hitTest(x, y, r) { const q = this.c.touch + 7; return Math.hypot(x - this.x, y - this.y) < q + r ? { mult: 1 } : null; }
  touches(px, py, r) { return Math.hypot(px - this.x, py - this.y) < this.c.touch + r; }
  aimPoint() { return this; }
  draw(g) {
    if (this.done) return;
    const S = this.body.size; g.drawImage(this.body.render(this.flash > 2 && !settings.reduceFlash), Math.round(this.x + (this.jx || 0) - S / 2), Math.round(this.y - S / 2));
  }
}

export class YoungShoggoth extends Base {
  constructor(w) { super('young', w, new Shoggoth({ size: 204, r: 36, pal: 'young', eyes: 7, mouths: 2, seed: 5 })); }
  act(w) {
    const b = this.body, c = this.c, p = w.player, q = this.rage ? 0.75 : 1, W = w.diff.warn; this.jx = 0;
    switch (this.state) {
      case 'idle':
        this.hover(); this.wobble(); b.maw = lerp(b.maw, 0, 0.1); b.agit = this.rage ? 1.8 : 1;
        if (this.st > c.idle * q / w.diff.rate) { const n = this.lastAtk === 'lunge' ? pick(['spit', 'geyser']) : this.lastAtk === 'spit' ? pick(['lunge', 'lunge', 'geyser']) : pick(['lunge', 'spit']); this.lastAtk = n; this.go(n); }
        break;
      case 'spit':
        this.hover(4, 34); b.maw = clamp(this.st / (c.spitWarn * W), 0, 1);
        if (this.st === 2) audio.sfx('warn');
        if (this.st < c.spitWarn * W && this.st % 4 === 0) w.fx.part(this.x - 20 + rand(-14, 14), this.y + rand(-14, 14), 0, 0, 10, '#8af05a', { size: 2 });
        { const s = this.st - Math.round(c.spitWarn * W), n = this.rage ? 4 : 3; if (s >= 0 && s % 22 === 0 && s / 22 < n) { for (const a of this.rage ? [-0.42, -0.14, 0.14, 0.42] : [-0.3, 0, 0.3]) w.aim('slime', this.x - 24, this.y + 4, c.slimeSpeed, a - 0.12); audio.sfx('spit'); b.sx = 1.12; } if (s > n * 22) this.go('idle'); }
        break;
      case 'geyser': // lobs slime upward so it rains in spaced columns
        this.hover(4, 10); b.maw = clamp(this.st / 40, 0, 1); b.sy = lerp(b.sy, 1.15, 0.05);
        if (this.st === 4) audio.sfx('warn');
        if (this.st > 44 * W && this.st % 9 === 0 && this.st < 44 * W + 82) { const i = (this.st / 9 | 0) % 9; w.shot('slime', this.x - 14, this.y - 24, -(0.7 + i * 0.33), -2.9 - Math.random() * 0.4); audio.sfx('spit'); }
        if (this.st > 44 * W + 110) this.go('idle');
        break;
      case 'lunge': // shivers and rears back while the lane is marked, then hurls itself across
        this.jx = this.st & 2 ? 1.5 : -1.5; b.agit = 3;
        if (this.st < 18) this.y = lerp(this.y, clamp(p.y, 48, 164), 0.12);
        if (this.st === 18) { this.ly = clamp(p.y, 50, 162); w.fx.zone(0, this.ly - 33, 330, 66, c.lungeWarn * W - 18); audio.sfx('warn'); audio.sfx('squelch'); }
        if (this.st > 18) this.y = lerp(this.y, this.ly, 0.2);
        this.x = lerp(this.x, 328, 0.06); b.sx = lerp(b.sx, 0.82, 0.08); b.sy = lerp(b.sy, 1.15, 0.08);
        if (this.st > c.lungeWarn * W) { this.go('dash'); audio.sfx('dash'); audio.sfx('roar', 0.6); }
        break;
      case 'dash':
        this.x -= c.lungeSpeed; b.maw = 1; b.sx = lerp(b.sx, 1.3, 0.2); b.sy = lerp(b.sy, 0.8, 0.2); if (this.st % 2 === 0) w.fx.bubble(this.x + 30, this.y + rand(-20, 20));
        if (this.x < 46) { this.go('splat'); w.shake(7); audio.sfx('slam'); w.fx.burst(this.x - 24, this.y, 20, GORE.young, 3, 34, { size: 2 }); if (this.rage) for (let i = -2; i <= 2; i++) w.shot('slime', this.x + 20, this.y, 1.2 + Math.abs(i) * 0.3, i * 0.9 - 0.8); }
        break;
      case 'splat': b.sx = lerp(b.sx, 0.7, 0.2); b.sy = lerp(b.sy, 1.25, 0.2); b.maw = lerp(b.maw, 0, 0.1); if (this.st > 22) { this.go('return'); this.arc = this.y > 108 ? -1 : 1; } break;
      case 'return': // slides home along the edge she is less likely to be on
        this.x += 3.1; this.y = lerp(this.y, this.arc < 0 ? 48 : 168, 0.05); this.wobble(); if (this.x >= this.homeX) this.go('idle'); break;
    }
  }
}

export class SplitShoggoth extends Base {
  constructor(w) { super('split', w, new Shoggoth({ size: 212, r: 38, pal: 'split', eyes: 8, mouths: 3, seed: 9 })); this.blobs = []; this.splits = 0; }
  act(w) {
    const b = this.body, c = this.c, q = this.rage ? 0.75 : 1, W = w.diff.warn; this.jx = 0;
    switch (this.state) {
      case 'idle':
        this.hover(8, 42); this.wobble(); b.maw = lerp(b.maw, 0, 0.1); b.agit = this.rage ? 1.8 : 1;
        if (this.st > c.idle * q / w.diff.rate) { this.n = (this.n || 0) + 1; this.go(this.n % 3 === 0 ? 'swell' : this.n % 3 === 1 ? 'curse' : 'spray'); }
        break;
      case 'curse':
        this.hover(4, 20); b.maw = clamp(this.st / (40 * W), 0, 1); if (this.st === 2) audio.sfx('warn');
        if (this.st > 40 * W && this.st % 20 === 0 && this.st < 40 * W + 62) { for (const a of [-0.6, 0.6]) w.aim('curse', this.x - 20, this.y, 1.25, a); audio.sfx('spit'); }
        if (this.st > 40 * W + 80) this.go('idle');
        break;
      case 'spray': // a rotating fan with a clear gap
        this.hover(2, 10); b.agit = 3; b.maw = clamp(this.st / 40, 0, 1); if (this.st === 2) audio.sfx('warn');
        if (this.st > 44 * W && this.st % 12 === 0 && this.st < 44 * W + 100) { const s = this.st / 12 | 0; for (let i = -3; i <= 3; i++) { if ((i + 3 + s) % 4 === 0) continue; const a = Math.PI + i * 0.25; w.shot('orb', this.x - 22, this.y, Math.cos(a) * 1.9, Math.sin(a) * 1.9); } audio.sfx('enemyShot'); }
        if (this.st > 44 * W + 120) this.go('idle');
        break;
      case 'swell': // bulges and shakes before it comes apart
        if (this.st === 1) { audio.sfx('warn'); audio.sfx('squelch'); w.fx.zone(this.x - 62, this.y - 62, 124, 124, c.splitWarn * W, 1); }
        this.jx = this.st & 2 ? 2 : -2; b.agit = 4; b.sx = 1 + this.st / 260 + Math.sin(this.st * 0.7) * 0.07; b.sy = 1 + this.st / 260 - Math.sin(this.st * 0.7) * 0.07;
        if (this.st > c.splitWarn * W) this.split(w);
        break;
      case 'split': {
        for (const o of this.blobs) {
          o.t++; if (o.flash > 0) o.flash--; if (o.triCd > 0) o.triCd--; o.x += o.vx; o.y += o.vy; o.vx *= 0.995; o.vy *= 0.995;
          const sp = Math.hypot(o.vx, o.vy) || 1, want = c.blobSpeed * (this.rage ? 1.25 : 1); if (sp < want) { o.vx *= 1.03; o.vy *= 1.03; }
          if (o.x < 24) o.vx = Math.abs(o.vx); if (o.x > 366) o.vx = -Math.abs(o.vx); if (o.y < 24) o.vy = Math.abs(o.vy); if (o.y > 192) o.vy = -Math.abs(o.vy);
          o.b.lookX = w.player.x - o.x; o.b.lookY = w.player.y - o.y; o.b.tick(); o.b.maw = o.t % 150 > 112 ? 1 : 0;
          if (o.t % 150 === 149 && w.player.x < o.x) { w.aim('slime', o.x, o.y, 2.1, -0.15); audio.sfx('spit'); }
        }
        if (!this.blobs.length || this.st > c.splitTime) { this.go('merge'); audio.sfx('squelch'); }
        break;
      }
      case 'merge': { // survivors stream back to a marked spot and re-form
        if (this.st === 1) { this.x = this.homeX; this.y = 108; w.fx.zone(this.x - 46, this.y - 46, 92, 92, 78, 1); }
        for (const o of this.blobs) { o.x = lerp(o.x, this.x, 0.06); o.y = lerp(o.y, this.y, 0.06); o.b.tick(); if (o.flash > 0) o.flash--; }
        if (this.st > 78) { this.blobs = []; b.sx = 0.6; b.sy = 0.6; this.go('idle'); audio.sfx('roar', 0.7); w.shake(5); w.fx.burst(this.x, this.y, 24, GORE.split, 3, 30, { size: 2 }); for (let i = 0; i < 14; i++) { if (i % 7 === 3) continue; const a = i / 14 * TAU; w.shot('orb', this.x, this.y, Math.cos(a) * 1.5, Math.sin(a) * 1.5); } }
        break;
      }
    }
  }
  split(w) {
    const c = this.c; this.go('split'); this.splits++; audio.sfx('squelch'); audio.sfx('explode'); w.shake(6); w.fx.burst(this.x, this.y, 30, GORE.split, 4, 36, { size: 2 });
    for (let i = 0; i < c.blobs; i++) {
      const a = Math.PI * (0.55 + i / (c.blobs - 1) * 0.9);
      this.blobs.push({ x: this.x + Math.cos(a) * 16, y: this.y + Math.sin(a) * 20, vx: Math.cos(a) * 2.3, vy: Math.sin(a) * 2.3, hp: c.blobHp * w.diff.boss, t: i * 25, flash: 0, triCd: 0, b: new Shoggoth({ size: 84, r: 14, pal: 'split', eyes: 2, mouths: 1, blobs: 6, arms: 8, seed: i + 20 }) });
    }
  }
  get apart() { return this.state === 'split' || this.state === 'merge'; }
  hitTest(x, y, r) { if (!this.apart) return super.hitTest(x, y, r); for (const o of this.blobs) if (Math.hypot(x - o.x, y - o.y) < 15 + r) return { mult: 1, blob: o }; return null; }
  damage(d, w, h) {
    if (h && h.blob) { // hurting a fragment hurts the whole; popping one costs it extra
      const o = h.blob, i = this.blobs.indexOf(o); if (i < 0) return; o.flash = 4; o.hp -= d;
      if (o.hp <= 0) { this.blobs.splice(i, 1); d += this.c.popDamage; w.fx.explode(o.x, o.y, 1.6); w.fx.burst(o.x, o.y, 16, GORE.split, 3, 30, { size: 2 }); audio.sfx('explode'); w.addScore(300, o.x, o.y); }
    }
    super.damage(d, w);
  }
  bombHit(d, w) { if (this.apart) { for (const o of [...this.blobs]) { if (this.dying) return; this.damage(d / 4, w, { blob: o }); } } else this.damage(d, w); }
  onDeath() { if (this.apart && this.blobs.length) { this.x = this.blobs[0].x; this.y = this.blobs[0].y; } this.blobs = []; }
  touches(px, py, r) { return this.apart ? this.state === 'split' && this.st > 12 && this.blobs.some(o => Math.hypot(px - o.x, py - o.y) < 11 + r) : super.touches(px, py, r); }
  aimPoint() { return this.apart && this.blobs.length ? this.blobs[0] : this; }
  draw(g) { if (!this.apart) return super.draw(g); for (const o of this.blobs) g.drawImage(o.b.render(o.flash > 2 && !settings.reduceFlash), Math.round(o.x - 42), Math.round(o.y - 42)); }
}

const EYES = [[-0.5, -0.36, 0.23], [0.08, -0.52, 0.19], [-0.58, 0.28, 0.21], [0.0, 0.08, 0.26], [0.12, 0.6, 0.18]];
export class ElderShoggoth extends Base {
  constructor(w) { super('elder', w, new Shoggoth({ size: 244, r: 46, pal: 'elder', eyes: 3, mouths: 3, seed: 14, fixedEyes: EYES })); this.tent = []; this.set = 0; this.open = 0; this.eyeT = 0; this.nextSweep = 150; this.homeX = 306; this.eyes = this.body.feats.filter(f => f.fixed); }
  act(w) {
    const b = this.body, c = this.c, W = w.diff.warn; this.hover(6, 26); this.wobble(); this.jx = 0; b.agit = this.rage ? 2 : 1.2;
    // Eye cycle: two or three open together, look at her, fire, then shut
    this.eyeT++;
    if (!this.open && this.eyeT > c.shutTime * (this.rage ? 0.7 : 1)) { this.open = 1; this.eyeT = 0; this.set++; this.eyes.forEach((e, i) => { e.want = (i + this.set) % 2 === 0 || (this.rage && i === 3) ? 1 : 0; }); audio.sfx('squelch'); }
    else if (this.open) {
      const s = this.eyeT, fire = Math.round(c.eyeWarn * W) + 20;
      if (s > 20 && s < fire && s % 3 === 0) for (const e of this.eyes) if (e.want) { const a = rand(TAU); w.fx.part(this.x + e.px + Math.cos(a) * 15, this.y + e.py + Math.sin(a) * 15, -Math.cos(a), -Math.sin(a), 13, '#5cfff0', { drag: 1 }); }
      if (s === 20) audio.sfx('charge');
      if (s === fire || s === fire + 34 || (this.rage && s === fire + 68)) { for (const e of this.eyes) if (e.want) for (const a of this.rage ? [-0.22, 0.22] : [0]) w.aim('star', this.x + e.px - 6, this.y + e.py, c.shotSpeed, a); audio.sfx('enemyShot'); }
      if (s > c.openTime) { this.open = 0; this.eyeT = 0; for (const e of this.eyes) e.want = 0; }
    }
    // Tentacle sweeps cover one half of the screen; the other half is always safe
    if (--this.nextSweep <= 0 && !this.tent.length) {
      const top = this.lastTop === undefined ? w.player.y < 108 : !this.lastTop; this.lastTop = top; const wait = Math.round(c.sweepWarn * W);
      w.fx.zone(0, top ? 0 : 108, 384, 108, wait); audio.sfx('warn'); b.maw = 1; this.addTentacle(top, wait);
      if (this.rage) this.addTentacle(top, wait + 34);
      this.nextSweep = this.rage ? 250 : 320;
    }
    b.maw = lerp(b.maw, 0, 0.03);
    for (let i = this.tent.length - 1; i >= 0; i--) {
      const q = this.tent[i]; if (q.wait-- > 0) { if (q.wait === 0) { audio.sfx('dash'); w.shake(3); } continue; }
      q.t++; q.x -= c.sweepSpeed; for (let k = 0; k < 15; k++) { const s = q.seg[k]; s.x = q.x + Math.pow(k / 14, 1.5) * 44 + Math.sin(q.t * 0.12 - k * 0.35) * k * 0.7; const d = k * 7 * Math.min(1, q.t / 16); s.y = q.top ? -6 + d : H + 6 - d; }
      if (q.t % 4 === 0) w.fx.bubble(q.x + 20, q.top ? 60 : 160);
      if (q.x < -70) this.tent.splice(i, 1);
    }
  }
  addTentacle(top, wait) { this.tent.push({ top, wait, t: 0, x: 400, seg: Array.from({ length: 15 }, () => ({ x: 450, y: top ? -20 : 240 })) }); }
  hitTest(x, y, r) {
    for (const e of this.eyes) if (e.open > 0.5) { const ex = this.x + e.px, ey = this.y + e.py, R = e.R * 46 + 2; if (Math.hypot(x - ex, y - ey) < R + r) return { mult: 1, eye: e }; if (Math.abs(y - ey) < R && x < ex) return null; } // shots reach an open eye through the slime
    return Math.hypot(x - this.x, y - this.y) < 42 + r ? { mult: this.c.bodyMult, tink: true } : null;
  }
  damage(d, w, h) { if (h && h.eye && !settings.reduceFlash) h.eye.hurt = 5; if (h && h.tink) { const f = this.flash; super.damage(d, w); this.flash = f; } else super.damage(d, w); }
  bombHit(d, w) { this.damage(this.open ? d : d * 0.5, w); }
  onDeath() { this.tent = []; for (const e of this.eyes) e.want = 1; }
  touches(px, py, r) { return super.touches(px, py, r) || this.tent.some(q => q.wait <= 0 && q.seg.some((s, k) => Math.hypot(px - s.x, py - s.y) < 7.5 - k * 0.35 + r)); }
  aimPoint() { const e = this.eyes.find(q => q.open > 0.5); return e ? { x: this.x + e.px, y: this.y + e.py } : this; }
  draw(g, w) { super.draw(g); for (const q of this.tent) if (q.wait <= 0) for (let k = 0; k < 15; k++) draw(g, w.art.tentacle[Math.min(11, k * 0.8 | 0)], q.seg[k].x, q.seg[k].y); }
}
