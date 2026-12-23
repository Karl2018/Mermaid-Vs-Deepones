// One run of the game: level scripting, boss flow, checkpoints, continues and pause.
import { CFG, W, H } from '../config.js';
import { clamp } from '../core/util.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { settings } from '../core/storage.js';
import { text, textWidth, logo } from '../gfx/font.js';
import { drawHud } from '../game/hud.js';
import { LEVELS, BOSS_INFO } from '../data/levels.js';
import { Menu, optionsMenu, panel } from './menu.js';

const GIFTS = ['prong', 'lightning', 'seahorse', 'shield', 'swift', 'heart', 'bomb', 'prong', 'lightning', 'seahorse'];
const big = {}; const title = (s, r) => big[s] || (big[s] = logo(s, r || ['#8a5a1e', '#e0a838', '#ffe07a', '#fff8d0'], 4));

export class Play {
  constructor(game, o = {}) {
    this.game = game; this.w = game.world; this.diff = settings.difficulty; this.continues = CFG.player.continues; this.paused = false; this.gift = 0;
    this.w.player.reset(); this.w.slowT = 0; this.load(o.level || 0); if (o.boss) this.skipToBoss(o.boss);
  }
  get L() { return LEVELS[this.level]; }
  /** Fresh start of a level with the current player state. */
  load(i) {
    this.level = i; this.w.setLevel(i, this.diff); this.w.player.enter(150); this.clock = 0; this.ev = 0; this.spawners = []; this.set('card'); this.hold = 0; this.msg = null; this.bossId = null;
    audio.play(this.L.music); this.mark();
  }
  set(s) { this.state = s; this.t = 0; }
  mark() { this.cp = { level: this.level, clock: this.clock, ev: this.ev, snap: this.w.player.save() }; }
  /** Rebuild the world from the last checkpoint. Everything transient is discarded. */
  restore(fresh) {
    const c = this.cp, p = this.w.player; this.level = c.level; this.w.setLevel(c.level, this.diff); p.load(c.snap); p.inv = 150;
    if (fresh) { p.lives = CFG.player.lives; p.hearts = CFG.player.hearts; p.bombs = Math.max(p.bombs, CFG.player.bombs); if (!p.stack.length) p.stack.push('prong'); }
    this.clock = c.clock; this.ev = c.ev; this.spawners = []; this.hold = 0; this.msg = null; this.bossId = null; this.paused = false; audio.dim(false);
    audio.play(this.L.music); this.set(c.clock > 0 ? 'run' : 'card'); if (fresh) this.mark();
  }
  skipToBoss(id) { // debug
    for (let i = 0; i < 3; i++) { const k = LEVELS[i].events.findIndex(e => e.boss === id); if (k >= 0) { this.load(i); this.ev = k; this.clock = LEVELS[i].events[k].t; this.mark(); this.set('run'); return; } }
  }

  update() {
    if (this.game.debug) this.debugKeys();
    if (this.paused) { this.menu.update(); return; }
    if (input.hit.pause && this.state !== 'continue' && this.state !== 'over') { this.pause(); return; }
    this.t++; const w = this.w, p = w.player;
    this['on_' + this.state](w, p);
  }
  pause() {
    if (this.paused || this.state === 'continue' || this.state === 'over') return; this.paused = true; audio.dim(true); audio.sfx('back');
    const main = () => { this.menu = new Menu([
      { label: 'Resume', act: resume }, { label: 'Retry from checkpoint', act: () => this.restore(false) }, { label: 'Options', act: () => { this.menu = optionsMenu(main, 72); } },
      { label: 'Quit to title', act: () => { audio.dim(false); this.w.clear(); this.game.go('title'); } },
    ], { y: 88, gap: 16, back: resume }); };
    const resume = () => { this.paused = false; audio.dim(false); }; main();
  }
  on_card(w, p) { w.update(); if (this.t > 170) this.set('run'); }
  on_run(w, p) {
    this.script(w); w.update(); this.mortal(w, p);
  }
  on_warning(w, p) {
    w.update(); const long = this.bossId === 'dagon';
    if (this.t === 1) { audio.stop(); audio.sfx('siren'); } if (this.t === 130 && long) audio.sfx('siren');
    if (this.t > (long ? 260 : 150)) { audio.play(BOSS_INFO[this.bossId].music); w.spawnBoss(this.bossId); if (this.dagonAt !== undefined) { w.boss.hp = w.boss.max * this.dagonAt; delete this.dagonAt; w.boss.quick = true; } this.set('boss'); }
    this.mortal(w, p);
  }
  on_boss(w, p) {
    w.update();
    if (!w.boss) {
      if (p.state === 'dead') { p.lives = 1; p.hearts = 1; p.enter(150); } // she outlived it
      w.addScore(CFG.score.bossBonus, W / 2, 90, false);
      if (this.bossId === 'dagon') { p.state = p.state === 'dying' ? p.state : 'leave'; this.set('won'); return; }
      if (this.ev >= this.L.events.length) { this.set('clear'); audio.play('victory'); return; }
      audio.play(this.L.music); this.bossId = null; this.set('run'); this.mark(); return;
    }
    if (!w.boss.dying) this.mortal(w, p);
  }
  on_clear(w, p) {
    if (this.t > 50 && p.state === 'play') p.state = 'leave'; if (p.state === 'dying') p.lives = Math.max(1, p.lives); w.update();
    if (this.t === 60) { this.bonus = [['Lives', p.lives, CFG.score.livesBonus], ['Hearts', p.hearts, 500], ['Bombs', p.bombs, CFG.score.bombBonus]]; }
    if (this.t > 60 && this.t % 24 === 0) { const b = this.bonus[(this.t - 72) / 24]; if (b) { p.score += b[1] * b[2]; audio.sfx('tally'); } }
    if (this.t > 330 || (this.t > 150 && (input.hit.fire || input.hit.ok))) this.load(this.level + 1);
  }
  on_won(w, p) { w.update(); if (this.t === 1) w.flash(0.6); if (this.t > 170) { p.score += p.lives * CFG.score.livesBonus * 2; const score = p.score; w.clear(); this.game.go('ending', { score }); } }
  on_continue(w, p) {
    const h = input.hit, click = input.pointer.click;
    if (this.t % 60 === 0) audio.sfx('tally');
    if (this.t > 30 && (h.fire || h.ok || (click && input.pointer.x < W / 2))) { this.continues--; audio.sfx('select'); this.restore(true); return; }
    if (this.t > 30 && (h.pause || h.back || click) || this.t > 600) this.over();
  }
  on_over() { if (this.t > 60 && (this.t > 420 || input.hit.fire || input.hit.ok || input.pointer.click)) { const s = this.w.player.score; this.w.clear(); this.game.finish(s, this.level + 1); } }
  over() { this.set('over'); audio.play('gameover'); }
  mortal(w, p) { if (p.state === 'dead') { if (this.continues > 0) { this.set('continue'); audio.play('gameover'); } else this.over(); } }

  /** Run the level's event list and any staggered spawns. */
  script(w) {
    const E = this.L.events, next = E[this.ev];
    for (let i = this.spawners.length - 1; i >= 0; i--) { const s = this.spawners[i]; if (--s.wait > 0) continue; this.emit(w, s.e, s.k); s.wait = s.e.gap || 20; if (++s.k >= (s.e.n || 1)) this.spawners.splice(i, 1); }
    if (next && next.boss && this.clock >= next.t) { // let the field clear before the boss arrives
      if (this.spawners.length || w.enemies.n) { if (++this.hold > 540) w.killAll(); return; }
      this.hold = 0; this.mark(); this.ev++; this.bossId = next.boss; this.set('warning'); w.fx.zones.clear(); return;
    }
    this.clock += 1 / 60;
    while (this.ev < E.length && !E[this.ev].boss && E[this.ev].t <= this.clock) { const e = E[this.ev++]; if (e.msg) this.msg = { s: input.touch ? e.touch : e.msg, t: 210 }; else this.spawners.push({ e, k: 0, wait: 0 }); }
    if (this.msg && --this.msg.t <= 0) this.msg = null;
  }
  emit(w, e, k) {
    const last = k === (e.n || 1) - 1; w.spawn(e.e, e.x !== undefined ? e.x + k * (e.dx || 0) : W + 24, e.y !== undefined ? e.y + k * (e.dy || 0) : 108, { ...e, drop: last ? e.drop : null });
  }

  debugKeys() {
    const w = this.w; for (const c of input.codes) {
      if (/^Digit[1-3]$/.test(c)) { this.paused = false; this.load(+c[5] - 1); }
      const b = { Digit4: 'young', Digit5: 'split', Digit6: 'elder', Digit7: 'dagon', Digit8: 'dagon', Digit9: 'dagon' }[c]; if (b) { this.paused = false; this.skipToBoss(b); if (c === 'Digit8') this.dagonAt = 0.67; if (c === 'Digit9') this.dagonAt = 0.34; }
      if (c === 'KeyI') w.god = !w.god; if (c === 'KeyH') this.game.boxes = !this.game.boxes; if (c === 'KeyG') w.player.give(GIFTS[this.gift++ % GIFTS.length], w); if (c === 'KeyK' && w.boss) w.boss.damage(w.boss.max * 0.1, w, {});
    }
  }

  draw(g) {
    const w = this.w, p = w.player; w.draw(g); if (this.game.boxes) this.boxes(g); if (this.state !== 'won') drawHud(g, w);
    const t = this.t, mid = (s, y, c = '#ffffff') => text(g, s, W / 2, y, c, 0.5), art = (s, y, r) => { const c = title(s, r); g.drawImage(c, Math.round(W / 2 - c.width / 2), Math.round(y)); };
    if (this.msg) { const a = Math.min(1, this.msg.t / 20); const mw = textWidth(this.msg.s) + 16; g.globalAlpha = a * 0.75; g.fillStyle = '#080a20'; g.fillRect(Math.round((W - mw) / 2), 181, mw, 17); g.globalAlpha = a; mid(this.msg.s, 186, '#fff0a0'); g.globalAlpha = 1; }
    if (this.state === 'card') {
      const k = Math.min(1, t / 24) * (t > 146 ? Math.max(0, 1 - (t - 146) / 24) : 1), hh = Math.round(29 * k); g.globalAlpha = 0.8; g.fillStyle = '#080a20'; g.fillRect(0, 100 - hh, W, hh * 2); g.globalAlpha = 1; g.fillStyle = '#e0a838'; g.fillRect(0, 100 - hh, W, 1); g.fillRect(0, 99 + hh, W, 1);
      if (k === 1) { mid(`Level ${this.level + 1}`, 78, '#ff9df0'); const c = big['L' + this.level] || (big['L' + this.level] = logo(this.L.name, ['#8a5a1e', '#e0a838', '#ffe07a', '#fff8d0'], 2)); g.drawImage(c, Math.round(W / 2 - c.width / 2), 90); mid(this.L.sub, 114, '#b8d8e8'); }
    }
    if (this.state === 'warning') {
      const long = this.bossId === 'dagon', k = Math.min(1, t / 14), hh = Math.round((long ? 46 : 28) * k), pulse = settings.reduceFlash ? 0.8 : 0.65 + 0.25 * Math.sin(t * 0.18);
      g.globalAlpha = pulse; g.fillStyle = '#3a0414'; g.fillRect(0, 104 - hh, W, hh * 2); g.globalAlpha = 1;
      for (const y of [104 - hh, 98 + hh]) { g.fillStyle = '#ffb040'; g.fillRect(0, y, W, 6); g.fillStyle = '#120a10'; for (let x = -12; x < W; x += 12) for (let j = 0; j < 6; j++) g.fillRect(x + ((t >> 1) % 12) + j, y + j, 6, 1); }
      if (k === 1) { if (settings.reduceFlash || t % 40 < 30) art('Warning', long ? 70 : 84, ['#7a1430', '#e03a4a', '#ff9a94', '#fff0e0']); if (long) { mid('The sea itself draws back', 112, '#ffd0a0'); mid('Father Dagon rises', 126, '#ffe07a'); } }
    }
    if (this.state === 'clear' && t > 40) { panel(g, 92, 46, 200, 118); art('Clear!', 52); (this.bonus || []).forEach(([n, a, v], i) => { if (t > 72 + i * 24) { text(g, `${n} ${a} x ${v}`, 112, 98 + i * 14, '#b8d8e8'); text(g, a * v, 274, 98 + i * 14, '#ffe07a', 1); } }); if (t > 150) text(g, `Score ${p.score}`, W / 2, 146, '#ffffff', 0.5); }
    if (this.state === 'continue') { panel(g, 68, 44, 248, 128); art('Continue?', 52, ['#5c2088', '#c04fd6', '#ff9df0', '#ffffff']); const n = Math.max(0, 9 - (t / 60 | 0)); g.save(); g.translate(W / 2, 92); g.scale(3, 3); text(g, n, 0, 0, n < 4 ? '#ff7a80' : '#ffe07a', 0.5); g.restore(); mid(`Continues left: ${this.continues}`, 126, '#b8d8e8'); mid(input.touch ? 'Fire: yes    II: no' : 'Fire: yes    Esc: no', 146, '#ffffff'); }
    if (this.state === 'over') { g.globalAlpha = Math.min(0.75, t / 80); g.fillStyle = '#04040e'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; art('Game Over', 70, ['#7a1430', '#e03a4a', '#ff9a94', '#fff0e0']); mid('The deep keeps what it takes', 112, '#8ab0c8'); mid(`Score ${p.score}`, 132, '#ffe07a'); }
    if (this.state === 'won') { g.globalAlpha = clamp((t - 90) / 70, 0, 1); g.fillStyle = '#ffffff'; if (settings.reduceFlash) g.fillStyle = '#0a1a2a'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (this.paused) { g.globalAlpha = 0.5; g.fillStyle = '#04040e'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; panel(g, 72, 40, 240, 138); mid(this.menu.items.length > 5 ? 'Options' : 'Paused', 54, '#ff9df0'); this.menu.draw(g); }
    if (this.game.debug) { text(g, `${w.god ? 'God ' : ''}L${this.level + 1} T${this.clock.toFixed(0)}`, 4, 196, '#8af05a'); text(g, '1-3 level 4-9 boss I god H box G gift K hurt', 4, 206, '#8af05a'); }
  }
  boxes(g) {
    const w = this.w, p = w.player; g.lineWidth = 1; const box = (x, y, a, b, c) => { g.strokeStyle = c; g.strokeRect(Math.round(x - a) + 0.5, Math.round(y - b) + 0.5, a * 2, b * 2); }, ring = (x, y, r, c) => { g.strokeStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
    ring(p.x + 2, p.y, CFG.player.hitR, '#00ff00'); w.enemies.each(e => box(e.x, e.y, e.hw, e.hh, '#ff0000')); w.shots.each(s => ring(s.x, s.y, s.c.r, '#ffff00')); w.bolts.each(b => box(b.x, b.y, 5, 3, '#00ffff'));
    if (w.boss) { g.fillStyle = '#ff00ff'; for (let y = 4; y < H; y += 6) for (let x = 4; x < W; x += 6) if (w.boss.touches(x, y, 0)) g.fillRect(x, y, 1, 1); g.fillStyle = '#00ffff'; for (let y = 1; y < H; y += 6) for (let x = 1; x < W; x += 6) { const h = w.boss.hitTest(x, y, 0); if (h && !h.tink) g.fillRect(x, y, 1, 1); } }
  }
}
