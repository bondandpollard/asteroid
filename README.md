# Asteroid Storm

Originally written in BBC BASIC by Ian Bond for the Acorn Electron in 1985.
Recovered from cassette and restored and extended using AI-assisted software development in December 2026.

## Licence

Copyright (c) 1985 Ian Bond — original BBC BASIC program.
Copyright (c) 2026 Bond & Pollard Ltd — modern implementations.

The original BBC BASIC program and its modern implementations
are released under the MIT Licence.

See [LICENSE](LICENSE) for details.

## Software recovery

The original BBC BASIC program was recovered from audio
cassette by converting the recording to WAV, converting
the WAV file to UEF and extracting the BASIC source code
using an emulator.

The original recordings, UEF files and recovered source
code are preserved in the
[BBC BASIC archive](https://github.com/bondandpollard/bbc-basic).

The recovery process is documented in
[Acorn Software Recovery and Preservation](https://github.com/bondandpollard/bbc-basic/blob/HEAD/RECOVERY.md).

## Play Online

Both games run directly in your web browser via GitHub Pages. No installation or emulator is required.

- **[Play Asteroid — Original Restoration](https://bondandpollard.github.io/asteroid/web/)** — faithful recreation of the 1985 BBC BASIC game.
- **[Play Asteroid Storm — Enhanced Edition](https://bondandpollard.github.io/asteroid/storm/)** — improved graphics, two-dimensional movement and mother ship defence.

Both games support desktop keyboard controls and on-screen touch controls on phones and tablets.

## Dedication

Dedicated to **Alan and Pamela Bond**, who gave me an Acorn Electron for Christmas in 1983 and inspired a lifelong interest in computing.

## Three versions

| Version | Location | Description |
| --- | --- | --- |
| Original BBC BASIC | [BASIC/asteroid_iab.bas](BASIC/asteroid_iab.bas) | Preserved original source for the Acorn Electron. |
| Faithful browser restoration | [web/](web/) | JavaScript recreation of the original game. |
| Enhanced Edition v0.1 | [storm/](storm/) | Modern vector graphics, two-dimensional movement and mother ship defence. |

## Running the games

Use the Play Online links above, or clone/download the repository and open `web/index.html` or `storm/index.html` in a modern browser. No installation, build process, web server or external libraries are required.

### Faithful restoration

Select **Start game**. The spacecraft follows its original launch route and plays an ascending tune before the game begins.

| Key | Action |
| --- | --- |
| A / Up arrow | Move up |
| Z / Down arrow | Move down |
| Return / Space | Fire laser |
| Y | Play again after a collision |
| N | Return to the start screen after a collision |

On touch devices, hold the up/down buttons to move and **FIRE** to shoot. Movement and firing can be held simultaneously. Select **Play again** after a collision. During play, **Stop** returns to the start screen. Both portrait and landscape layouts are provided; landscape gives more space for the controls.

Destroy asteroids by firing when the spacecraft and asteroid occupy the same row. Each hit scores 10 points. A collision ends the game. Use Stop to return to the start screen or turn Sound off to mute the launch tune and effects.

The restoration retains the original 40 by 32 text grid, 320 by 256 pixel display, bitmap character definitions, mother-ship vector coordinates, launch route, single asteroid at a time, vertical movement limits, collision ordering and scoring rule. The original BBC BASIC source already contains the scoring procedure. The browser uses an 80 ms game step, an approximately 11-second launch tune and approximate font and sound reproduction. It redraws the screen to avoid original display artefacts and supplies a controls guide in place of the empty original instruction procedure.

### Enhanced Edition

Select **Launch fighter**. Defend the mother ship against incoming asteroids. Use the arrow keys or WASD to move in both axes, hold Space to fire and press P or Escape to pause. The game ends if the fighter or mother ship is destroyed. On touch devices, use the eight-direction pad and **FIRE** button. The toolbar provides pause, sound and end-game controls.

See the [Enhanced Edition README](storm/README.md) for the game rules, implementation details and controls.

## Repository structure

- `BASIC/`: original recovered BBC BASIC source.
- `web/`: original Asteroid browser application.
  - `web/css/`: stylesheet for the faithful restoration.
  - `web/js/`: faithful-restoration JavaScript.
- `storm/`: Asteroid Storm enhanced-edition browser application.
  - `storm/css/`: stylesheet for the enhanced edition.
  - `storm/js/`: enhanced-edition engine and interface JavaScript.
- `shared/js/`: JavaScript shared by both browser applications.
- `test/`: automated game-logic regression tests for both versions.

## Testing and completion

Run from the repository root with Node.js (18 or later):

```sh
node --test test/test_asteroid.js test/test_storm.js test/test_touch_controls.js
```

No npm packages are required.

| Test suite | Passed | Failed |
| --- | ---: | ---: |
| Faithful restoration | 11 | 0 |
| Enhanced Edition | 19 | 0 |
| Shared touch controls | 6 | 0 |
| Total | 36 | 0 |

Both original game suites passed on the author's Windows PC on 9 December 2026. The author compared the faithful restoration with the original running in Elkulator and confirmed that it reproduced the original game. The Enhanced Edition was also play-tested and accepted by the author on the same day. The test suites cover game logic; the original browser experience was assessed manually. The updated games pass all 30 original game tests and six additional touch-input tests. Chromium mobile emulation verified simultaneous movement/fire button activation and release, and control visibility in portrait and landscape. Physical phone/tablet acceptance testing is pending.
