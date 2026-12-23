// The mermaid: movement, trident, companions, bomb, damage and lives.
import { CFG, W } from '../config.js';
import { clamp, lerp, rand, TAU } from '../core/util.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { settings } from '../core/storage.js';
import { draw } from '../gfx/pixel.js';
import { MUZZLE } from '../gfx/mermaid.js';

const C = CFG.player, WP = CFG.weapon, PW = CFG.power;

export class Player {
  constructor(art) { this.art = art; this.horses = [{ x: 0, y: 0, t: 0 }, { x: 0, y: 0, t: 20 }]; this.reset(); }
  /** Fresh run. */
  reset() {
    this.lives = C.lives; this.hearts = C.hearts; this.bombs = C.bombs; this.stack = []; this.shield = 0; this.swift = 0; this.score = 0;
    this.enter();
  }
  /** Return to the left edge; used at level start, respawn and continue. */
  enter(invuln = 90) {
    this.x = -30; this.y = 108; this.vx = this.vy = 0; this.inv = invuln; this.state = 'enter'; this.t = 0; this.cool = 0; this.charge = 0; this.trident = null;
    this.fireT = 0; this.hurtT = 0; this.bombT = 0; this.chain = 0; this.chainT = 0; this.pushX = this.pushY = 0;
    for (const h of this.horses) { h.x = -40; h.y = 108; }
  }
  save() { const { lives, hearts, bombs, shield, swift, score } = this; return { lives, hearts, bombs, shield, swift, score, stack: [...this.stack] }; }
  load(s) { Object.assign(this, s); this.stack = [...s.stack]; this.enter(); }
  level(k) { let n = 0; for (const s of this.stack) if (s === k) n++; return n; }
  get mult() { return Math.min(CFG.score.maxMult, 1 + Math.floor(this.chain / CFG.score.chainPerStep)); }
  get muzzle() { return { x: this.x + MUZZLE.x, y: this.y + MUZZLE.y }; }

  give(kind, w) {
    const S = CFG.score;
    audio.sfx(kind === 'heart' ? 'heart' : 'pickup');
    if (PW.maxLevel[kind]) {
      if (this.level(kind) < PW.maxLevel[kind]) this.stack.push(kind); else { w.addScore(PW.spareScore, this.x, this.y - 20, false); return; }
    } else if (kind === 'shield') this.shield = PW.shieldHits;
    else if (kind === 'swift') this.swift = PW.swiftTime;
    else if (kind === 'heart') { if (this.hearts < C.hearts) this.hearts++; else { w.addScore(PW.spareScore, this.x, this.y - 20, false); return; } }
    else if (kind === 'bomb') { if (this.bombs < C.maxBombs) this.bombs++; else { w.addScore(S.bombBonus, this.x, this.y - 20, false); return; } }
    const n = PW.maxLevel[kind] ? this.level(kind) : 0;
    w.fx.pop(this.x, this.y - 22, { prong: n > 1 ? 'Five Prong!' : 'Triple Prong!', lightning: 'Lightning Trident!', seahorse: 'Homing Seahorses!', shield: 'Pearl Shield!', swift: 'Swift Current!', heart: 'Heart Shell!', bomb: 'Tidal Bomb!' }[kind], '#b8fbff');
  }

  /** Take one hit. Returns true if it landed. */
  hurt(w) {
    if (this.inv > 0 || this.state !== 'play' || w.god) return false;
    if (this.shield > 0) {
      this.shield--; this.inv = 45; audio.sfx('shield'); w.fx.burst(this.x, this.y, 12, ['#ffffff', '#b0dcff', '#4a86d8'], 2.4);
      return true;
    }
    this.hearts--; this.chain = 0; this.inv = C.invuln; this.hurtT = 22; w.shake(5); w.flash(0.35, '#ff4050');
    w.fx.burst(this.x, this.y, 10, ['#ff9a94', '#ffffff', '#dc3524'], 2);
    if (this.hearts <= 0) this.die(w); else audio.sfx('hurt');
    return true;
  }
  die(w) {
    this.state = 'dying'; this.t = 0; this.lives--; this.stack.pop(); this.swift = 0; this.charge = 0; this.trident = null;
    audio.sfx('death'); w.shake(8); w.fx.bubble(this.x, this.y, 14);
  }
  useBomb(w) {
    if (this.bombs <= 0 || this.bombT > 0) return;
    this.bombs--; this.bombT = CFG.bomb.time; this.inv = Math.max(this.inv, CFG.bomb.invuln); this.bx = this.x; this.by = this.y;
    audio.sfx('bomb'); w.bomb();
  }

  update(w) {
    this.t++;
    if (this.inv > 0) this.inv--; if (this.hurtT > 0) this.hurtT--; if (this.bombT > 0) this.bombT--; if (this.fireT > 0) this.fireT--;
    if (this.swift > 0) this.swift--;
    if (this.chainT > 0 && --this.chainT === 0) this.chain = 0;
    if (this.state === 'dying') {
      this.y += 0.35; this.x -= 0.25; if (this.t % 6 === 0) w.fx.bubble(this.x, this.y);
      if (this.t >= C.dyingTime) { if (this.lives > 0) { this.hearts = C.hearts; this.enter(C.respawnInvuln); } else this.state = 'dead'; }
      return;
    }
    if (this.state === 'dead') return;
    if (this.state === 'enter') { this.x += (74 - this.x) * 0.06 + 0.4; if (this.x >= 64) { this.state = 'play'; } this.followers(w, false); return; }
    if (this.state === 'leave') { this.vx = Math.min(6, this.vx + 0.12); this.x += this.vx; this.y = lerp(this.y, 108, 0.03); this.followers(w, false); if (this.t % 3 === 0) w.fx.bubble(this.x - 16, this.y); return; }

    const boost = this.swift > 0 ? PW.swiftSpeed : 1, sp = C.speed * boost;
    this.vx = lerp(this.vx, input.ax * sp, C.accel); this.vy = lerp(this.vy, input.ay * sp, C.accel);
    this.x = clamp(this.x + this.vx + this.pushX, C.bounds.x0, C.bounds.x1); this.y = clamp(this.y + this.vy + this.pushY, C.bounds.y0, C.bounds.y1);
    this.pushX = this.pushY = 0;
    if (this.swift > 0 && this.t % 3 === 0) w.fx.part(this.x - 18, this.y + rand(-6, 8), -2.4, 0, 16, '#8ffcff', { size: 2 });

    if (input.hit.bomb) this.useBomb(w);
    this.handleThrow(w);
    if (this.cool > 0) this.cool--;
    if (input.held.fire && this.cool <= 0 && !this.trident) this.shoot(w);
    this.followers(w, input.held.fire);
  }
  shoot(w) {
    const lv = this.level('prong'), m = this.muzzle, zap = this.level('lightning');
    for (const a of WP.spread[lv]) w.bolt('bolt', m.x, m.y, Math.cos(a) * WP.boltSpeed, Math.sin(a) * WP.boltSpeed, WP.boltDamage * WP.spreadDamage[lv], zap);
    this.cool = this.swift > 0 ? PW.swiftInterval : WP.interval; this.fireT = 6;
    audio.sfx(zap ? 'zap' : 'shot');
  }
  handleThrow(w) {
    const T = this.trident, m = this.muzzle;
    if (T) { // pierces everything on the way out and on the way home
      T.t++; T.spin++;
      if (!T.back) { T.x += T.v; T.v *= 0.985; if (T.x > T.end || T.x > W + 10) T.back = true; }
      else { const dx = this.x + 10 - T.x, dy = this.y - T.y, d = Math.hypot(dx, dy) || 1, v = Math.min(9, 3 + (T.t - T.bt0) * 0.35); T.x += dx / d * v; T.y += dy / d * v; if (d < 14) { this.trident = null; audio.sfx('catch'); w.fx.burst(this.x + 14, this.y, 6, ['#fff2a8', '#8ffcff'], 1.5, 14); return; } }
      if (!T.back) T.bt0 = T.t;
      if (T.t % 2 === 0) w.fx.part(T.x - 14, T.y + rand(-4, 4), rand(-0.5, 0.5), rand(-0.5, 0.5), 18, T.full ? '#fff2a8' : '#8ffcff');
      w.tridentHit(T);
      return;
    }
    if (input.held.throw) {
      this.charge++;
      if (this.charge === 8) audio.sfx('charge');
      if (this.charge === WP.chargeFull) audio.sfx('charged');
      if (this.charge > 8) { const a = rand(TAU), r = 16; w.fx.part(m.x - 6 + Math.cos(a) * r, m.y + Math.sin(a) * r, -Math.cos(a) * 1.4, -Math.sin(a) * 1.4, 11, this.charge >= WP.chargeFull ? '#fff2a8' : '#8ffcff', { drag: 1 }); }
    } else if (this.charge > 0) {
      if (this.charge >= WP.chargeMin) {
        const full = this.charge >= WP.chargeFull;
        this.trident = { x: m.x - 6, y: m.y, v: WP.throwSpeed, end: m.x + WP.throwRange[+full], full, back: false, t: 0, bt0: 0, spin: 0 };
        audio.sfx('throw'); this.fireT = 10;
      }
      this.charge = 0;
    }
  }
  followers(w, firing) {
    const lv = this.level('seahorse'); if (!lv) return;
    this.horses.forEach((h, i) => {
      const tx = this.x - 16 + Math.cos(this.t * 0.05 + i * Math.PI) * 5, ty = this.y + (i ? 24 : -24) + Math.sin(this.t * 0.07 + i) * 3;
      h.x = lerp(h.x, tx, 0.12); h.y = lerp(h.y, ty, 0.12);
      if (++h.t >= WP.horseInterval[lv] && firing && this.state === 'play') { h.t = 0; w.bolt('seek', h.x + 8, h.y, WP.horseSpeed, i ? 1 : -1, WP.horseDamage, 0); audio.sfx('horse'); }
    });
  }

  draw(g, w) {
    const A = this.art.mermaid, it = this.art.items;
    if (this.state === 'dead') return;
    if (this.level('seahorse')) this.horses.forEach((h, i) => draw(g, it.horse[(this.t >> 4) + i & 1], h.x, h.y));
    if (this.trident) draw(g, it.thrown[(this.trident.spin >> 1) & 3], this.trident.x, this.trident.y);
    if (this.state === 'dying') { draw(g, A.death[Math.min(4, this.t / 14 | 0)], this.x, this.y); return; }
    // Blink while invulnerable; with reduced flashing she is drawn translucent instead
    const blink = this.inv > 0 && this.state === 'play';
    if (blink && !settings.reduceFlash && (this.inv >> 2) & 1) return;
    if (blink && settings.reduceFlash) g.globalAlpha = 0.6;
    const f = (this.t * (0.12 + Math.min(0.12, Math.abs(this.vx) * 0.06)) | 0) % 6;
    const set = this.hurtT > 0 ? null : this.trident ? A.swimBare : this.fireT > 0 ? A.fire : this.vy < -0.8 ? A.up : this.vy > 0.8 ? A.down : A.swim;
    draw(g, set ? set[f] : A.hurt[(this.hurtT >> 3) & 1], this.x, this.y, this.hurtT > 17 && !settings.reduceFlash);
    g.globalAlpha = 1;
    if (this.fireT > 3 && !this.trident) { const m = this.muzzle; g.fillStyle = '#ffffff'; g.fillRect(m.x | 0, (m.y | 0) - 1, 4, 3); g.fillStyle = '#8ffcff'; g.fillRect((m.x | 0) + 1, (m.y | 0) - 3, 1, 7); }
    if (this.charge > 8) {
      const k = Math.min(1, this.charge / WP.chargeFull), m = this.muzzle, x = Math.round(m.x) - 3, y = Math.round(m.y), r = 2 + Math.round(k * 4 + (k === 1 ? (this.t >> 2) & 1 : 0));
      g.fillStyle = k === 1 ? '#fff2a8' : '#8ffcff';
      for (let j = -r; j <= r; j++) { const q = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(x - q, y + j, 1, 1); g.fillRect(x + q, y + j, 1, 1); g.fillRect(x + j, y - q, 1, 1); g.fillRect(x + j, y + q, 1, 1); }
      g.fillStyle = '#120a24'; g.fillRect(this.x - 13 | 0, this.y + 19 | 0, 26, 4); g.fillStyle = k === 1 ? '#ffe07a' : '#35c6e8'; g.fillRect((this.x - 12) | 0, (this.y + 20) | 0, Math.round(24 * k), 2);
    }
    if (this.shield > 0) { // orbiting pearls and a shimmering shell
      for (let i = 0; i < this.shield; i++) { const a = this.t * 0.06 + i / this.shield * TAU; draw(g, it.pearl[0], this.x + 2 + Math.cos(a) * 25, this.y + Math.sin(a) * 19); }
      g.fillStyle = '#b0dcff'; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; if ((i + (this.t >> 2)) % 4) g.fillRect(Math.round(this.x + 2 + Math.cos(a) * 25), Math.round(this.y + Math.sin(a) * 19), 1, 1); }
    }
  }
}
