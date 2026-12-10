/* Asteroid Storm - enhanced browser interface. No external assets or libraries. */
(function () {
    'use strict';
    const E = window.StormEngine;
    const $ = id => document.getElementById(id);
    const canvas = $('screen'), ctx = canvas.getContext('2d');
    const game = E.createGame(), keys = new Set();
    const touch = window.bindTouchControls($('gameStage'));
    let paused = false, muted = false, audio = null, noise = null, launchSound = null;
    let particles = [], flashes = [], accumulator = 0, last = 0;
    // Decorative randomness is independent of the gameplay random source.
    const stars = Array.from({ length: 105 }, () => ({ x: Math.random() * E.WIDTH,
        y: Math.random() * E.HEIGHT, r: 0.5 + Math.random() * 1.1, a: 0.25 + Math.random() * 0.65 }));
    function path(points, fill, stroke, width = 2, close = true) {
        ctx.beginPath(); points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
        if (close) ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
    }
    function line(points, colour = '#d7dcef', width = 2) { path(points, null, colour, width, false); }
    function glow(colour, blur) { ctx.shadowColor = colour; ctx.shadowBlur = blur; }
    function drawHull() {
        ctx.save(); ctx.lineJoin = 'round';
        glow('#b6bdff', 6); path(E.HULL, '#101522', '#e5e9ff', 2.7); ctx.shadowBlur = 0;
        path([[0,260],[44,242],[84,242],[112,212],[149,212],[176,248],[216,248],[261,275],[289,291],[289,305],[0,305]], '#20283b', '#717fa4', 1.5);
        path([[0,417],[49,417],[78,445],[166,445],[197,422],[248,422],[267,415],[289,415],[289,424],[264,442],[197,454],[164,478],[85,478],[58,502],[0,502]], '#181f2f', '#8190b5', 1.5);
        line([[0,322],[94,322],[117,347],[195,347],[217,324],[248,324]], '#a9b4d0', 2);
        line([[0,403],[64,403],[93,427],[170,427],[204,398],[248,398]], '#a9b4d0', 2);
        path([[214,335],[249,335],[250,385],[214,385],[201,372],[201,348]], '#050813', '#91a4ec', 2);
        line([[221,339],[221,380]], '#535e8a', 3); line([[233,339],[233,380]], '#535e8a', 2);
        // Antenna, bridge windows and running lights.
        line([[117,199],[117,163]], '#dce3ff', 2); line([[137,198],[137,135]], '#dce3ff', 2);
        glow('#ff4367',8); ctx.fillStyle='#ff5368'; ctx.fillRect(134,131,6,6); ctx.shadowBlur=0;
        for(let i=0;i<5;i++){ctx.fillStyle='#c8d4ff';ctx.fillRect(25+i*18,276,10,5);}
        for(let i=0;i<4;i++){ctx.fillStyle='#9faee0';ctx.fillRect(118+i*15,236,8,5);}
        for(let i=0;i<5;i++){ctx.fillStyle='#e0e6ff';ctx.fillRect(18+i*21,373,12,5);}
        for(let i=0;i<4;i++){ctx.fillStyle=game.hull<50?'#ff3a54':'#8e9be9';ctx.fillRect(95+i*15,463,8,5);}
        for(let i=0;i<4;i++)line([[10+i*14,465],[20+i*14,451]], '#697598', 2);
        // Persistent visible cracks; clipped to the hull.
        ctx.save(); path(E.HULL,null,null); ctx.clip();
        for(const mark of game.damageMarks){
            const {x,y}=mark;
            line([[x-26,y-11],[x-14,y-2],[x-20,y+10],[x-7,y+20],[x-11,y+33]], '#ffb8a1', 1.8);
            line([[x-14,y-2],[x-2,y-12],[x+7,y-10],[x+18,y-22]], '#ff815e',1.5);
            line([[x-20,y+10],[x-33,y+19],[x-39,y+30]], '#ffa68e',1.2);
        }
        ctx.restore(); ctx.restore();
    }
    function drawFighter() {
        if (game.phase === 'over' && !game.shields) return;
        const p = game.player;
        ctx.save();ctx.translate(p.x,p.y);ctx.lineJoin='round';
        if(p.grace>0 && Math.floor(p.grace*14)%2)ctx.globalAlpha=.38;
        const boost=game.phase==='launch';
        if(game.phase!=='ready'){
            glow('#ff9246',12);path([[-16,-5],[-(boost?48:28)-Math.random()*10,0],[-16,5]],'#ff893a',null);
            path([[-17,-2],[-(boost?33:22)-Math.random()*4,0],[-17,2]],'#fff3c2',null);ctx.shadowBlur=0;
        }
        glow('#b8c8ff',5);path([[-17,-5],[-10,-9],[-17,-18],[-5,-17],[6,-9],[17,-6],[25,0],[17,6],[6,9],[-5,17],[-17,18],[-10,9],[-17,5]],'#1d263a','#f0f4ff',2);
        ctx.shadowBlur=0;path([[1,-5],[12,-3],[17,0],[12,3],[1,5],[-3,0]],'#8cace8','#ccd9ff',1);
        line([[-14,-5],[-14,5]],'#fafaff',2);
        if(p.grace>0){ctx.beginPath();ctx.arc(0,0,27,0,Math.PI*2);ctx.strokeStyle='#84b9ff99';ctx.lineWidth=2;ctx.stroke();}
        ctx.restore();
    }
    function drawRock(r){
        ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.angle);ctx.lineJoin='round';
        const pts=r.shape.map((v,i)=>[Math.cos(i*Math.PI*2/r.shape.length)*r.radius*v,Math.sin(i*Math.PI*2/r.shape.length)*r.radius*v]);
        // Inner facets and craters, all scaled from the same asteroid radius.
        glow('#c7c9f5',3);path(pts,'#22232e','#e2e3ed',2);ctx.shadowBlur=0;
        const s=r.radius/24;
        ctx.scale(s,s);path([[-9,-10],[-1,-14],[6,-10],[4,-4],[-4,-2]],'#13141e','#888b9e',1.3);
        path([[5,7],[12,3],[16,10],[9,15],[3,12]],'#171821','#888b9e',1.2);
        line([[-19,4],[-12,2],[-8,8],[-11,17]],'#74798b',1.1);
        ctx.restore();
        ctx.save();ctx.globalAlpha=.35;line([[r.x+r.radius+5,r.y],[r.x+r.radius+20,r.y-r.vy*.06]],'#a9afff',1.4);ctx.restore();
    }
    function burst(event) {
        const count=event.type==='hullHit'?46:24;
        for(let i=0;i<count;i++){
            const a=Math.random()*Math.PI*2,v=40+Math.random()*230,life=.25+Math.random()*.6;
            particles.push({x:event.x,y:event.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life,max:life,size:1+Math.random()*3,colour:i%3===0?'#fff4c0':i%3===1?'#ffb05e':'#ff5735'});
        }
        flashes.push({x:event.x,y:event.y,r:event.radius||24,life:.23});
    }
    function advanceEffects(dt){
        for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
        particles=particles.filter(p=>p.life>0);
        for(const f of flashes)f.life-=dt;flashes=flashes.filter(f=>f.life>0);
    }
    function render(){
        ctx.fillStyle='#020308';ctx.fillRect(0,0,E.WIDTH,E.HEIGHT);
        for(const s of stars){ctx.globalAlpha=s.a;ctx.fillStyle='#e0e3f6';ctx.fillRect(s.x,s.y,s.r,s.r);}
        ctx.globalAlpha=1;drawHull();
        if(game.phase!=='ready') drawFighter();
        for(const r of game.rocks)drawRock(r);
        ctx.save();glow('#a9cfff',8);for(const s of game.shots)line([[s.x-14,s.y],[s.x+5,s.y]],'#e8f8ff',3);ctx.restore();
        for(const f of flashes){ctx.save();ctx.globalAlpha=f.life/.23;glow('#ff783e',18);ctx.beginPath();ctx.arc(f.x,f.y,f.r*(1-f.life/.23)+4,0,Math.PI*2);ctx.strokeStyle='#ffd29b';ctx.lineWidth=2;ctx.stroke();ctx.restore();}
        for(const p of particles){ctx.globalAlpha=p.life/p.max;ctx.fillStyle=p.colour;ctx.fillRect(p.x,p.y,p.size,p.size);}ctx.globalAlpha=1;
        if(game.phase==='launch'){ctx.fillStyle='#c0caff';ctx.font='17px monospace';ctx.textAlign='center';ctx.fillText('FIGHTER LAUNCH',E.WIDTH/2,55);}
    }
    function initAudio(){
        if(muted)return;
        try{if(!audio){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio=new A();noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;} if(audio.state==='suspended')audio.resume().catch(()=>{});}catch(_){/* Audio is optional. */}
    }
    function sound(kind){
        if(muted||!audio||audio.state==='closed')return;
        const now=audio.currentTime;
        if(kind==='laser'){
            const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(920,now);o.frequency.exponentialRampToValueAtTime(260,now+.12);g.gain.setValueAtTime(.065,now);g.gain.exponentialRampToValueAtTime(.001,now+.14);o.connect(g).connect(audio.destination);o.start(now);o.stop(now+.15);return;
        }
        const launch=kind==='launch', duration=launch?1.55:kind==='over'?.75:kind==='hullHit'?.45:.23;
        const n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();n.buffer=noise;f.type='lowpass';f.frequency.setValueAtTime(launch?110:1600,now);f.frequency.exponentialRampToValueAtTime(launch?1100:70,now+duration);g.gain.setValueAtTime(.001,now);g.gain.linearRampToValueAtTime(launch?.17:.16,now+.035);g.gain.exponentialRampToValueAtTime(.001,now+duration);n.connect(f).connect(g).connect(audio.destination);n.start(now);n.stop(now+duration);if(launch){launchSound=n;n.onended=()=>{if(launchSound===n)launchSound=null;};}
    }
    function cancelLaunch(){if(launchSound){try{launchSound.stop();}catch(_){}launchSound=null;}}
    for(let i=0;i<10;i++)$('hullMeter').appendChild(document.createElement('i'));
    for(let i=0;i<3;i++)$('shieldMeter').appendChild(document.createElement('i'));
    function hud(){
        $('score').textContent=String(game.score).padStart(6,'0');$('level').textContent='LEVEL '+String(game.level).padStart(2,'0');
        $('hullText').textContent=game.hull+'%';$('hullMeter').setAttribute('aria-valuenow',game.hull);
        [...$('hullMeter').children].forEach((el,i)=>el.className=i<Math.ceil(game.hull/10)?game.hull<=30?'critical':game.hull<=60?'warning':'full':'');
        $('shieldText').textContent=game.shields+' / 3';[...$('shieldMeter').children].forEach((el,i)=>el.className=i<game.shields?'full':'');
    }
    function overlay(label,title,text,button){$('overlayLabel').textContent=label;$('overlayTitle').textContent=title;$('overlayText').textContent=text;$('start').textContent=button;$('overlay').hidden=false;}
    function begin(){initAudio();cancelLaunch();E.start(game);particles=[];flashes=[];keys.clear();touch.clear();touch.setEnabled(true);paused=false;accumulator=0;$('overlay').hidden=true;$('pause').disabled=false;$('pause').textContent='Pause';$('stop').disabled=false;canvas.focus({preventScroll:true});sound('launch');hud();}
    function togglePause(){if(game.phase!=='playing'&&game.phase!=='launch')return;paused=!paused;keys.clear();touch.setEnabled(!paused);accumulator=0;$('pause').textContent=paused?'Resume':'Pause';if(paused){cancelLaunch();overlay('MISSION PAUSED','Paused','Press P or select Resume to continue.','Resume');}else{$('overlay').hidden=true;canvas.focus({preventScroll:true});}}
    function stop(){cancelLaunch();Object.assign(game,E.createGame());paused=false;keys.clear();touch.setEnabled(false);particles=[];flashes=[];accumulator=0;$('pause').disabled=true;$('pause').textContent='Pause';$('stop').disabled=true;overlay('MISSION 01','Defend the mother ship','Intercept the incoming asteroid storm before it destroys your ship. Keep your fighter alive.','Launch fighter');hud();}
    $('start').addEventListener('click',()=>paused?togglePause():begin());$('pause').addEventListener('click',togglePause);$('stop').addEventListener('click',stop);
    $('mute').addEventListener('click',()=>{muted=!muted;$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted);if(muted){cancelLaunch();if(audio)audio.suspend().catch(()=>{});}else initAudio();});
    const controls=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space','KeyP','Escape']);
    window.addEventListener('keydown',e=>{if(!controls.has(e.code)||game.phase==='ready'||game.phase==='over')return;if(e.target instanceof HTMLButtonElement&&e.code==='Space')return;e.preventDefault();if(e.code==='KeyP'||e.code==='Escape'){if(!e.repeat)togglePause();return;}if(!paused)keys.add(e.code);});
    window.addEventListener('keyup',e=>keys.delete(e.code));
    window.addEventListener('blur',()=>{keys.clear();touch.clear();if(!paused&&(game.phase==='playing'||game.phase==='launch'))togglePause();});
    document.addEventListener('visibilitychange',()=>{
        keys.clear();touch.clear();
        if(document.hidden&&!paused&&(game.phase==='playing'||game.phase==='launch'))togglePause();
    });
    const has=(a,b)=>keys.has(a)||keys.has(b);
    function frame(now){
        const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
        if(!paused){
            if(game.phase==='playing'||game.phase==='launch'){
                accumulator+=dt;
                const input={up:has('ArrowUp','KeyW')||touch.has('up'),down:has('ArrowDown','KeyS')||touch.has('down'),left:has('ArrowLeft','KeyA')||touch.has('left'),right:has('ArrowRight','KeyD')||touch.has('right'),fire:keys.has('Space')||touch.has('fire')};
                while(accumulator>=E.STEP&&(game.phase==='playing'||game.phase==='launch')){
                    E.tick(game,input);accumulator-=E.STEP;
                    for(const event of game.events){sound(event.type);if(['destroy','fighterHit','hullHit'].includes(event.type))burst(event);}
                    if(game.phase==='over'){$('pause').disabled=true;$('stop').disabled=true;keys.clear();touch.setEnabled(false);overlay('GAME OVER',game.reason,'Final score: '+game.score+' · Level '+game.level,'Play again');}
                }
                hud();
            }
            advanceEffects(dt);
        }
        render();requestAnimationFrame(frame);
    }
    hud();requestAnimationFrame(frame);
})();
