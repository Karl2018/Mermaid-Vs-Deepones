import { W, H, CFG } from '../config.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { settings, save, scores } from '../core/storage.js';
import { draw } from '../gfx/pixel.js';
import { text, logo } from '../gfx/font.js';
import { getBackground, drawBackground } from '../gfx/backgrounds.js';
import { Menu, optionsMenu, panel } from './menu.js';

let art = null;
const logos = () => art || (art = { a: logo('Mermaid', ['#8a2a5c', '#d2578e', '#f79ab0', '#ffd87a', '#fff4c0'], 4), v: logo('vs', ['#8a5a1e', '#e0a838', '#fff2a8'], 2), b: logo('Deepones', ['#0e3a3a', '#1a6a58', '#3fa36c', '#8fdc84', '#e0ffa8'], 4, '#04140e') });
export const DIFFS = ['easy', 'normal', 'hard'];

export class Title {
  constructor(game, page = 'main') { this.game = game; this.t = 0; this.page = page; this.idle = 0; audio.play('title'); this.build(); }
  build() {
    const g = this.game, home = () => { this.page = 'main'; };
    this.main = new Menu([
      { label: 'Start game', act: () => g.go('intro') },
      { label: () => `Difficulty: ${CFG.difficulty[settings.difficulty].label}`, adj: d => { settings.difficulty = DIFFS[(DIFFS.indexOf(settings.difficulty) + d + 3) % 3]; save(); } },
      { label: 'Controls', act: () => { this.page = 'help'; } }, { label: 'High scores', act: () => { this.page = 'scores'; } },
      { label: 'Options', act: () => { this.page = 'options'; this.opts.i = 0; } }, { label: 'Credits', act: () => g.go('credits', { from: 'title' }) },
    ], { y: 119, gap: 13 });
    this.opts = optionsMenu(home, 74);
  }
  update() {
    this.t++; const m = this.page === 'main' ? this.main : this.page === 'options' ? this.opts : null;
    if (m) { m.update(); return; }
    if (this.t > 10 && (input.hit.fire || input.hit.ok || input.hit.back || input.hit.pause || input.pointer.click)) { audio.sfx('back'); this.page = 'main'; }
  }
  draw(g) {
    const A = this.game.art, t = this.t; drawBackground(g, getBackground(2), t * 0.4, t);
    // Dagon looms out of the dark; only his eyes are truly lit
    const y = 34 + Math.sin(t * 0.02) * 3; g.globalAlpha = 0.42; draw(g, A.dagon.torso, 236, y); draw(g, A.dagon.head[t % 420 > 340 ? 1 : 0], 316, y + 42); g.globalAlpha = 1;
    const e = 0.6 + 0.4 * Math.sin(t * 0.05); g.globalAlpha = e; g.fillStyle = '#ffc828'; g.fillRect(297, y + 20 | 0, 6, 10); g.fillRect(295, y + 22 | 0, 10, 6); g.globalAlpha = 1;
    draw(g, A.portrait, -14, 88 + Math.sin(t * 0.025) * 2);
    drawBackground(g, getBackground(2), t * 0.4, t, true);
    const L = logos(), k = Math.min(1, t / 40), s = (1 - k) * (1 - k);
    if (this.page === 'main') {
      g.drawImage(L.a, Math.round(W / 2 - L.a.width / 2 - s * 300), 8); g.drawImage(L.b, Math.round(W / 2 - L.b.width / 2 + s * 300), 58); if (k === 1) g.drawImage(L.v, Math.round(W / 2 - L.v.width / 2), 41);
      this.main.draw(g); if (!audio.ready) text(g, 'Press any key for sound', W / 2, 204, '#8ab0c8', 0.5); else text(g, `Best ${scores[0].score}`, W / 2, 204, '#8ab0c8', 0.5);
      return;
    }
    panel(g, 62, 22, 260, 174, 0.93); const head = s => text(g, s, W / 2, 34, '#ff9df0', 0.5);
    if (this.page === 'options') { head('Options'); text(g, 'Left and right to change', W / 2, 50, '#7890a8', 0.5); this.opts.draw(g); }
    if (this.page === 'scores') {
      head('Hall of the reef'); scores.forEach((s, i) => { const Y = 62 + i * 19, c = i === 0 ? '#ffe07a' : '#d8ecf8'; text(g, `${i + 1}`, 96, Y, c); text(g, s.name, 122, Y, c); text(g, s.score, 232, Y, c, 1); text(g, s.level > 3 ? 'Clear' : `Lv ${s.level}`, 288, Y, '#8ab0c8', 1); });
      text(g, 'Press fire to return', W / 2, 180, '#7890a8', 0.5);
    }
    if (this.page === 'help') {
      head('Controls'); const rows = [['Move', 'Arrows / WASD'], ['Fire (hold)', 'Space / Z'], ['Throw trident', 'Hold X, release'], ['Tidal bomb', 'C'], ['Pause / Mute', 'P or Esc / M']];
      rows.forEach(([a, b], i) => { text(g, a, 78, 54 + i * 14, '#ffe07a'); text(g, b, 306, 54 + i * 14, '#d8ecf8', 1); });
      text(g, 'Gamepad: stick, A fire, X throw, B bomb', W / 2, 128, '#8ab0c8', 0.5);
      const it = A.items.icon; ['prong', 'lightning', 'seahorse', 'shield', 'swift', 'heart', 'bomb'].forEach((n, i) => { draw(g, it[n], 90 + i * 34, 148); draw(g, A.items.bubble[(t >> 3) & 7], 90 + i * 34, 148); });
      text(g, 'Pop marked foes and grab their bubbles', W / 2, 166, '#d8ecf8', 0.5); text(g, 'Press fire to return', W / 2, 181, '#7890a8', 0.5);
    }
  }
}
