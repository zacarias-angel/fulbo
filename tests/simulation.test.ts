import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Simulation,defaultConfig} from '../client/src/game/simulation.ts';
import {motionTuning} from '../client/src/character/motion.ts';
function running(seed=1){const s=new Simulation();s.start(seed);s.step(3);return s;}
test('seeded rows reproduce and always leave two free lanes',()=>{const a=running(42),b=running(42);for(let i=0;i<300;i++){a.spawn();b.spawn();}assert.deepEqual(a.items,b.items);for(let i=0;i<a.items.length;i+=5){const row=a.items.slice(i,i+5);assert.equal(row.filter(o=>o.kind!=='coin').length,1);assert.ok(row.filter(o=>o.kind==='coin').every(c=>c.lane!==row[0].lane));}});
test('swept collisions hit once, including at high travel speeds',()=>{const s=running();s.items=[{id:0,kind:'defender',lane:0,z:-2,handled:false}];s.step(.4);assert.equal(s.energy,2);s.step(.01);assert.equal(s.energy,2);});
test('jump clears low barrier, but not a defender',()=>{for(const kind of ['barrier','defender'] as const){const s=running();s.jumpTime=.4;s.items=[{id:0,kind,lane:0,z:-.8,handled:false}];s.step(1/60);assert.equal(s.energy,kind==='barrier'?3:2);}});
test('coin and dodge scoring, lane limits, pause and reset',()=>{const s=running();s.items=[{id:0,kind:'coin',lane:0,z:-.7,handled:false},{id:1,kind:'defender',lane:-1,z:-.7,handled:false}];s.step(1/60);assert.equal(s.coins,1);assert.equal(s.score,60);s.action('RIGHT');s.action('RIGHT');assert.equal(s.lane,1);s.action('PAUSE');const d=s.distance;s.step(1);assert.equal(s.distance,d);s.action('PAUSE');assert.equal(s.phase,'RUNNING');s.start(2);assert.equal(s.score,0);assert.equal(s.coins,0);assert.equal(s.energy,3);assert.equal(s.items.length,0);});
test('countdown pauses and resumes without skipping',()=>{const s=new Simulation();s.start();s.step(1);s.pause();s.step(100);assert.equal(s.countdown,2);s.action('PAUSE');assert.equal(s.phase,'COUNTDOWN');s.step(2);assert.equal(s.phase,'RUNNING');});
test('duration ends a run and energy depletion ends immediately',()=>{const s=new Simulation({...defaultConfig,duration:1});s.start();s.step(3);for(let i=0;i<61;i++)s.step(1/60);assert.equal(s.phase,'RESULTS');assert.equal(s.time,1);const b=running();b.energy=1;b.items=[{id:0,kind:'defender',lane:0,z:-.7,handled:false}];b.step(1/60);assert.equal(b.phase,'RESULTS');});
test('lane change has preparation, continuous travel and an exact landing',()=>{
 const s=running();s.action('RIGHT');s.step(.05);assert.equal(s.x,0);
 s.step(.20);assert.ok(s.x>.1&&s.x<1,'player crossed before the gesture');
 let previous=s.x;while(s.laneChanging){s.step(1/60);assert.ok(s.x>=previous&&s.x-previous<.16);previous=s.x;}
 assert.equal(s.x,2.5);assert.equal(s.laneProgress,1);
});
test('a queued reversal preserves current motion, pause freezes it, and collisions use actual travel',()=>{
 const s=running();s.action('RIGHT');s.step(.20);const id=s.laneTransitionId,x=s.x;
 s.action('LEFT');assert.equal(s.laneTransitionId,id);assert.equal(s.x,x);assert.equal(s.queuedLane,0);
 s.pause();s.step(2);assert.equal(s.x,x);s.action('PAUSE');
 s.items=[{id:0,kind:'defender',lane:0,z:-.7,handled:false}];s.step(1/60);assert.equal(s.energy,2,'collision must not use the destination lane');
 s.step(motionTuning.dodge.duration);assert.equal(s.lane,0);assert.equal(s.laneTransitionId,id+1);
 s.step(motionTuning.dodge.duration);assert.equal(s.x,0);assert.equal(s.queuedLane,null);
});
