// The simulation: owns every pool, resolves collisions, and is the API that enemies and
// bosses use to act on the game (spawn, shoot, shake, score...).
import { CFG, W, H } from '../config.js';
import { Pool, clamp, rand, TAU, hit } from '../core/util.js';
import { audio } from '../core/audio.js';
import { settings } from '../core/storage.js';
import { draw } from '../gfx/pixel.js';
import { getBackground, drawBackground } from '../gfx/backgrounds.js';
import { KINDS, makeEnemy, initEnemy, drawEnemy } from './enemies.js';
import { Player } from './player.js';
import { Fx } from './fx.js';
import { YoungShoggoth, SplitShoggoth, ElderShoggoth } from './bossShoggoth.js';
import { Dagon } from './bossDagon.js';

const BOSSES = { young: YoungShoggoth, split: SplitShoggoth, elder: ElderShoggoth, dagon: Dagon };
const SUPPLY = ['heart', 'prong', 'bomb', 'shield', 'heart', 'lightning', 'swift', 'seahorse'];
const MAIN = CFG.weapon;

export class World {
  constructor(art) {
    this.art = art; this.fx = new Fx(art.items); this.player = new Player(art); this.god = false;
    this.enemies = new Pool(48, makeEnemy); this.bolts = new Pool(96, () => ({})); this.shots = new Pool(320, () => ({})); this.pickups = new Pool(12, () => ({}));
    this.motes = Array.from({ length: 34 }, () => ({ x: rand(W), y: rand(H), v: rand(0.2, 1), p: rand(TAU) }));
    this.setLevel(0, 'normal');
  }
  setLevel(i, diff) { this.levelIndex = i; this.diff = CFG.difficulty[diff]; this.bg = getBackground(i); this.scroll = 0; this.scrollV = CFG.scroll[i]; this.clear(); }
  /** Remove everything except the player. */
  clear() {
    this.enemies.clear(); this.bolts.clear(); this.shots.clear(); this.pickups.clear(); this.fx.clear();
    this.boss = null; this.bossT = 0; this.supply = 0; this.t = 0; this.shakeV = 0; this.flashV = 0; this.flashC = '#ffffff'; this.slowT = 0; this.wave = null; this.rocksQ = [];
  }

  /* ---- actions ---- */
  shake(n) { this.shakeV = Math.min(16, Math.max(this.shakeV, n)); }
  flash(a, c = '#ffffff') { this.flashV = Math.max(this.flashV, a); this.flashC = c; }
  slow(n) { this.slowT = n; }
  addScore(n, x, y, chain = true) {
    const p = this.player, v = Math.round(n * (chain ? p.mult : 1) * this.diff.score / 10) * 10; p.score += v;
    if (x !== undefined) this.fx.pop(x, y - 10, v, chain && p.mult > 1 ? '#ffb765' : '#fff0a0');
  }
  spawn(type, x, y, o = {}) { const e = this.enemies.get(); if (e) initEnemy(e, this, type, x, clamp(y, 24, H - 24), o); return e; }
  spawnBoss(id) { this.boss = new BOSSES[id](this); this.bossT = 0; this.supply = 0; }
  shot(kind, x, y, vx, vy) {
    const s = this.shots.get(); if (!s) return; const d = this.diff.shot;
    s.kind = kind; s.x = x; s.y = y; s.vx = vx * d; s.vy = vy * d; s.t = 0; s.c = CFG.shots[kind];
  }
  /** Fire at the player, optionally rotated by `off` radians. */
  aim(kind, x, y, speed, off = 0) { const p = this.player, a = Math.atan2(p.y - y, p.x - x) + off; this.shot(kind, x, y, Math.cos(a) * speed, Math.sin(a) * speed); }
  bolt(kind, x, y, vx, vy, dmg, zap) { const b = this.bolts.get(); if (!b) return; b.kind = kind; b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.dmg = dmg; b.zap = zap; b.t = 0; }
  rock(x, wait) { this.rocksQ.push({ x, wait }); this.fx.zone(x - 11, 0, 22, H, wait, 1); }
  drop(kind, x, y) { const p = this.pickups.get(); if (p) { p.kind = kind; p.x = clamp(x, 20, W - 20); p.y = clamp(y, 30, H - 34); p.t = 0; p.vx = -0.55; } }
  clearShots(score) { this.shots.each(s => { this.fx.burst(s.x, s.y, 3, ['#ffffff', '#8ffcff'], 1.2, 14); }); if (score) this.player.score += this.shots.n * 10; this.shots.clear(); this.rocksQ = []; }
  bomb() {
    const p = this.player; this.wave = { x: p.x, y: p.y, r: 0 }; this.clearShots(true); this.shake(10); this.flash(0.8, '#b8fbff');
    this.enemies.each(e => this.damageEnemy(e, CFG.bomb.damage, true)); this.fx.zones.update(z => z.time < 60 && !this.boss);
    if (this.boss) this.boss.bombHit ? this.boss.bombHit(CFG.bomb.bossDamage, this) : this.boss.damage(CFG.bomb.bossDamage, this);
  }
  damageEnemy(e, d, pierce) {
    if (e.dead) return; if (e.ward > 0 && !pierce) { d *= CFG.enemies.priest.block; audio.sfx('tink'); }
    e.hp -= d; e.flash = 3; if (e.hp <= 0) this.killEnemy(e); else audio.sfx('hit');
  }
  killEnemy(e, scored = true) {
    if (e.dead) return; e.dead = true; const K = KINDS[e.type], p = this.player;
    this.fx.explode(e.x, e.y, e.score >= 400 ? 2 : 1); audio.sfx('explode');
    if (scored) { p.chain++; p.chainT = CFG.player.comboWindow; this.addScore(e.score, e.x, e.y); if (K.onKill) K.onKill(e, this); }
    if (e.drop) this.drop(e.drop, e.x, e.y);
  }
  killAll() { this.enemies.each(e => { if (!e.dead) { e.dead = true; this.fx.explode(e.x, e.y, 1); if (e.drop) this.drop(e.drop, e.x, e.y); } }); }

  /* ---- update ---- */
  update() {
    if (this.slowT > 0 && --this.slowT % 4) { this.fx.update(); return; } // hit-stop slow motion
    this.t++; const p = this.player, boss = this.boss;
    const want = boss ? CFG.bossScroll : CFG.scroll[this.levelIndex]; this.scrollV += (want - this.scrollV) * 0.02; this.scroll += this.scrollV;
    if (this.shakeV > 0) this.shakeV = Math.max(0, this.shakeV - 0.45); if (this.flashV > 0) this.flashV = Math.max(0, this.flashV - 0.045);
    if (this.wave && (this.wave.r += 9) > 460) this.wave = null;
    p.update(this);
    if (p.state === 'play' && this.t % 40 === 0) this.fx.bubble(p.x + 8, p.y - 8);
    if (this.t % 26 === 0) this.fx.bubble(rand(W), H - 12);
    this.updateBolts();
    this.enemies.update(e => {
      if (e.dead) return true;
      e.t++; e.st++; if (e.flash > 0) e.flash--; if (e.ward > 0) e.ward--; if (e.triCd > 0) e.triCd--;
      if (KINDS[e.type].update(e, this)) { e.dead = true; return true; }
      if (p.state === 'play' && !(KINDS[e.type].hidden && KINDS[e.type].hidden(e)) && hit(p.x + 2, p.y, 4, 4, e.x, e.y, e.hw - 2, e.hh - 2)) p.hurt(this);
      return e.dead;
    });
    if (boss) {
      boss.update(this); this.bossT++;
      if (boss.state !== 'enter') boss.shown = (boss.shown || 0) + clamp(boss.hp / boss.max - (boss.shown || 0), -0.006, 0.02); // bar fills on arrival, then trails damage
      if (p.state === 'play' && !boss.dying && boss.state !== 'enter' && boss.touches(p.x + 2, p.y, 3.5)) p.hurt(this);
      if (boss.vuln && !boss.dying && this.bossT % CFG.boss.supplyEvery === 700) { this.spawn('swimmer', W + 14, rand(50, 160), { amp: 26, drop: SUPPLY[this.supply++ % SUPPLY.length] }); }
      if (boss.done) { this.boss = null; }
    }
    for (let i = this.rocksQ.length - 1; i >= 0; i--) if (--this.rocksQ[i].wait <= 0) { this.shot('debris', this.rocksQ[i].x, -12, 0, 3.4 / this.diff.shot); this.rocksQ.splice(i, 1); }
    this.updateShots(); this.updatePickups(); this.fx.update();
  }
  chainZap(x, y, n, from) {
    const R = MAIN.lightningRange; let px = x, py = y, last = from;
    for (let k = 0; k < n; k++) {
      let best = null, bd = R; this.enemies.each(e => { if (e.dead || e === last || e === from || e.x > W) return; const d = Math.hypot(e.x - px, e.y - py); if (d < bd) { bd = d; best = e; } });
      if (!best) return; this.fx.arc(px, py, best.x, best.y); this.damageEnemy(best, MAIN.lightningDamage, true); px = best.x; py = best.y; last = best;
    }
  }
  target(x, y) { // nearest thing worth seeking
    let best = null, bd = 1e9; this.enemies.each(e => { if (e.dead || e.x > W + 6 || e.x < x - 30 || (KINDS[e.type].hidden && KINDS[e.type].hidden(e))) return; const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } });
    if (!best && this.boss && this.boss.vuln) return this.boss.aimPoint(); return best;
  }
  updateBolts() {
    const boss = this.boss;
    this.bolts.update(b => {
      b.t++;
      if (b.kind === 'seek') {
        if (b.t === 1) { b.sp = b.vx; b.a = -0.5 * b.vy; }
        const q = this.target(b.x, b.y); if (q) { let d = Math.atan2(q.y - b.y, q.x - b.x) - b.a; d = Math.atan2(Math.sin(d), Math.cos(d)); b.a += clamp(d, -0.13, 0.13); }
        b.x += Math.cos(b.a) * b.sp; b.y += Math.sin(b.a) * b.sp; if (b.t % 3 === 0) this.fx.part(b.x, b.y, 0, 0, 12, '#ffd080'); if (b.t > 170) return true;
      } else { b.x += b.vx; b.y += b.vy; }
      if (b.x > W + 8 || b.x < -8 || b.y < -8 || b.y > H + 8) return true;
      for (let i = 0; i < this.enemies.n; i++) {
        const e = this.enemies.list[i]; if (e.dead || (KINDS[e.type].hidden && KINDS[e.type].hidden(e))) continue;
        if (hit(b.x, b.y, 5, 3, e.x, e.y, e.hw, e.hh)) { this.fx.burst(b.x, b.y, 3, ['#ffffff', '#8ffcff'], 1.6, 10); this.damageEnemy(e, b.dmg); if (b.zap) this.chainZap(e.x, e.y, 1 + b.zap, e); return true; }
      }
      if (boss && !boss.dying && boss.state !== 'enter') {
        const h = boss.hitTest(b.x, b.y, 3);
        if (h) { this.fx.burst(b.x, b.y, 3, h.tink ? ['#8a90a4', '#d8e0ec'] : ['#ffffff', '#fff0a0'], 1.8, 12); audio.sfx(h.tink ? 'tink' : 'hit'); boss.damage(b.dmg * h.mult * (1 + b.zap * MAIN.lightningBossBonus), this, h); if (b.zap && b.t % 2) this.fx.arc(b.x, b.y, b.x + rand(6, 26), b.y + rand(-18, 18)); if (!h.tink) this.player.score += 10; return true; }
      }
      return false;
    });
  }
  tridentHit(T) {
    const full = +T.full;
    this.enemies.each(e => { if (e.dead || e.triCd > 0 || (KINDS[e.type].hidden && KINDS[e.type].hidden(e))) return; if (hit(T.x, T.y, 18, 7, e.x, e.y, e.hw, e.hh)) { e.triCd = MAIN.throwRehit; this.fx.burst(T.x, T.y, 6, ['#fff2a8', '#ffffff'], 2.2, 14); this.damageEnemy(e, MAIN.throwDamage[full], true); } });
    const b = this.boss; if (b && !b.dying && b.state !== 'enter' && b.triCd <= 0) { const h = b.hitTest(T.x + 12, T.y, 7) || b.hitTest(T.x - 8, T.y, 7); if (h) { b.triCd = MAIN.throwRehit; this.fx.burst(T.x + 12, T.y, 8, ['#fff2a8', '#ffffff'], 2.6, 16); audio.sfx(h.tink ? 'tink' : 'hit'); this.shake(2); b.damage(MAIN.throwBossDamage[full] * h.mult, this, h); } }
    if (T.full) this.shots.update(s => { if (s.kind !== 'debris' && s.kind !== 'blast' && hit(s.x, s.y, 3, 3, T.x, T.y, 16, 7)) { this.fx.burst(s.x, s.y, 3, ['#ffffff'], 1.4, 10); return true; } return false; }); // a full throw cuts through small shots
  }
  updateShots() {
    const p = this.player;
    this.shots.update(s => {
      const c = s.c; s.t++; if (c.grav) s.vy += c.grav;
      if (c.home && s.t < 200) { const a = Math.atan2(s.vy, s.vx), sp = Math.hypot(s.vx, s.vy); let d = Math.atan2(p.y - s.y, p.x - s.x) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); const n = a + clamp(d, -c.home, c.home); s.vx = Math.cos(n) * sp; s.vy = Math.sin(n) * sp; }
      s.x += s.vx; s.y += s.vy;
      if (s.kind === 'debris' && s.y > H - 14) { this.fx.burst(s.x, H - 14, 8, ['#a8bcc0', '#5e7088'], 2, 24, { size: 2 }); this.shake(2); audio.sfx('explode'); return true; }
      if (s.kind === 'slime' && s.y > H - 10) { this.fx.burst(s.x, H - 10, 4, ['#8af05a', '#2c7a3a'], 1.2, 16); return true; }
      if (s.x < -16 || s.x > W + 30 || s.y < -70 || s.y > H + 16 || (c.life && s.t > c.life)) return true;
      if (p.state === 'play' && Math.hypot(s.x - p.x - 2, s.y - p.y) < c.r + CFG.player.hitR) { if (p.inv > 0) return false; p.hurt(this); return s.kind !== 'debris'; }
      return false;
    });
  }
  updatePickups() {
    const p = this.player;
    this.pickups.update(k => {
      k.t++; k.x += k.vx; k.y += Math.sin(k.t * 0.05) * 0.4; if (k.x < 22) k.vx = 0.4; if (k.x > W - 22) k.vx = -0.4;
      const dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy); if (p.state === 'play' && d < 46) { k.x += dx / d * 1.3; k.y += dy / d * 1.3; }
      if ((p.state === 'play' || p.state === 'leave') && d < 21) { p.give(k.kind, this); this.fx.burst(k.x, k.y, 14, ['#ffffff', '#b8fbff', '#35c6e8'], 2.4, 22); return true; }
      if (k.t > CFG.power.bubbleLife) { this.fx.burst(k.x, k.y, 8, ['#b8fbff'], 1.4, 18); return true; }
      return false;
    });
  }

  /* ---- drawing ---- */
  draw(g) {
    const sc = [0, 0.6, 1][settings.shake], k = this.shakeV * sc * 0.5, ox = k ? Math.round(rand(-k, k)) : 0, oy = k ? Math.round(rand(-k, k)) : 0;
    g.save(); g.translate(ox, oy);
    drawBackground(g, this.bg, this.scroll, this.t);
    if (ox || oy) { g.fillStyle = '#04060c'; if (ox > 0) g.fillRect(-ox, -oy, ox, H + 20); if (oy > 0) g.fillRect(-ox, -oy, W + 20, oy); if (ox < 0) g.fillRect(W, -oy, -ox, H + 20); if (oy < 0) g.fillRect(-ox, H, W + 20, -oy); }
    for (const m of this.motes) { const x = ((m.x - this.scroll * m.v * 0.6) % W + W) % W, y = (m.y + Math.sin(this.t * 0.012 + m.p) * 9 + H) % H; g.fillStyle = this.bg.mote[m.v > 0.6 ? 0 : 1]; g.fillRect(x | 0, y | 0, 1, 1); }
    if (this.boss) this.boss.draw(g, this);
    this.enemies.each(e => { if (!e.dead) drawEnemy(g, e, this.art); });
    this.fx.drawZones(g);
    this.pickups.each(p => { if (p.t > CFG.power.bubbleLife - 150 && (p.t >> 3) & 1) return; const it = this.art.items; draw(g, it.icon[p.kind], p.x, p.y); draw(g, it.bubble[(p.t >> 3) & 7], p.x, p.y); });
    this.player.draw(g, this);
    const it = this.art.items;
    this.bolts.each(b => { if (b.kind === 'seek') { g.fillStyle = '#8a3018'; g.fillRect((b.x | 0) - 2, (b.y | 0) - 2, 5, 5); g.fillStyle = '#ffd080'; g.fillRect((b.x | 0) - 1, (b.y | 0) - 1, 3, 3); } else draw(g, (b.zap ? it.zap : it.bolt)[(b.t >> 1) & 1], b.x, b.y); });
    this.shots.each(s => {
      if (s.kind === 'spear') { const sp = this.art.enemies.spear, a = Math.atan2(s.vy, s.vx) + Math.PI; g.save(); g.translate(Math.round(s.x), Math.round(s.y)); g.rotate(Math.round(a * 16 / Math.PI) * Math.PI / 16); g.drawImage(sp.c, -sp.ox + 6, -sp.oy); g.restore(); }
      else if (s.kind === 'debris') draw(g, it.debris[(s.x | 0) % 3], s.x, s.y);
      else { const f = it[s.kind]; draw(g, f[(s.t >> 3) % f.length], s.x, s.y); }
    });
    this.fx.draw(g);
    drawBackground(g, this.bg, this.scroll, this.t, true);
    if (this.wave) { const v = this.wave; for (const [d, c] of [[0, '#ffffff'], [5, '#b8fbff'], [11, '#35c6e8'], [18, '#0f6a8a']]) { g.fillStyle = c; const r = v.r - d; if (r > 0) for (let i = 0; i < 240; i++) { const a = i / 240 * TAU, x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r + Math.sin(a * 14) * 3; if (x > -4 && x < W && y > -4 && y < H) g.fillRect(x | 0, y | 0, 4, 4); } } }
    if (this.boss && this.boss.drawOver) this.boss.drawOver(g);
    g.restore();
    if (this.flashV > 0) { g.globalAlpha = Math.min(1, this.flashV) * (settings.reduceFlash ? 0.18 : 0.8); g.fillStyle = this.flashC; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
}
