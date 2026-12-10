"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createGame, startGame, spawnAsteroid, stepGame, LAUNCH_ROUTE, TUNE_TICKS } = require("../web/js/asteroid.js");

function playing(y = 17, asteroid = null) {
    return { ...createGame(), phase: "playing", x: 22, y, asteroid };
}

test("launch follows every original coordinate and ends with the tune", () => {
    const g = createGame(); startGame(g);
    for (const [i, p] of LAUNCH_ROUTE.entries()) {
        assert.deepEqual([g.x, g.y], p);
        if (i < LAUNCH_ROUTE.length - 1) stepGame(g);
    }
    assert.equal(g.phase, "tune");
    assert.equal(g.event, "tune");
    for (let i = 0; i < TUNE_TICKS; i++) stepGame(g);
    assert.equal(g.phase, "playing");
});

test("asteroid rows match RND(29), with row 1 remapped to 2", () => {
    assert.deepEqual(spawnAsteroid(() => 0), { x: 39, y: 2 });
    assert.deepEqual(spawnAsteroid(() => 0.9999), { x: 39, y: 29 });
    for (let i = 0; i < 29; i++) assert.equal(spawnAsteroid(() => (i + 0.5) / 29).y, Math.max(2, i + 1));
});

test("asteroid advances to column 38 on first tick", () => {
    const g = playing(30); stepGame(g, {}, () => 0);
    assert.deepEqual(g.asteroid, { x: 38, y: 2 });
});

test("ship movement remains within rows 2 to 30", () => {
    const g = playing(2, { x: 39, y: 15 });
    stepGame(g, { up: true }); assert.equal(g.y, 2);
    stepGame(g, { down: true }); assert.equal(g.y, 3);
    g.y = 30; stepGame(g, { down: true }); assert.equal(g.y, 30);
    stepGame(g, { up: true }); assert.equal(g.y, 29);
});

test("aligned shot scores ten, and explosion never scores twice", () => {
    const g = playing(17, { x: 39, y: 17 });
    stepGame(g, { fire: true });
    assert.equal(g.score, 10); assert.equal(g.phase, "hit");
    assert.deepEqual(g.laser, { x: 38, y: 17 });
    stepGame(g, { fire: true }); stepGame(g, { fire: true });
    assert.equal(g.score, 10); assert.equal(g.phase, "playing");
    assert.equal(g.asteroid, null);
    stepGame(g, { fire: true }, () => 16.5 / 29);
    assert.equal(g.score, 20);
});

test("unaligned shot does not score", () => {
    const g = playing(17, { x: 39, y: 18 });
    stepGame(g, { fire: true }); assert.equal(g.score, 0); assert.equal(g.phase, "playing");
});

test("movement occurs before the shot", () => {
    const g = playing(17, { x: 39, y: 16 });
    stepGame(g, { up: true, fire: true }); assert.equal(g.y, 16); assert.equal(g.score, 10);
});

test("shot at the collision column takes priority over crash", () => {
    const g = playing(17, { x: 24, y: 17 });
    stepGame(g, { fire: true }); assert.equal(g.score, 10); assert.equal(g.phase, "hit");
});

test("aligned asteroid collides at column 23", () => {
    const g = playing(17, { x: 24, y: 17 });
    stepGame(g); assert.equal(g.phase, "crash");
    assert.equal(g.score, 0);
    for (let i = 0; i < 7; i++) stepGame(g);
    assert.equal(g.phase, "gameover");
});

test("missed asteroid leaves at column 22", () => {
    const g = playing(17, { x: 24, y: 18 });
    stepGame(g); assert.equal(g.asteroid.x, 23);
    stepGame(g); assert.equal(g.asteroid, null);
    assert.equal(g.phase, "playing");
});

test("replay resets score, position and state", () => {
    const g = playing(); g.score = 100; g.phase = "gameover";
    startGame(g); assert.equal(g.score, 0); assert.equal(g.phase, "launch");
    assert.deepEqual([g.x,g.y], [4,20]); assert.equal(g.asteroid, null);
});
