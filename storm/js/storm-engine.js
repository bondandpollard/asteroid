/* Asteroid Storm - enhanced edition, December 2026.
 * Original game by Ian Bond. Pure game logic, independent of browser and audio.
 */
(function () {
    'use strict';
    const WIDTH = 960, HEIGHT = 720, STEP = 1 / 120;
    const LAUNCH_TIME = 1.6, PLAYER_SPEED = 310, SHOT_SPEED = 760;
    const PLAYER_RADIUS = 16, FIRE_DELAY = 0.20, HIT_GRACE = 1.2;
    // The visible hull and its collision boundary use the same coordinates.
    const HULL = [[0,244],[38,226],[82,226],[108,198],[155,198],
        [182,236],[220,236],[268,265],[302,285],[302,316],[265,316],
        [250,338],[250,382],[265,404],[302,404],[302,429],[270,453],
        [200,465],[168,490],[88,490],[62,514],[0,514]];
    const TYPES = [
        { radius: 14, damage: 10, points: 10, speed: 160 },
        { radius: 24, damage: 15, points: 20, speed: 125 },
        { radius: 36, damage: 25, points: 30, speed: 95 }
    ];
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    function circlePolygon(x, y, r, polygon) {
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const [ax, ay] = polygon[j], [bx, by] = polygon[i];
            const dx = bx - ax, dy = by - ay;
            const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
            if ((x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2 <= r * r) return true;
            if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
        }
        return inside;
    }
    function touching(a, b, radius) {
        return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= (a.radius + radius) ** 2;
    }
    function createGame(random = Math.random) {
        return { random, phase: 'ready', launch: 0, elapsed: 0, score: 0,
            hull: 100, shields: 3, level: 1, spawnTimer: 0.45,
            player: { x: 256, y: 360, cooldown: 0, grace: 0 },
            rocks: [], shots: [], events: [], damageMarks: [], reason: '' };
    }
    function start(game) {
        Object.assign(game, createGame(game.random));
        game.phase = 'launch';
        game.events.push({ type: 'launch' });
    }
    function makeRock(game) {
        const r = game.random;
        const type = TYPES[Math.min(2, Math.floor(r() * 3))];
        const x = WIDTH + type.radius;
        const y = type.radius + r() * (HEIGHT - 2 * type.radius);
        const vx = -(type.speed + Math.min(155, (game.level - 1) * 12) + r() * 45);
        // Most rocks are directed towards the hull; others cross the playfield.
        const targetY = r() < 0.72 ? 230 + r() * 260 : type.radius + r() * (HEIGHT - 2 * type.radius);
        const vy = (targetY - y) / ((x - 200) / -vx);
        const shape = Array.from({ length: 10 }, () => 0.79 + r() * 0.21);
        return { ...type, x, y, vx, vy, shape, angle: r() * Math.PI * 2, spin: (r() - 0.5) * 1.5 };
    }
    function end(game, reason) {
        game.phase = 'over';
        game.reason = reason;
        game.events.push({ type: 'over' });
    }
    // Advance exactly one fixed step. The UI accumulates real time separately.
    function tick(game, input = {}) {
        game.events.length = 0;
        if (game.phase === 'launch') {
            game.launch = Math.min(LAUNCH_TIME, game.launch + STEP);
            const t = game.launch / LAUNCH_TIME;
            game.player.x = 256 + 179 * t * t;
            if (game.launch >= LAUNCH_TIME) game.phase = 'playing';
            return;
        }
        if (game.phase !== 'playing') return;
        const p = game.player;
        game.elapsed += STEP;
        game.level = 1 + Math.floor(game.elapsed / 25);
        let dx = Number(Boolean(input.right)) - Number(Boolean(input.left));
        let dy = Number(Boolean(input.down)) - Number(Boolean(input.up));
        const length = Math.hypot(dx, dy) || 1;
        p.x = clamp(p.x + dx / length * PLAYER_SPEED * STEP, 326, WIDTH - 28);
        p.y = clamp(p.y + dy / length * PLAYER_SPEED * STEP, 25, HEIGHT - 25);
        p.cooldown = Math.max(0, p.cooldown - STEP);
        p.grace = Math.max(0, p.grace - STEP);
        if (input.fire && p.cooldown <= 0) {
            game.shots.push({ x: p.x + 24, y: p.y, radius: 3 });
            p.cooldown = FIRE_DELAY;
            game.events.push({ type: 'laser' });
        }
        game.spawnTimer -= STEP;
        if (game.spawnTimer <= 0) {
            game.rocks.push(makeRock(game));
            game.spawnTimer = Math.max(0.38, 1.35 - (game.level - 1) * 0.085) * (0.75 + game.random() * 0.5);
        }
        for (const rock of game.rocks) {
            rock.x += rock.vx * STEP;
            rock.y += rock.vy * STEP;
            rock.angle += rock.spin * STEP;
        }
        for (const shot of game.shots) {
            shot.x += SHOT_SPEED * STEP;
            let target = null;
            for (const rock of game.rocks) {
                if (!rock.dead && touching(rock, shot, shot.radius) && (!target || rock.x < target.x)) target = rock;
            }
            if (target) {
                target.dead = true; shot.dead = true;
                game.score += target.points;
                game.events.push({ type: 'destroy', x: target.x, y: target.y, radius: target.radius });
            }
        }
        for (const rock of game.rocks) {
            if (rock.dead) continue;
            if (touching(rock, p, PLAYER_RADIUS)) {
                if (p.grace > 0) continue;
                rock.dead = true;
                game.shields = Math.max(0, game.shields - 1);
                p.grace = HIT_GRACE;
                game.events.push({ type: 'fighterHit', x: p.x, y: p.y, radius: rock.radius });
            } else if (circlePolygon(rock.x, rock.y, rock.radius, HULL)) {
                rock.dead = true;
                game.hull = Math.max(0, game.hull - rock.damage);
                game.damageMarks.push({ x: clamp(rock.x, 8, 298), y: clamp(rock.y, 200, 510) });
                game.events.push({ type: 'hullHit', x: rock.x, y: rock.y, radius: rock.radius });
            }
        }
        game.shots = game.shots.filter(s => !s.dead && s.x < WIDTH + 10);
        game.rocks = game.rocks.filter(r => !r.dead && r.x > -r.radius && r.y > -r.radius && r.y < HEIGHT + r.radius);
        if (game.hull === 0) end(game, 'Mother ship destroyed');
        else if (game.shields === 0) end(game, 'Fighter destroyed');
    }
    const api = { WIDTH, HEIGHT, STEP, LAUNCH_TIME, PLAYER_SPEED, SHOT_SPEED,
        PLAYER_RADIUS, FIRE_DELAY, HIT_GRACE, HULL, TYPES, createGame, start, tick, makeRock, circlePolygon };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else window.StormEngine = api;
})();
