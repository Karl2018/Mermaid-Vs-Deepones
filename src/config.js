// All gameplay tuning lives here. Speeds are pixels per tick, times are ticks (60 = 1 second).
export const W = 384, H = 216, TICK = 1000 / 60;

export const CFG = {
  player: {
    lives: 3, hearts: 3, bombs: 2, maxBombs: 5, continues: 3,
    speed: 1.8, accel: 0.28, hitR: 4,               // hit circle is far smaller than the 40x32 sprite
    bounds: { x0: 26, x1: 352, y0: 26, y1: 196 },
    invuln: 100, respawnInvuln: 170, dyingTime: 95, comboWindow: 170,
  },
  weapon: {
    interval: 7, boltSpeed: 7, boltDamage: 1,
    spread: [[0], [-0.13, 0, 0.13], [-0.24, -0.12, 0, 0.12, 0.24]], spreadDamage: [1, 0.62, 0.48],
    lightningRange: 78, lightningDamage: 0.55, lightningBossBonus: 0.12,
    horseInterval: [0, 46, 30], horseDamage: 0.8, horseSpeed: 3.6,
    chargeMin: 18, chargeFull: 48, throwSpeed: 7.4, throwRange: [130, 330], throwDamage: [3, 6], throwBossDamage: [2.5, 4.5], throwRehit: 9,
  },
  power: { shieldHits: 3, swiftTime: 720, swiftSpeed: 1.38, swiftInterval: 5, maxLevel: { prong: 2, lightning: 2, seahorse: 2 }, spareScore: 1000, bubbleLife: 780 },
  bomb: { damage: 14, bossDamage: 20, invuln: 110, time: 60 },
  score: { chainPerStep: 4, maxMult: 8, bossBonus: 8000, livesBonus: 2000, bombBonus: 500 },
  enemies: { // hw/hh are half extents of the hit box
    swimmer: { hp: 2, score: 100, hw: 11, hh: 8, speed: 1.5, freq: 0.055, fireChance: 0.5 },
    spearman: { hp: 5, score: 250, hw: 8, hh: 13, speed: 1.5, wait: 48, aim: 46, recover: 42, throws: 3, spear: 4 },
    charger: { hp: 6, score: 300, hw: 14, hh: 9, speed: 1.4, track: 0.8, holdAt: 330, trackTime: 50, warn: 42, dash: 6 },
    priest: { hp: 13, score: 600, hw: 10, hh: 16, speed: 1, range: 78, castEvery: 135, cast: 40, orbSpeed: 1.05, block: 0.2 },
    diver: { hp: 7, score: 350, hw: 9, hh: 15, speed: 1.15, warn: 55, shot: 2 },
    angler: { hp: 12, score: 450, hw: 16, hh: 12, speed: 0.75, sight: 130, warn: 34, lunge: 4.6, lungeTime: 30 },
    jelly: { hp: 4, score: 150, hw: 9, hh: 10, speed: 0.6 },
    mine: { hp: 4, score: 120, hw: 9, hh: 9, speed: 0.55, near: 62, fuse: 50, shards: 8, shardSpeed: 1.8, blast: 48, blastDamage: 8 },
  },
  shots: { // r: hit radius
    orb: { r: 2.4 }, star: { r: 2.4 }, spear: { r: 2.4 }, slime: { r: 3, grav: 0.045 }, curse: { r: 3.2, home: 0.014, life: 420 }, blast: { r: 5 }, shard: { r: 2.4 }, debris: { r: 7 },
  },
  boss: {
    supplyEvery: 1300,                          // a marked swimmer brings help during long fights
    young: { hp: 360, idle: 62, spitWarn: 42, slimeSpeed: 2.5, lungeWarn: 56, lungeSpeed: 6.2, touch: 27 },
    split: { hp: 560, idle: 66, splitWarn: 56, splitTime: 430, blobs: 6, blobHp: 24, blobSpeed: 1.35, popDamage: 14, touch: 29 },
    elder: { hp: 330, openTime: 170, shutTime: 85, eyeWarn: 40, shotSpeed: 1.9, sweepWarn: 62, sweepSpeed: 3.3, touch: 36, bodyMult: 0.06 },
    dagon: {
      hp: 1700, phase2: 0.66, phase3: 0.33, bodyMult: 0.7, rageBodyMult: 0.12, heartMult: 1.15,
      gap: [58, 52, 40], swipeWarn: 58, swipeLane: 44, swipeTime: 17, chopWarn: 58, blastWarn: 48, blastSpeed: 2.9, blasts: 3,
      slamWarn: 64, waveSpeed: 2.6, debrisWarn: 48, patternWarn: 52, whirlTime: 300, whirlPull: 1.12,
    },
  },
  difficulty: {
    easy: { label: 'Easy', hp: 0.75, boss: 0.7, shot: 0.8, rate: 0.7, warn: 1.25, score: 0.7 },
    normal: { label: 'Normal', hp: 1, boss: 1, shot: 1, rate: 1, warn: 1, score: 1 },
    hard: { label: 'Hard', hp: 1.35, boss: 1.25, shot: 1.2, rate: 1.4, warn: 0.82, score: 1.5 },
  },
  levelHp: [1, 1.3, 1.6],                       // later enemies are tougher, to match her growing arsenal
  scroll: [1.1, 1.0, 1.05], bossScroll: 0.35,
};
