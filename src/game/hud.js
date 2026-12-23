import { CFG, W, H } from '../config.js';
import { draw } from '../gfx/pixel.js';
import { text } from '../gfx/font.js';

const NAMES = { young: 'Shoggoth Spawn', split: 'The Sundered Shoggoth', elder: 'Elder Shoggoth', dagon: 'Father Dagon' };

/** Score, hearts, lives, bombs, combo, active power-ups with timers, and the boss bar. */
export function drawHud(g, w) {
  const p = w.player, I = w.art.items.hud;
  for (let i = 0; i < CFG.player.hearts; i++) draw(g, i < p.hearts ? I.heart : I.heartOff, 9 + i * 10, 9);
  draw(g, I.life, 46, 9); text(g, 'x' + Math.max(0, p.lives), 52, 6);
  draw(g, I.bomb, 75, 9); text(g, 'x' + p.bombs, 81, 6, '#b8fbff');
  text(g, String(p.score).padStart(7, '0'), W / 2, 6, '#ffffff', 0.5);
  if (p.chain > 1) {
    const m = p.mult, c = m >= 6 ? '#ff7a80' : m >= 3 ? '#ffb765' : '#ffe07a', s = `x${m} ${p.chain} chain`;
    text(g, s, W / 2, 17, c, 0.5); const bw = Math.round(40 * p.chainT / CFG.player.comboWindow); g.fillStyle = '#120a24'; g.fillRect(W / 2 - 21, 26, 42, 3); g.fillStyle = c; g.fillRect(W / 2 - 20, 27, bw, 1);
  }
  // Power-ups, right-aligned: icon plus level pips, shield charges or a draining timer
  let x = W - 6;
  const slot = (icon, n, max, frac) => {
    x -= 15; g.fillStyle = '#0a0a1ccc'; g.fillRect(x, 3, 14, 16); g.fillStyle = '#4a86d8'; g.fillRect(x, 3, 14, 1); g.fillRect(x, 18, 14, 1); draw(g, I[icon], x + 7, 9);
    if (frac !== undefined) { g.fillStyle = '#35c6e8'; g.fillRect(x + 2, 15, Math.ceil(10 * frac), 2); } else for (let i = 0; i < max; i++) { g.fillStyle = i < n ? '#ffe07a' : '#3a3a5c'; g.fillRect(x + 7 - max * 2 + i * 4, 15, 3, 2); }
  };
  if (p.swift > 0) { slot('swift', 0, 0, p.swift / CFG.power.swiftTime); text(g, Math.ceil(p.swift / 60), x + 7, 21, '#b8fbff', 0.5); }
  if (p.shield > 0) slot('shield', p.shield, CFG.power.shieldHits);
  for (const k of ['seahorse', 'lightning', 'prong']) { const n = p.level(k); if (n) slot(k, n, CFG.power.maxLevel[k]); }

  const b = w.boss;
  if (b && b.state !== 'enter' && !b.dying) {
    const f = b.hp / b.max, shown = b.shown || 0;
    const big = b.id === 'dagon', bw = big ? 260 : 180, bx = (W - bw) / 2, y = H - 10, bh = big ? 6 : 4;
    g.fillStyle = '#05030c'; g.fillRect(bx - 2, y - 2, bw + 4, bh + 4); g.fillStyle = '#e0a838'; g.fillRect(bx - 2, y - 2, bw + 4, 1); g.fillRect(bx - 2, y + bh + 1, bw + 4, 1); g.fillRect(bx - 2, y - 2, 1, bh + 4); g.fillRect(bx + bw + 1, y - 2, 1, bh + 4);
    g.fillStyle = '#ffe07a'; g.fillRect(bx, y, Math.round(bw * Math.max(0, shown)), bh);
    const fw = Math.round(bw * Math.min(f, Math.max(shown, 0))); g.fillStyle = b.rage ? '#ff4a3a' : '#e03a4a'; g.fillRect(bx, y, fw, bh); g.fillStyle = '#ff9a94'; g.fillRect(bx, y, fw, 1); g.fillStyle = '#7a1430'; g.fillRect(bx, y + bh - 1, fw, 1);
    if (big) { g.fillStyle = '#05030c'; for (const k of [CFG.boss.dagon.phase2, CFG.boss.dagon.phase3]) g.fillRect(bx + Math.round(bw * k), y, 1, bh); }
    text(g, NAMES[b.id], W / 2, y - 12, '#ffd0a0', 0.5);
  }
}
