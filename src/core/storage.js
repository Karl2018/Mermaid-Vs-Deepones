// Settings and high scores. Falls back to memory when localStorage is blocked or full.
const KEY = 'mermaid-vs-deepones.v1';
const DEFAULTS = {
  settings: { music: 7, sfx: 8, mute: false, shake: 2, reduceFlash: false, crt: false, difficulty: 'normal' },
  scores: [
    { name: 'NER', score: 60000, level: 4 }, { name: 'CRL', score: 40000, level: 3 }, { name: 'PRL', score: 25000, level: 3 },
    { name: 'KLP', score: 12000, level: 2 }, { name: 'EEL', score: 5000, level: 1 },
  ],
};
const clone = o => JSON.parse(JSON.stringify(o));
const data = clone(DEFAULTS);
export let persistent = true;
try {
  const raw = localStorage.getItem(KEY), d = raw && JSON.parse(raw);
  if (d && typeof d === 'object') {
    for (const k in data.settings) if (d.settings && typeof d.settings[k] === typeof data.settings[k]) data.settings[k] = d.settings[k];
    if (Array.isArray(d.scores)) {
      const ok = d.scores.filter(s => s && typeof s.name === 'string' && Number.isFinite(s.score)).slice(0, 5);
      if (ok.length) data.scores = ok.map(s => ({ name: s.name.slice(0, 3), score: s.score, level: s.level | 0 }));
    }
    data.settings.music = Math.min(10, Math.max(0, data.settings.music | 0)); data.settings.sfx = Math.min(10, Math.max(0, data.settings.sfx | 0));
    data.settings.shake = Math.min(2, Math.max(0, data.settings.shake | 0));
    if (!['easy', 'normal', 'hard'].includes(data.settings.difficulty)) data.settings.difficulty = 'normal';
  }
} catch { persistent = false; }

export const settings = data.settings;
export const scores = data.scores;
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); persistent = true; } catch { persistent = false; }
}
export const qualifies = score => score > 0 && (scores.length < 5 || score > scores[scores.length - 1].score);
/** Insert a score and return its rank (0-based). */
export function addScore(name, score, level) {
  const e = { name, score, level };
  scores.push(e); scores.sort((a, b) => b.score - a.score); scores.length = Math.min(scores.length, 5);
  save();
  return scores.indexOf(e);
}
