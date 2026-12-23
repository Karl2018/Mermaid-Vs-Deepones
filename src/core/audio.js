// Web Audio chip synth: a look-ahead step sequencer plus one-shot sound effects.
import SONGS from './songs.js';
import { settings } from './storage.js';

let ac = null, master, musicBus, sfxBus, duck, delay, delayGain, noise, waves = {}, song = null, wanted = null, timer = 0;
const last = {};
const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function freq(n) { // "c#5" / "bb4"
  let s = SEMI[n[0]], i = 1;
  if (n[i] === '#') { s++; i++; } else if (n[i] === 'b') { s--; i++; }
  return 440 * 2 ** ((s - 9) / 12 + (+n.slice(i) - 4));
}
function chord(name) { // root pitch class plus chord tones, as semitones above C
  const m = /^([A-G])([#b]?)(maj9|m9|m|7|o)?$/.exec(name);
  const root = SEMI[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return { root, tones: { maj9: [0, 4, 11, 14], m9: [0, 3, 10, 14], m: [0, 3, 7, 12], 7: [0, 4, 10, 12], o: [0, 3, 6, 12] }[m[3]] || [0, 4, 7, 12] };
}
const midi = n => 440 * 2 ** ((n - 69) / 12);
const parsed = {};
function compile(name) {
  if (parsed[name]) return parsed[name];
  const s = SONGS[name], lead = s.lead.replace(/\|/g, ' ').trim().split(/\s+/);
  const notes = lead.map((n, i) => {
    if (n === '-' || n === '.') return null;
    let len = 1; while (lead[i + len] === '-') len++;
    return { f: freq(n), len };
  });
  return (parsed[name] = { ...s, notes, ch: s.chords.split(' ').map(chord), dr: s.drums ? s.drums.split('|') : [], total: lead.length });
}

export const audio = {
  get ready() { return !!ac; }, get current() { return wanted; },
  /** Must be called from a user gesture. Safe to call repeatedly. */
  unlock() {
    if (ac) { if (ac.state === 'suspended' && !this.hidden) ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch { return; }
    master = ac.createGain();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    master.connect(comp); comp.connect(ac.destination);
    duck = ac.createGain(); musicBus = ac.createGain(); sfxBus = ac.createGain();
    musicBus.connect(duck); duck.connect(master); sfxBus.connect(master);
    delay = ac.createDelay(1); delayGain = ac.createGain(); delay.connect(delayGain); delayGain.connect(delay); delayGain.connect(musicBus); delayGain.gain.value = 0.3;
    for (const [k, d] of [['p12', 0.125], ['p25', 0.25], ['p50', 0.5]]) {
      const n = 24, re = new Float32Array(n), im = new Float32Array(n);
      for (let i = 1; i < n; i++) re[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * d);
      waves[k] = ac.createPeriodicWave(re, im);
    }
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); let v = 0;
    for (let i = 0; i < d.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; d[i] = v; } // sample-and-hold crunch
    this.apply(); if (ac.state === 'suspended') ac.resume();
    timer = setInterval(pump, 40);
    if (wanted) { const w = wanted; wanted = null; this.play(w); }
  },
  /** Push the volume settings to the mixer. */
  apply() {
    if (!ac) return;
    const t = ac.currentTime;
    master.gain.setTargetAtTime(settings.mute ? 0 : 0.8, t, 0.02);
    musicBus.gain.setTargetAtTime((settings.music / 10) ** 1.5 * 0.75, t, 0.02);
    sfxBus.gain.setTargetAtTime((settings.sfx / 10) ** 1.5 * 0.9, t, 0.02);
  },
  play(name) {
    if (wanted === name) return;
    wanted = name;
    if (!ac) return;
    killVoices();
    song = name ? { s: compile(name), step: 0, t: ac.currentTime + 0.08 } : null;
    if (song) { delay.delayTime.value = Math.min(0.9, 60 / song.s.bpm / 2 * (song.s.echoSteps || 3)); delayGain.gain.value = song.s.echo; }
  },
  stop() { this.play(null); },
  /** Lower the music, e.g. while paused. */
  dim(on) { if (ac) duck.gain.setTargetAtTime(on ? 0.3 : 1, ac.currentTime, 0.05); },
  setHidden(h) { this.hidden = h; if (ac) h ? ac.suspend() : ac.resume(); },
  sfx(name, v = 1) {
    if (!ac || settings.mute || !settings.sfx || ac.state !== 'running') return;
    const t = ac.currentTime, gap = GAP[name] || 0.03;
    if (last[name] && t - last[name] < gap) return;
    last[name] = t; SFX[name](t, v);
  },
};

const voices = new Set();
function killVoices() { for (const v of voices) { try { v.stop(); } catch { /* already ended */ } } voices.clear(); }
function tone(bus, wave, f, t, dur, vol, o = {}) {
  const os = ac.createOscillator(), g = ac.createGain();
  if (waves[wave]) os.setPeriodicWave(waves[wave]); else os.type = wave;
  os.frequency.setValueAtTime(Math.max(20, f), t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
  if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = f * o.vib[1]; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + dur + 0.05); }
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.att || 0.004));
  if (o.sus) { g.gain.setValueAtTime(vol, t + 0.01); g.gain.linearRampToValueAtTime(vol * o.sus, t + dur * 0.8); }
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  os.connect(g); g.connect(bus); if (o.echo) g.connect(delay);
  os.start(t); os.stop(t + dur + 0.02);
  if (bus === musicBus) { voices.add(os); }
  os.onended = () => { voices.delete(os); os.disconnect(); g.disconnect(); };
}
function hiss(bus, t, dur, vol, type, f, to, q = 0.8) {
  const n = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  n.buffer = noise; n.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  n.connect(fl); fl.connect(g); g.connect(bus); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.02);
  if (bus === musicBus) voices.add(n);
  n.onended = () => { voices.delete(n); n.disconnect(); fl.disconnect(); g.disconnect(); };
}
/** Soft swelling chord voice: two detuned saws behind a slowly opening filter. */
function pad(f, t, dur, vol) {
  const g = ac.createGain(), fl = ac.createBiquadFilter(), end = t + dur * 1.25;
  fl.type = 'lowpass'; fl.Q.value = 0.7;
  fl.frequency.setValueAtTime(350, t); fl.frequency.linearRampToValueAtTime(1100, t + dur * 0.5); fl.frequency.linearRampToValueAtTime(350, end);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, end);
  fl.connect(g); g.connect(musicBus);
  let left = 2;
  for (const d of [-6, 6]) {
    const os = ac.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.detune.value = d;
    os.connect(fl); os.start(t); os.stop(end); voices.add(os);
    os.onended = () => { voices.delete(os); os.disconnect(); if (!--left) { fl.disconnect(); g.disconnect(); } };
  }
}
function pump() {
  if (!song || ac.state !== 'running') return;
  const sp = 60 / song.s.bpm / 2;
  if (song.t < ac.currentTime - 0.5) song.t = ac.currentTime + 0.05; // tab was throttled: resync
  while (song && song.t < ac.currentTime + 0.18) { step(song.s, song.step, song.t, sp); song.step++; song.t += sp; if (song.step >= song.s.total) { if (song.s.once) song = null; else song.step = 0; } }
}
function step(s, i, t, sp) {
  const bar = (i / 8) | 0, k = i % 8, c = s.ch[bar % s.ch.length], n = s.notes[i];
  if (n) {
    tone(musicBus, s.wave, n.f, t, n.len * sp * 0.95, s.lw, { sus: 0.6, att: s.att, vib: n.len > 2 ? [5.5, 0.006] : 0, echo: true });
    if (s.harm) { // nearest chord tone under the melody
      const m = Math.round(69 + 12 * Math.log2(n.f / 440)); let h = m - 3;
      while (!c.tones.some(q => ((c.root + q) % 12 + 12) % 12 === ((h % 12) + 12) % 12)) h--;
      tone(musicBus, 'p50', midi(h), t, n.len * sp * 0.9, s.lw * 0.4, { sus: 0.5 });
    }
  }
  const b = s.bass[k], root = 36 + ((c.root + 12) % 12) - (((c.root + 12) % 12) > 7 ? 12 : 0);
  if (b !== '.') tone(musicBus, 'triangle', midi(root + (b === 'o' ? 12 : b === '5' ? c.tones[2] : 0)), t, sp * (s.bassLen || 1.1), s.bassVol, { sus: 0.7 });
  const a = s.arp[k];
  if (a !== '.') for (let j = 0; j < 2; j++) tone(musicBus, s.arpWave || 'p12', midi(60 + ((c.root + 12) % 12) + c.tones[(+a + j) % 4]), t + j * sp / 2, sp * (s.arpLen || 0.45), s.arpVol, { echo: s.arpEcho });
  if (s.padVol && k === 0) for (const q of c.tones) pad(midi(48 + ((c.root + 12) % 12) + q), t, sp * 8, s.padVol);
  if (s.dr.length && bar >= (s.drumFrom || 0)) {
    const d = s.dr[bar % s.dr.length][k];
    if (d === 'k') { tone(musicBus, 'sine', 150, t, 0.13, 0.5, { to: 38 }); }
    else if (d === 's') { hiss(musicBus, t, 0.12, 0.2, 'bandpass', 1900, 900, 0.6); tone(musicBus, 'triangle', 220, t, 0.07, 0.2, { to: 110 }); }
    else if (d === 't') tone(musicBus, 'sine', 210, t, 0.16, 0.35, { to: 80 });
    else if (d === 'h') hiss(musicBus, t, 0.035, 0.08, 'highpass', 7000);
    else if (d === 'o') hiss(musicBus, t, 0.12, 0.08, 'highpass', 6000);
  }
}

const GAP = { shot: 0.05, hit: 0.05, tink: 0.07, zap: 0.07, explode: 0.05, roar: 0.4, enemyShot: 0.06, warn: 0.2 };
const seq = (t, ns, d, w, v) => ns.forEach((n, i) => tone(sfxBus, w, freq(n), t + i * d, d * 1.6, v));
const SFX = {
  shot(t) { tone(sfxBus, 'p25', 1150, t, 0.07, 0.09, { to: 520 }); },
  horse(t) { tone(sfxBus, 'p12', 780, t, 0.08, 0.06, { to: 1250 }); },
  zap(t) { tone(sfxBus, 'sawtooth', 1900, t, 0.09, 0.07, { to: 240 }); hiss(sfxBus, t, 0.07, 0.1, 'highpass', 3500); },
  charge(t) { tone(sfxBus, 'p25', 200, t, 0.65, 0.08, { to: 900 }); },
  charged(t) { seq(t, ['e6', 'b6'], 0.05, 'p25', 0.12); },
  throw(t) { hiss(sfxBus, t, 0.3, 0.3, 'bandpass', 600, 3200, 1.4); tone(sfxBus, 'p50', 260, t, 0.28, 0.16, { to: 1100 }); },
  catch(t) { seq(t, ['g5', 'd6'], 0.04, 'p25', 0.12); },
  hit(t) { hiss(sfxBus, t, 0.05, 0.16, 'bandpass', 2300, 1200, 1); tone(sfxBus, 'p50', 330, t, 0.05, 0.08, { to: 180 }); },
  tink(t) { tone(sfxBus, 'p12', 2100, t, 0.06, 0.09, { to: 1700 }); },
  explode(t) { hiss(sfxBus, t, 0.34, 0.42, 'lowpass', 2600, 160); tone(sfxBus, 'sine', 190, t, 0.25, 0.32, { to: 40 }); },
  bigboom(t) { hiss(sfxBus, t, 1.1, 0.75, 'lowpass', 3000, 70); tone(sfxBus, 'sine', 130, t, 0.9, 0.6, { to: 24 }); hiss(sfxBus, t + 0.12, 0.6, 0.35, 'lowpass', 1200, 90); },
  pickup(t) { seq(t, ['c5', 'e5', 'g5', 'c6', 'e6'], 0.055, 'p25', 0.14); },
  heart(t) { seq(t, ['g5', 'c6', 'g6'], 0.08, 'triangle', 0.3); },
  shield(t) { tone(sfxBus, 'p12', 1500, t, 0.22, 0.12, { to: 700 }); tone(sfxBus, 'triangle', 760, t, 0.22, 0.2, { to: 380 }); },
  hurt(t) { tone(sfxBus, 'sawtooth', 640, t, 0.28, 0.22, { to: 110 }); hiss(sfxBus, t, 0.16, 0.22, 'bandpass', 1400, 500); },
  death(t) { seq(t, ['b5', 'g5', 'e5', 'c5', 'a4', 'f4'], 0.1, 'p25', 0.18); },
  bomb(t) { hiss(sfxBus, t, 1.3, 0.75, 'lowpass', 400, 5200); tone(sfxBus, 'sine', 70, t, 1.1, 0.5, { to: 220 }); },
  enemyShot(t) { tone(sfxBus, 'p50', 420, t, 0.1, 0.09, { to: 210 }); },
  spear(t) { hiss(sfxBus, t, 0.16, 0.22, 'bandpass', 2600, 700, 2); },
  dash(t) { hiss(sfxBus, t, 0.32, 0.26, 'bandpass', 400, 1900, 1.2); },
  spit(t) { tone(sfxBus, 'p50', 160, t, 0.18, 0.2, { to: 420, vib: [30, 0.3] }); hiss(sfxBus, t, 0.14, 0.2, 'lowpass', 1200, 300); },
  blast(t) { tone(sfxBus, 'sawtooth', 180, t, 0.4, 0.24, { to: 60 }); hiss(sfxBus, t, 0.4, 0.4, 'bandpass', 900, 260, 0.8); },
  slam(t) { hiss(sfxBus, t, 0.6, 0.75, 'lowpass', 900, 60); tone(sfxBus, 'sine', 95, t, 0.55, 0.65, { to: 26 }); },
  warn(t) { tone(sfxBus, 'p50', 620, t, 0.13, 0.1); tone(sfxBus, 'p50', 460, t + 0.14, 0.13, 0.1); },
  siren(t) { for (let i = 0; i < 3; i++) tone(sfxBus, 'sawtooth', 320, t + i * 0.7, 0.62, 0.14, { to: 640, sus: 0.9 }); },
  squelch(t) { tone(sfxBus, 'sine', 240, t, 0.3, 0.32, { to: 70, vib: [22, 0.4] }); hiss(sfxBus, t, 0.24, 0.24, 'lowpass', 900, 200); },
  roar(t, v) { // detuned, throat-shaped growl
    for (const f of [58, 61.5, 87]) tone(sfxBus, 'sawtooth', f * 1.6, t, 1.25 * v, 0.2, { to: f * 0.7, vib: [13, 0.12], att: 0.08, sus: 0.8 });
    hiss(sfxBus, t, 1.2 * v, 0.6, 'bandpass', 720, 170, 1.6); hiss(sfxBus, t + 0.05, 0.9 * v, 0.35, 'lowpass', 380, 90);
  },
  beat(t) { tone(sfxBus, 'sine', 74, t, 0.13, 0.4, { to: 38 }); tone(sfxBus, 'sine', 62, t + 0.17, 0.14, 0.3, { to: 32 }); },
  move(t) { tone(sfxBus, 'p25', 700, t, 0.04, 0.09); },
  select(t) { seq(t, ['e5', 'a5', 'e6'], 0.045, 'p25', 0.13); },
  back(t) { seq(t, ['a5', 'e5'], 0.05, 'p25', 0.11); },
  type(t) { tone(sfxBus, 'p50', 900, t, 0.018, 0.035); },
  tally(t) { tone(sfxBus, 'p12', 1300, t, 0.03, 0.06); },
};
