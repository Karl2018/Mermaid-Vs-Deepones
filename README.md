# Mermaid vs Deepones

A retro 16-bit style side-scrolling shooter for the browser. One mermaid and her trident against the Deep Ones, three shoggoths and Father Dagon himself.

An updated version of a game idea I had in 2008.

**Play it: https://karl2018.github.io/Mermaid-Vs-Deepones/**

![Title screen](docs/title.png)

| | |
|---|---|
| ![Sunken Reef](docs/level1.png) | ![Drowned Innsmouth](docs/level2.png) |
| ![Y'ha-nthlei](docs/level3.png) | ![Father Dagon](docs/dagon.png) |

- Three levels, three shoggoth bosses and a three-phase fight with Dagon
- Seven power-ups, eight kinds of enemy and hazard, combo scoring, three difficulties
- Checkpoints before every boss, three continues, saved high scores
- Every sprite, background, song and sound effect is generated in code. No downloaded assets, no dependencies, no build step

## Controls

| Action | Keyboard | Gamepad |
|---|---|---|
| Move | Arrow keys or WASD | Stick or d-pad |
| Fire (hold) | Space or Z | A, RB or RT |
| Throw trident (hold, release) | X | X or LT |
| Tidal bomb | C | B or Y |
| Pause | P or Esc | Start |
| Mute | M | Select |

On touch devices a stick and buttons appear on screen, and menus can be tapped.

A fully charged throw pierces everything, cuts through small shots and comes back. She cannot fire until it does.

## Power-ups

Shoot enemies that carry a floating emblem, then collect the bubble they drop.

| Power-up | Effect |
|---|---|
| Triple Prong | 3-way shot; a second one makes it 5-way |
| Lightning Trident | Shots chain between nearby enemies |
| Homing Seahorses | Two companions that fire seeking shots |
| Pearl Shield | Absorbs 3 hits |
| Swift Current | Faster movement and fire for 12 seconds |
| Heart Shell | Restores one heart |
| Tidal Bomb | One extra bomb |

Losing a life costs one weapon level, not all of them.

## Run it locally

The game uses ES modules, so it needs a web server rather than opening the file directly:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Options and accessibility

Music and effects volume, screen shake (off, gentle, full), reduced flashing, and a CRT scanline filter.

## Debug mode

Add `?debug=1` to the address. It shows the frame rate and these keys work during play:

`1`-`3` jump to a level, `4` `5` `6` jump to a shoggoth, `7` `8` `9` jump to Dagon phase 1, 2 or 3, `I` invincibility, `H` hitboxes, `G` next power-up, `K` damage the boss.

## Project layout

| Path | Contents |
|---|---|
| `src/config.js` | All tuning values: speeds, health, damage, timings |
| `src/data/` | Level wave scripts and story text |
| `src/core/` | Input, audio, songs, storage, object pools |
| `src/gfx/` | Pixel rasteriser and all art |
| `src/game/` | Player, enemies, bosses, world, HUD |
| `src/scenes/` | Title, menus, cutscenes, play |

## Licence

[MIT](LICENSE)
