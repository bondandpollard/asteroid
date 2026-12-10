# Asteroid Storm — Enhanced Edition v0.1

Original BBC BASIC game by Ian Bond for the Acorn Electron. Enhanced edition, December 2026.

Dedicated to **Alan and Pamela Bond**, who gave Ian an Acorn Electron for Christmas in 1983 and inspired a lifelong interest in computing.

## Play Online

**[Play Asteroid Storm — Enhanced Edition](https://bondandpollard.github.io/asteroid/storm/)**

The game runs directly in a modern browser via GitHub Pages. Alternatively, clone/download the repository and open `storm/index.html` locally. No installation, server, build tools or external assets are required.

The faithful restoration in `web/` and original BASIC source in `BASIC/` are preserved. [Play the original restoration](https://bondandpollard.github.io/asteroid/web/) or return to the [main repository README](../README.md).

Select **Launch fighter**. The launch takes approximately 1.6 seconds. Defend the mother ship for as long as possible.

| Key | Action |
| --- | --- |
| Arrow keys or WASD | Move the fighter in two dimensions |
| Space (hold) | Fire forward repeatedly |
| P or Escape | Pause / resume |

The toolbar also provides pause, sound and end-game controls. Switching away from the browser window pauses the game automatically. Keyboard controls remain available on desktop browsers. On phones and tablets, hold a direction on the eight-direction pad (including diagonals) and hold **FIRE** with the other thumb. Release to stop moving or firing. Use the toolbar to pause, resume, mute or end the game. Both portrait and landscape layouts are provided.

## Game rules

- The fighter can travel freely in the area ahead of the mother ship, facing right. Diagonal movement is normalised so that it is no faster than horizontal movement.
- Asteroids spawn on the right and travel left along varying trajectories. Most are directed towards the mother ship; some pass harmlessly above or below it.
- All asteroids take one laser hit to destroy. Small, medium and large asteroids award 10, 20 and 30 points, respectively.
- Mother ship integrity starts at 100%. Asteroid impacts remove 10, 15 or 25 percentage points according to asteroid size. Damage is visible on the hull.
- Fighter shields start at three. Contact with an asteroid removes one shield and grants 1.2 seconds of collision immunity.
- The game ends when either the fighter's shields or the mother ship's integrity reach zero. Restart resets all game state.
- Difficulty increases every 25 seconds, with increasing asteroid speeds and spawning frequency, up to configured caps.

The rules, timings, speeds, visual design and sound levels are the settings retained for this completed edition. Laser shots travel across the playfield; asteroids already behind the fighter cannot be shot without moving behind them. Asteroid and fighter collisions use approximate circular boundaries, while mother ship collisions use its hull polygon. The antenna is decorative. The original BASIC game's scoring remains intact in the separate faithful restoration.

## Implementation

- `js/storm-engine.js`: pure game logic, fixed 120 Hz simulation, no DOM dependencies.
- `js/storm.js`: Canvas vector graphics, Web Audio synthesised effects, keyboard and touch controls, pause/restart and HUD.
- `../shared/js/touch-controls.js`: shared multi-touch input.
- `css/storm.css`: responsive dark arcade styling.
- `index.html`: browser interface.
- `../tests/test_storm.js`: automated regression tests using Node.js.

The concept image is an artistic reference; all in-game graphics are drawn programmatically. No external artwork, fonts, sound samples or libraries are needed. The browser uses `requestAnimationFrame` for drawing and advances the engine in fixed time steps. Sound uses Web Audio and begins after user interaction.

## Tests

From the repository root:

```sh
node --test tests/test_storm.js
```

To run both game-engine suites and shared touch-input tests:

```sh
node --test tests/test_asteroid.js tests/test_storm.js tests/test_touch_controls.js
```

All 19 enhanced game-engine tests passed in development and on the author’s Windows PC on 9 December 2026. The author play-tested and accepted the enhanced game on the same day. The automated tests cover game logic, not browser rendering or audio. Browser acceptance was assessed manually. All 19 game tests and six shared touch-input tests also pass after the mobile update. Chromium mobile emulation checked simultaneous movement/fire button activation and release and portrait/landscape layout. Physical phone/tablet acceptance testing is pending.
