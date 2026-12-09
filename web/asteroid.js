/* Asteroid Storm — original BBC BASIC by Ian Bond.
 * Browser restoration, December 2026. Dedicated to Alan and Pamela Bond.
 */
"use strict";

const TICK_MS = 80;                 // Browser timing; adjustable after play testing.
const TUNE_TICKS = Math.round(11050 / TICK_MS);
const SHIP_X = 22;
const WHITE = "#ffffff", RED = "#ff0000", BLUE = "#0000ff";

// Original VDU 23 definitions, lines 260–290 (MSB = leftmost pixel).
const SPRITES = {
    rear:      [0, 135, 127, 63, 63, 127, 135, 0],
    front:     [0, 252, 254, 255, 255, 254, 252, 0],
    asteroid:  [129, 115, 127, 255, 126, 62, 127, 225],
    explosion: [16, 2, 0, 128, 8, 0, 0, 65]
};

// Original MOVE and DATA, lines 350–380, in BBC graphics coordinates.
const MOTHER_SHIP = [
    [0,500], [100,520], [180,520], [180,580], [210,580],
    [230,520], [300,520], [320,510], [350,480], [450,480],
    [500,500], [550,500], [590,480], [590,460], [580,440],
    [550,410], [480,410], [450,430], [360,430], [320,380],
    [280,360], [200,360], [200,390], [100,390], [100,360], [0,360]
];

// Original launch route, lines 410–440, in text cell coordinates.
const LAUNCH_ROUTE = [
    [4,20], [4,21], [4,22], [4,23], [5,23], [6,23], [7,23],
    [8,23], [9,23], [10,23], [11,23], [12,23], [13,23],
    [14,23], [15,23], [16,23], [17,23], [18,23], [19,23],
    [20,23], [21,23], [22,23], [22,22], [22,21], [22,20],
    [22,19], [22,18], [22,17]
];

function createGame() {
    return {
        phase: "ready", score: 0, x: 4, y: 20,
        launchIndex: 0, tuneTicks: 0, effectTicks: 0,
        asteroid: null, laser: null, event: null
    };
}

function startGame(game) {
    Object.assign(game, createGame());
    game.phase = "launch";
}

function spawnAsteroid(random = Math.random) {
    // BASIC RND(29) returns 1–29; row 1 is reassigned to row 2.
    return { x: 39, y: Math.max(2, 1 + Math.floor(random() * 29)) };
}

function stepGame(game, keys = {}, random = Math.random) {
    game.event = null;
    game.laser = null;
    switch (game.phase) {
        case "launch":
            game.launchIndex++;
            [game.x, game.y] = LAUNCH_ROUTE[game.launchIndex];
            if (game.launchIndex === LAUNCH_ROUTE.length - 1) {
                game.phase = "tune";
                game.tuneTicks = TUNE_TICKS;
                game.event = "tune";
            }
            break;
        case "tune":
            if (--game.tuneTicks <= 0) game.phase = "playing";
            break;
        case "hit":
            if (--game.effectTicks <= 0) {
                game.asteroid = null;
                game.phase = "playing";
            }
            break;
        case "crash":
            if (--game.effectTicks <= 0) {
                game.phase = "gameover";
                game.asteroid = null;
            }
            break;
        case "playing":
            if (!game.asteroid) game.asteroid = spawnAsteroid(random);
            game.asteroid.x--;      // Line 120: advance before reading controls.
            if (keys.up) game.y = Math.max(2, game.y - 1);
            if (keys.down) game.y = Math.min(30, game.y + 1);
            if (keys.fire) {
                game.laser = { x: game.asteroid.x, y: game.y };
                game.event = "laser";
                if (game.y === game.asteroid.y) {
                    game.score += 10;
                    game.phase = "hit";
                    game.effectTicks = 2;
                    return;         // Original hit takes precedence over collision.
                }
            }
            if (game.asteroid.x === game.x + 1 && game.asteroid.y === game.y) {
                game.phase = "crash";
                game.effectTicks = 7;
                game.event = "crash";
            } else if (game.asteroid.x < 23) {
                game.asteroid = null;
            }
            break;
    }
}

function drawSprite(ctx, sprite, x, y, colour) {
    ctx.fillStyle = colour;
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            if (sprite[row] & (128 >> col)) ctx.fillRect(x * 8 + col, y * 8 + row, 1, 1);
        }
    }
}

function drawText(ctx, text, col, row) {
    ctx.fillStyle = WHITE;
    ctx.font = "8px monospace";
    ctx.textBaseline = "top";
    // Original text grid: 40 columns × 32 rows, 8 × 8 pixels per cell.
    for (let i = 0; i < text.length; i++) {
        ctx.fillText(text[i], (col + i) * 8 + 1, row * 8);
    }
}

function drawGame(ctx, game) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 320, 256);
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    MOTHER_SHIP.forEach(([x, y], i) => {
        // BBC logical coordinates 1280 × 1024, origin at bottom left.
        const px = Math.floor(x / 4) + 0.5;
        const py = 255 - Math.floor(y / 4) + 0.5;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    drawText(ctx, `SCORE: ${game.score}`, 14, 1);

    if (game.phase === "crash") {
        drawSprite(ctx, SPRITES.explosion, game.x, game.y, RED);
        drawSprite(ctx, SPRITES.explosion, game.x + 1, game.y, RED);
    } else if (game.phase !== "gameover" && game.phase !== "ready") {
        drawSprite(ctx, SPRITES.rear, game.x, game.y, WHITE);
        drawSprite(ctx, SPRITES.front, game.x + 1, game.y, WHITE);
    }
    if (game.laser) {
        ctx.fillStyle = RED;
        const x1 = (game.x + 1) * 8 + 4;
        const x2 = game.laser.x * 8 + 4;
        ctx.fillRect(Math.min(x1, x2), game.laser.y * 8 + 4, Math.abs(x2 - x1) + 1, 1);
    }
    if (game.asteroid && game.phase !== "crash") {
        const sprite = game.phase === "hit" ? SPRITES.explosion : SPRITES.asteroid;
        drawSprite(ctx, sprite, game.asteroid.x, game.asteroid.y, BLUE);
    }
    if (game.phase === "ready") drawText(ctx, "PRESS START", 14, 29);
    if (game.phase === "gameover") drawText(ctx, "Another game (Y/N)?", 10, 29);
}

// Approximate the original SOUND/ENVELOPE effects with Web Audio.
function createSound(checkbox) {
    let audio, sweep;
    function unlock() {
        if (!checkbox.checked) return;
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        if (!audio) audio = new Audio();
        if (audio.state === "suspended") audio.resume().catch(() => {});
    }
    function stop() {
        if (sweep) { try { sweep.stop(); } catch (_) {} sweep = null; }
    }
    function play(event) {
        if (!audio || !checkbox.checked || audio.state !== "running") return;
        if (event === "tune") {
            stop();
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();
            const now = audio.currentTime;
            oscillator.type = "square";
            oscillator.frequency.setValueAtTime(65, now);
            oscillator.frequency.exponentialRampToValueAtTime(65 * 2 ** (220 / 48), now + TUNE_TICKS * TICK_MS / 1000);
            gain.gain.value = 0.035;
            oscillator.connect(gain).connect(audio.destination);
            oscillator.start();
            oscillator.stop(now + TUNE_TICKS * TICK_MS / 1000);
            sweep = oscillator;
            return;
        }
        if (event !== "laser" && event !== "crash") return;
        const duration = event === "laser" ? 0.05 : 0.5;
        const length = Math.floor(audio.sampleRate * duration);
        const buffer = audio.createBuffer(1, length, audio.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) * 0.1;
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.connect(audio.destination);
        source.start();
    }
    return { unlock, play, stop };
}

function initialise() {
    const screen = document.getElementById("screen");
    const ctx = screen.getContext("2d");
    const start = document.getElementById("start");
    const stop = document.getElementById("stop");
    const status = document.getElementById("status");
    const sound = document.getElementById("sound");
    const audio = createSound(sound);
    const game = createGame();
    const held = new Set();
    const touch = window.bindTouchControls(document.getElementById("gameStage"));
    const gameKeys = new Set(["KeyA", "KeyZ", "ArrowUp", "ArrowDown", "Enter", "Space"]);
    let previous = 0, elapsed = 0;

    function updateControls() {
        const active = !["ready", "gameover"].includes(game.phase);
        touch.setEnabled(active);
        start.disabled = active;
        stop.disabled = !active;
        start.textContent = game.phase === "gameover" ? "Play again" : "Start game";
        const messages = { ready: "Ready to launch.", launch: "Launching…", tune: "Launch tune…", playing: "Asteroid storm!", hit: "Asteroid destroyed!", crash: "Collision!", gameover: `Game over — score ${game.score}. Play again? (Y/N)` };
        if (status.textContent !== messages[game.phase]) status.textContent = messages[game.phase];
    }
    function begin() {
        held.clear();
        touch.clear();
        audio.unlock();
        startGame(game);
        elapsed = 0;
        screen.focus({ preventScroll: true });
        updateControls();
        drawGame(ctx, game);
    }
    function finish() {
        audio.stop();
        held.clear();
        touch.clear();
        Object.assign(game, createGame());
        updateControls();
        drawGame(ctx, game);
    }
    start.addEventListener("click", begin);
    stop.addEventListener("click", finish);
    sound.addEventListener("change", () => { if (sound.checked) audio.unlock(); else audio.stop(); });
    screen.addEventListener("keydown", event => {
        if (gameKeys.has(event.code)) {
            event.preventDefault();
            held.add(event.code);
        }
        if (game.phase === "gameover" && event.code === "KeyY") begin();
        if (game.phase === "gameover" && event.code === "KeyN") finish();
    });
    window.addEventListener("keyup", event => held.delete(event.code));
    screen.addEventListener("blur", () => held.clear());
    window.addEventListener("blur", () => { held.clear(); touch.clear(); });
    document.addEventListener("visibilitychange", () => { held.clear(); touch.clear(); elapsed = 0; previous = 0; });

    function frame(now) {
        if (previous && !document.hidden) elapsed += Math.min(now - previous, 250);
        previous = now;
        while (elapsed >= TICK_MS) {
            elapsed -= TICK_MS;
            stepGame(game, {
                up: held.has("KeyA") || held.has("ArrowUp") || touch.has("up"),
                down: held.has("KeyZ") || held.has("ArrowDown") || touch.has("down"),
                fire: held.has("Enter") || held.has("Space") || touch.has("fire")
            });
            if (game.event) audio.play(game.event);
        }
        drawGame(ctx, game);
        updateControls();
        requestAnimationFrame(frame);
    }
    updateControls();
    drawGame(ctx, game);
    requestAnimationFrame(frame);
}

// Keep the game logic independently testable in Node.js.
if (typeof module !== "undefined" && module.exports) {
    module.exports = { createGame, startGame, spawnAsteroid, stepGame, SPRITES, MOTHER_SHIP, LAUNCH_ROUTE, TUNE_TICKS };
}
if (typeof document !== "undefined") initialise();
