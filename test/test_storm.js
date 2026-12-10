'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../storm/js/storm-engine.js');
function playing(){const g=E.createGame(()=>.5);E.start(g);while(g.phase==='launch')E.tick(g);g.spawnTimer=1000;return g;}
function rock(x,y,type=0){return {...E.TYPES[type],x,y,vx:0,vy:0,angle:0,spin:0,shape:Array(10).fill(1)};}
function steps(g,n,input){for(let i=0;i<n;i++)E.tick(g,input);}
test('launch lasts about 1.6 seconds and ends outside hull',()=>{const g=E.createGame();E.start(g);steps(g,180);assert.equal(g.phase,'launch');steps(g,13);assert.equal(g.phase,'playing');assert.equal(g.player.x,435);});
test('fighter moves independently on both axes',()=>{const g=playing();const p=g.player;E.tick(g,{left:true,up:true});assert.ok(p.x<435&&p.y<360);E.tick(g,{right:true,down:true});assert.equal(p.x,435);assert.equal(p.y,360);});
test('diagonal movement is normalized',()=>{const g=playing();E.tick(g,{right:true,down:true});assert.ok(Math.abs(Math.hypot(g.player.x-435,g.player.y-360)-E.PLAYER_SPEED*E.STEP)<1e-9);});
test('fighter stays inside movement limits',()=>{const g=playing();steps(g,500,{left:true,up:true});assert.equal(g.player.x,326);assert.equal(g.player.y,25);steps(g,500,{right:true,down:true});assert.equal(g.player.x,932);assert.equal(g.player.y,695);});
test('opposite inputs cancel',()=>{const g=playing();E.tick(g,{left:true,right:true,up:true,down:true});assert.equal(g.player.x,435);assert.equal(g.player.y,360);});
test('laser cooldown prevents firing every frame',()=>{const g=playing();steps(g,12,{fire:true});assert.equal(g.shots.length,1);steps(g,16,{fire:true});assert.equal(g.shots.length,2);});
test('laser destroys rock and scores exactly once',()=>{const g=playing();g.rocks.push(rock(470,360));E.tick(g,{fire:true});assert.equal(g.score,10);assert.equal(g.rocks.length,0);steps(g,10);assert.equal(g.score,10);});
test('large asteroid earns 30 points',()=>{const g=playing();g.rocks.push(rock(495,360,2));E.tick(g,{fire:true});assert.equal(g.score,30);});
test('misaligned shot does not score',()=>{const g=playing();g.rocks.push(rock(470,420));E.tick(g,{fire:true});assert.equal(g.score,0);assert.equal(g.rocks.length,1);});
test('shot takes precedence over fighter contact',()=>{const g=playing();g.rocks.push(rock(460,360));E.tick(g,{fire:true});assert.equal(g.shields,3);assert.equal(g.score,10);});
test('hull collision reduces integrity once and records damage',()=>{const g=playing();g.rocks.push(rock(300,300,1));E.tick(g);assert.equal(g.hull,85);assert.equal(g.damageMarks.length,1);E.tick(g);assert.equal(g.hull,85);assert.equal(g.score,0);});
test('rocks passing above hull do not damage it',()=>{const g=playing();g.rocks.push(rock(100,70));E.tick(g);assert.equal(g.hull,100);assert.equal(g.rocks.length,1);});
test('hull collision respects docking bay opening',()=>{assert.equal(E.circlePolygon(280,360,14,E.HULL),false);assert.equal(E.circlePolygon(255,360,14,E.HULL),true);});
test('fighter damage, grace and eventual destruction',()=>{const g=playing();g.rocks.push(rock(435,360));E.tick(g);assert.equal(g.shields,2);g.rocks.push(rock(435,360));E.tick(g);assert.equal(g.shields,2);g.player.grace=0;E.tick(g);assert.equal(g.shields,1);g.player.grace=0;g.rocks.push(rock(435,360));E.tick(g);assert.equal(g.shields,0);assert.equal(g.reason,'Fighter destroyed');assert.equal(g.phase,'over');});
test('zero hull integrity ends game and is clamped',()=>{const g=playing();g.hull=5;g.rocks.push(rock(300,300,2));E.tick(g);assert.equal(g.hull,0);assert.equal(g.phase,'over');assert.equal(g.reason,'Mother ship destroyed');});
test('off-screen shots and rocks are removed',()=>{const g=playing();g.rocks.push(rock(-100,50));g.shots.push({x:1000,y:100,radius:3});E.tick(g);assert.equal(g.rocks.length,0);assert.equal(g.shots.length,0);});
test('spawning and difficulty progression',()=>{const g=playing();g.spawnTimer=0;E.tick(g);assert.equal(g.rocks.length,1);assert.ok(g.rocks[0].vx<0);g.elapsed=50;E.tick(g);assert.equal(g.level,3);});
test('replay resets all game state',()=>{const g=playing();g.score=90;g.hull=20;g.shields=1;g.damageMarks.push({x:1,y:1});g.rocks.push(rock(400,300));E.start(g);assert.deepEqual([g.phase,g.score,g.hull,g.shields,g.level,g.rocks.length,g.damageMarks.length],['launch',0,100,3,1,0,0]);});
test('game-over state stops simulation',()=>{const g=playing();g.phase='over';E.tick(g,{right:true,fire:true});assert.equal(g.player.x,435);assert.equal(g.shots.length,0);});
