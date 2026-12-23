// Original chiptune scores. One character group per sequencer step.
//   lead/harm: note names ("a4"), "-" holds, "." rests
//   chords:    one per bar; bass and arpeggio patterns are derived from them
//   drums:     k kick, s snare, h hat, o open hat, t tom, . rest
const S = {
  title: {
    bpm: 92, steps: 8, wave: 'p25', lw: 0.2, arp: '01213121', arpVol: 0.075, bass: 'r..r5.r.', bassVol: 0.24, echo: 0.35,
    chords: 'Dm Bb Gm A Dm Bb F C Bb C Am Dm Gm Bb A A',
    lead: `d5 - - a4 d5 e5 f5 - | d5 - - - bb4 - - - | g4 - bb4 - d5 - g5 - | e5 - - - c#5 - - - |
      d5 - - a4 d5 e5 f5 - | g5 - f5 - d5 - bb4 - | a4 - c5 - f5 - a5 - | g5 - - - e5 - - - |
      f5 - - g5 f5 - d5 - | e5 - - f5 e5 - c5 - | c5 - e5 - a5 - g5 e5 | f5 - e5 - d5 - - - |
      bb4 - d5 - g5 - f5 d5 | f5 - d5 - bb4 - d5 - | c#5 - e5 - a5 - g5 e5 | c#5 - - - - - . .`,
    drums: 'k...h...|k...h...|k...h...|k...h.h.', drumFrom: 4,
  },
  level1: { // calm, drifting reef: pads and bells rather than drums
    bpm: 84, steps: 8, wave: 'triangle', lw: 0.21, att: 0.05, arp: '02130213', arpWave: 'sine', arpVol: 0.07, arpLen: 1.1, arpEcho: true,
    padVol: 0.048, bass: 'r....r..', bassVol: 0.18, bassLen: 3, echo: 0.45, echoSteps: 1.5,
    chords: `Dmaj9 Dmaj9 Bm9 Bm9 Gmaj9 Gmaj9 Em9 A Dmaj9 Dmaj9 Bm9 Bm9 Gmaj9 Gmaj9 Bbmaj9 Cmaj9 \
Gmaj9 F#m Bm9 Bm9 Gmaj9 F#m Em9 A Bbmaj9 Cmaj9 Dmaj9 Dmaj9 Bbmaj9 Cmaj9 Em9 A`,
    lead: `. . . . . . . . | . . . . f#5 - e5 - | c#5 - - - - - d5 - | b4 - - - - - . . |
      . . d5 - b5 - - - | a5 - - - f#5 - - - | g5 - - f#5 d5 - - - | e5 - - - - - . . |
      . . a5 - - - f#5 - | e5 - - - d5 - a4 - | c#5 - - - d5 - f#5 - | b5 - - - - - . . |
      d6 - - - b5 - a5 - | f#5 - - - d5 - - - | f5 - - - a5 - - - | g5 - - - - - . . |
      b4 - d5 - a5 - - - | c#5 - - - f#5 - - - | d5 - - e5 f#5 - - - | a5 - - - - - . . |
      b5 - - a5 d5 - - - | a5 - - f#5 c#5 - - - | g5 - - - f#5 - d5 - | e5 - - - c#5 - - - |
      d5 - f5 - c6 - - - | b5 - - - g5 - e5 - | f#5 - - - - - a5 - | e5 - - - - - . . |
      d6 - - - c6 - a5 - | g5 - - - d5 - e5 - | f#5 - - - g5 - b5 - | a5 - - - - - . .`, drums: '',
  },
  level2: {
    bpm: 112, steps: 8, wave: 'p12', lw: 0.19, arp: '0.1.2.3.', arpVol: 0.075, bass: 'r..r..o.', bassVol: 0.29, echo: 0.4,
    chords: 'Em F Em D#o Am F B7 B7 Em F Gm F# C B7 Em Em',
    lead: `e5 - - - g5 - f#5 - | f5 - - - c5 - a4 - | b4 - e5 - g5 - b5 - | a5 - f#5 - d#5 - - - |
      e5 - c5 - a4 - c5 - | f5 - e5 f5 a5 - - - | b5 - a5 - f#5 - d#5 - | f#5 - - - b4 - - - |
      g5 - - f#5 g5 - b5 - | c6 - - b5 a5 - f5 - | bb5 - - a5 g5 - d5 - | c#5 - e5 - f#5 - a#5 - |
      g5 - e5 - c5 - e5 - | d#5 - f#5 - a5 - b5 - | e5 - - - - - f5 - | e5 - - - . . . .`,
    drums: 'k..h..s.|k..h..s.|k..h.ks.|k.hh..s.',
  },
  level3: {
    bpm: 124, steps: 8, wave: 'p50', lw: 0.15, arp: '03230323', arpVol: 0.065, bass: 'rr.rr.r.', bassVol: 0.28, echo: 0.42,
    chords: 'C#m A F#m G# C#m A B G# F#m C#m D G# A B C#m G#',
    lead: `c#5 - - - g#5 - - - | a5 - g#5 - e5 - - - | f#5 - - - c#5 - a4 - | g#4 - c5 - d#5 - - - |
      c#5 - e5 - g#5 - c#6 - | b5 - a5 - e5 - c#5 - | d#5 - - f#5 b5 - a5 - | g#5 - - - - - . . |
      a5 - - g#5 f#5 - c#5 - | e5 - - d#5 c#5 - g#4 - | d5 - f#5 - a5 - d6 - | c6 - - - g#5 - - - |
      c#6 - - b5 a5 - e5 - | f#5 - - g#5 b5 - d#6 - | c#6 - - - g#5 - e5 - | d#5 - c5 - g#4 - . .`,
    drums: 'k.h.s.kh|k.hks.h.|k.h.s.kh|kkh.s.ss',
  },
  miniboss: {
    bpm: 156, steps: 8, wave: 'p12', lw: 0.18, arp: '01230123', arpVol: 0.07, bass: 'rrorrror', bassVol: 0.3, echo: 0.15,
    chords: 'Em Em F Em Gm F# F B7',
    lead: `e5 . e5 g5 . e5 bb5 - | a5 g5 e5 . d5 . e5 - | f5 . f5 a5 . f5 c6 - | b5 g5 e5 . b4 . e5 - |
      d5 . g5 bb5 . a5 g5 - | c#5 . f#5 a#5 . g#5 f#5 - | f5 a5 c6 f6 e6 c6 a5 f5 | d#5 - f#5 a5 b5 - . .`,
    drums: 'k.hks.hk|k.hks.hk|k.hks.hk|k.kss.ss',
  },
  dagon: {
    bpm: 164, steps: 8, wave: 'p25', lw: 0.2, arp: '02120323', arpVol: 0.07, bass: 'rrrorrro', bassVol: 0.32, echo: 0.2, harm: true,
    chords: 'Dm Dm Bb A Dm F Eb A Gm Dm Eb Bb Gm A Dm A',
    lead: `d5 - - - a5 - - g5 | f5 - e5 - d5 - a4 - | bb4 - d5 - f5 - bb5 - | a5 - - - c#5 - e5 - |
      d5 - f5 - a5 - d6 - | c6 - a5 - f5 - a5 - | bb5 - g5 - eb5 - g5 - | a5 - - - - - e5 - |
      bb5 - - a5 g5 - d5 - | a5 - - g5 f5 - d5 - | g5 - bb5 - eb6 - d6 bb5 | f5 - bb5 - d6 - f6 - |
      eb6 - d6 - bb5 - g5 - | e6 - c#6 - a5 - g5 - | f5 a5 d6 f6 e6 d6 a5 f5 | e5 - c#5 - a4 - c#5 e5`,
    drums: 'k.hks.hk|k.hks.kh|kkhks.hk|k.hkstss',
  },
  victory: {
    bpm: 132, steps: 8, wave: 'p25', lw: 0.2, arp: '01230121', arpVol: 0.075, bass: 'r.5.r.5.', bassVol: 0.25, echo: 0.3, harm: true,
    chords: 'C G Am F C G F G Am Em F C Dm F G G',
    lead: `g5 - g5 g5 c6 - - e6 | d6 - - b5 g5 - - - | c6 - b5 c6 e6 - - d6 | c6 - a5 - f5 - - - |
      e5 - g5 - c6 - e6 - | g6 - - f6 e6 - d6 - | c6 - a5 - c6 - f6 - | d6 - - - - - . . |
      e6 - - c6 a5 - c6 - | b5 - - g5 e5 - g5 - | a5 - c6 - f6 - e6 - | e6 - d6 c6 g5 - - - |
      f5 - a5 - d6 - f6 - | e6 - c6 - a5 - c6 - | d6 - b5 - g5 - b5 - | d6 - - - g6 - . .`,
    drums: 'k.h.s.h.|k.h.s.hh|k.h.s.h.|k.hks.sh',
  },
  gameover: {
    bpm: 76, steps: 8, wave: 'p50', lw: 0.15, arp: '0.1.2.1.', arpVol: 0.07, bass: 'r...r...', bassVol: 0.26, echo: 0.45, once: true,
    chords: 'Dm Gm A Dm',
    lead: 'a5 - f5 - d5 - - - | g5 - d5 - bb4 - - - | a4 - c#5 - e5 - g5 - | d5 - - - - - . .', drums: '',
  },
};
export default S;
