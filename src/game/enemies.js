// Behaviour table for every regular enemy and hazard. Each entry has init, update and frame.
import { CFG, H } from '../config.js';
import { clamp, rand, TAU, hit } from '../core/util.js';
import { audio } from '../core/audio.js';
import { settings } from '../core/storage.js';
import { draw } from '../gfx/pixel.js';
import { text } from '../gfx/font.js';

const E = CFG.enemies;
const loop = (e, n, s) => (e.t / s | 0) % n;
const offLeft = e => e.x < -40;

export const KINDS = {
  swimmer: {
    init(e, o) { e.amp = o.amp ?? 24; e.freq = o.freq ?? E.swimmer.freq; e.ph = o.phase ?? 0; e.shootAt = Math.random() < E.swimmer.fireChance * e.w.diff.rate ? rand(60, 150) | 0 : -1; },
    update(e, w) {
      e.x -= E.swimmer.speed; e.y = clamp(e.by + Math.sin(e.t * e.freq + e.ph) * e.amp, 22, H - 20);
      if (e.t === e.shootAt && e.x > 90 && e.x > w.player.x) w.aim('orb', e.x - 10, e.y, 1.9);
      return offLeft(e);
    },
    frame: e => loop(e, 4, 7),
  },
  spearman: {
    init(e) { e.stop = rand(250, 335); e.throws = 0; e.go('in'); },
    update(e, w) {
      const c = E.spearman; e.y = clamp(e.y + Math.sin(e.t * 0.04) * 0.25, 24, 186);
      if (e.state === 'in') { e.x -= c.speed; if (e.x <= e.stop) e.go('wait'); }
      else if (e.state === 'wait') { e.y += clamp(w.player.y - e.y, -0.4, 0.4); if (e.st > c.wait / w.diff.rate) e.go('aim'); }
      else if (e.state === 'aim') {
        if (e.st === 1) audio.sfx('warn');
        if (e.st > c.aim * w.diff.warn) { w.aim('spear', e.x - 16, e.y - 4, c.spear); audio.sfx('spear'); e.go(++e.throws >= c.throws ? 'last' : 'rec'); }
      } else if (e.state === 'rec') { if (e.st > c.recover) e.go('wait'); }
      else if (e.st > 30) { e.x -= c.speed * 1.3; }
      return offLeft(e);
    },
    frame: e => (e.state === 'aim' ? 4 : (e.state === 'rec' || e.state === 'last') && e.st < 22 ? 5 : loop(e, 4, 9)),
    warn: e => e.state === 'aim',
  },
  charger: {
    init(e) { e.go('in'); },
    update(e, w) {
      const c = E.charger;
      if (e.state === 'in') { e.x -= c.speed; if (e.x <= c.holdAt) e.go('track'); }
      else if (e.state === 'track') { e.y += clamp(w.player.y - e.y, -c.track, c.track); if (e.st > c.trackTime) { e.go('warn'); w.fx.zone(0, e.y - 9, e.x - 14, 18, c.warn * w.diff.warn); audio.sfx('warn'); } }
      else if (e.state === 'warn') { e.x += 0.3; e.jx = (e.st & 2) - 1; if (e.st > c.warn * w.diff.warn) { e.jx = 0; e.go('dash'); audio.sfx('dash'); } }
      else { e.x -= c.dash; if (e.st % 2 === 0) w.fx.bubble(e.x + 18, e.y); }
      return offLeft(e);
    },
    frame: e => (e.state === 'dash' ? 6 + ((e.t >> 2) & 1) : e.state === 'warn' ? 4 + ((e.t >> 2) & 1) : loop(e, 4, 7)),
    warn: e => e.state === 'warn',
  },
  priest: {
    init(e) { e.stop = rand(285, 325); e.go('in'); },
    update(e, w) {
      const c = E.priest; e.y = clamp(e.by + Math.sin(e.t * 0.025) * 22, 30, 184);
      if (e.t > 1500) { e.x -= 1.2; return offLeft(e); }
      if (e.state === 'in') { e.x -= c.speed; if (e.x <= e.stop) e.go('idle'); }
      else if (e.state === 'idle') { if (e.st > c.castEvery / w.diff.rate) { e.go('cast'); audio.sfx('charge'); } }
      else {
        w.fx.part(e.x - 12 + rand(-10, 10), e.y - 12 + rand(-10, 10), 0, 0, 8, '#3df0a0');
        if (e.st > c.cast * w.diff.warn) { for (const a of [-0.5, 0, 0.5]) w.aim('curse', e.x - 12, e.y - 11, c.orbSpeed, a); audio.sfx('enemyShot'); e.go('idle'); }
      }
      if (e.t % 6 === 0) w.enemies.each(o => { if (o !== e && o.type !== 'priest' && o.type !== 'mine' && Math.hypot(o.x - e.x, o.y - e.y) < c.range) o.ward = 10; });
      return false;
    },
    frame: e => (e.state === 'cast' ? 4 + ((e.t >> 3) & 1) : loop(e, 4, 11)),
    warn: e => e.state === 'cast',
  },
  diver: {
    init(e, o) { e.dir = o.mode === 'rise' ? -1 : 1; e.y = e.dir > 0 ? -30 : H + 30; e.go('warn'); e.fired = false; },
    update(e, w) {
      const c = E.diver;
      if (e.state === 'warn') { // bubbles and a marked column show where it will appear
        if (e.st === 1) { w.fx.zone(e.x - 11, e.dir > 0 ? 0 : H - 74, 22, 74, c.warn * w.diff.warn, 1); audio.sfx('warn'); }
        if (e.st % 4 === 0) w.fx.bubble(e.x, e.dir > 0 ? 14 : H - 14);
        if (e.st > c.warn * w.diff.warn) e.go('move'); return false;
      }
      e.y += e.dir * c.speed; e.x += Math.sin(e.t * 0.05) * 0.4 - 0.25;
      if (!e.fired && (e.y - 108) * e.dir > -30) { e.fired = true; for (const a of [-0.35, 0, 0.35]) w.aim('star', e.x - 8, e.y - 6, c.shot, a); audio.sfx('enemyShot'); }
      return e.dir > 0 ? e.y > H + 34 : e.y < -34;
    },
    frame: e => loop(e, 4, 9), hidden: e => e.state === 'warn',
  },
  angler: {
    init(e) { e.go('cruise'); },
    update(e, w) {
      const c = E.angler, p = w.player;
      if (e.state === 'cruise') { e.x -= c.speed; e.y = clamp(e.y + Math.sin(e.t * 0.03) * 0.3, 26, 184); if (e.st > 40 && e.x - p.x > 20 && e.x - p.x < c.sight && Math.abs(p.y - e.y) < 34) { e.go('warn'); audio.sfx('warn'); w.fx.zone(e.x - 150, e.y - 14, 135, 28, c.warn * w.diff.warn); } }
      else if (e.state === 'warn') { e.x += 0.35; if (e.st > c.warn * w.diff.warn) { e.go('lunge'); audio.sfx('dash'); } }
      else { e.x -= c.lunge * (1 - e.st / c.lungeTime * 0.6); if (e.st > c.lungeTime) e.go('cruise'); }
      return offLeft(e);
    },
    frame: e => (e.state !== 'cruise' ? 4 + ((e.t >> 2) & 1) : loop(e, 4, 9)), warn: e => e.state === 'warn',
  },
  jelly: {
    init(e) { e.ph = rand(TAU); },
    update(e) { const p = Math.max(0, Math.sin(e.t * 0.07 + e.ph)); e.x -= E.jelly.speed; e.y = clamp(e.y - p * 0.9 + 0.29, 20, 190); return offLeft(e); },
    frame: e => ((e.t * 0.07 + e.ph) / TAU * 6 | 0) % 6,
  },
  mine: {
    init(e) { e.go('drift'); },
    update(e, w) {
      const c = E.mine; e.x -= c.speed; e.y += Math.sin(e.t * 0.035 + e.by) * 0.25;
      if (e.state === 'drift') { if (Math.hypot(w.player.x - e.x, w.player.y - e.y) < c.near && w.player.state === 'play') { e.go('fuse'); audio.sfx('warn'); } }
      else { if (e.st % 14 === 0) audio.sfx('tink'); if (e.st > c.fuse * w.diff.warn) { for (let i = 0; i < c.shards; i++) { const a = i / c.shards * TAU; w.shot('shard', e.x, e.y, Math.cos(a) * c.shardSpeed, Math.sin(a) * c.shardSpeed); } w.killEnemy(e, false); return true; } }
      return offLeft(e);
    },
    frame: e => (e.state === 'fuse' ? (e.t >> 2) & 1 : (e.t >> 4) & 1), warn: e => e.state === 'fuse',
    /** Shooting a mine sets it off among its neighbours, without shards. */
    onKill(e, w) { const c = E.mine; w.fx.explode(e.x, e.y, 2.5); w.shake(3); w.enemies.each(o => { if (o !== e && !o.dead && hit(o.x, o.y, o.hw, o.hh, e.x, e.y, c.blast, c.blast)) w.damageEnemy(o, c.blastDamage); }); },
  },
};
function go(s) { this.state = s; this.st = 0; }
export const makeEnemy = () => ({ go });
/** Prepare a pooled enemy object for use. */
export function initEnemy(e, w, type, x, y, o) {
  const c = E[type];
  Object.assign(e, { w, type, x, y, by: y, t: 0, st: 0, state: '', hw: c.hw, hh: c.hh, hp: c.hp * w.diff.hp * CFG.levelHp[w.levelIndex], score: c.score, drop: o.drop || null, flash: 0, ward: 0, dead: false, jx: 0, triCd: 0, amp: 0, ph: 0, fired: false, dir: 1 });
  KINDS[type].init(e, o);
}
export function drawEnemy(g, e, art) {
  const K = KINDS[e.type];
  if (K.hidden && K.hidden(e)) return;
  const x = e.x + e.jx, it = art.items;
  draw(g, art.enemies[e.type][K.frame(e)], x, e.y, e.flash > 0 && !settings.reduceFlash);
  if (e.drop) { // marked carrier: orbiting glints and a floating emblem
    draw(g, it.hud[e.drop], x, e.y - e.hh - 9 + Math.sin(e.t * 0.1) * 1.5);
    for (let i = 0; i < 6; i++) { const a = e.t * 0.08 + i / 6 * TAU; g.fillStyle = i & 1 ? '#fff0a0' : '#ffffff'; g.fillRect(Math.round(x + Math.cos(a) * (e.hw + 8)), Math.round(e.y + Math.sin(a) * (e.hh + 6)), 2, 2); }
  }
  if (e.ward > 0) { g.fillStyle = '#3df0a0'; const n = 26; for (let i = 0; i < n; i++) if ((i + (e.t >> 2)) % 3) { const a = i / n * TAU; g.fillRect(Math.round(x + Math.cos(a) * (e.hw + 6)), Math.round(e.y + Math.sin(a) * (e.hh + 5)), 1 + (i & 1), 1); } }
  if (K.warn && K.warn(e) && e.st % 14 < 10) text(g, '!', x, e.y - e.hh - 13, '#ffe07a', 0.5);
}
