import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Simulation,defaultConfig,isHazard,blockedLanes} from '../client/src/game/simulation.ts';
import {motionTuning} from '../client/src/character/motion.ts';
function running(seed=1){const s=new Simulation();s.start(seed);s.step(3);return s;}
test('seeded opening rows already include advanced patterns and a free corridor',()=>{
 const a=running(42),b=running(42);let doubles=0,walls=0;
 for(let i=0;i<80;i++){a.spawn();b.spawn();const row=a.items.filter(item=>item.rowId===i),hazards=row.filter(isHazard);assert.ok(hazards.length>=1&&hazards.length<=2);if(hazards.length===2)doubles++;if(hazards[0].kind==='wall')walls++;
  const blocked=[...new Set(hazards.flatMap(blockedLanes))];assert.ok(blocked.length<=2&&!blocked.includes(hazards[0].safeLane!));
  assert.ok(row.filter(item=>!isHazard(item)).every(item=>item.lane===hazards[0].safeLane));
 }
 assert.deepEqual(a.items,b.items);assert.ok(doubles>0&&walls>0);
});
test('swept collisions hit once, including at high travel speeds',()=>{const s=running();s.items=[{id:0,kind:'defender',lane:0,z:-2,handled:false}];s.step(.4);assert.equal(s.energy,2);s.step(.01);assert.equal(s.energy,2);});
test('a well-timed jump clears a barrier or a standing rival',()=>{for(const kind of ['barrier','defender'] as const){const s=running();s.jumpTime=.4;s.items=[{id:0,kind,lane:0,z:-.8,handled:false}];s.step(1/60);assert.equal(s.energy,3);if(kind==='defender'){assert.equal(s.sombreros,1);assert.equal(s.score,100);}}});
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
test('rivals approach, telegraph a single slide and freeze in pause',()=>{
 const s=running();s.items=[{id:10,kind:'defender',lane:-1,z:-12,handled:false,tackle:'slide',approachSpeed:4,slideElapsed:-1},{id:11,kind:'coin',lane:1,z:-12,handled:false}];
 s.step(.2);assert.ok(s.items[0].z>s.items[1].z);assert.equal(s.items[0].slideElapsed,0);assert.equal(s.events.filter(e=>e.type==='slide').length,1);
 s.step(.1);assert.ok((s.items[0].slideElapsed??0)>0);assert.equal(s.events.filter(e=>e.type==='slide').length,1);
 s.pause();const before=JSON.stringify(s.items);s.step(1);assert.equal(JSON.stringify(s.items),before);
});
test('low slides can be jumped, grounded hits count once, and sombrero reward is not duplicated',()=>{
 const jumper=running();jumper.jumpTime=.15;jumper.items=[{id:1,kind:'defender',lane:0,z:-.7,handled:false,tackle:'slide',slideElapsed:.3}];
 jumper.step(1/60);assert.equal(jumper.energy,3);assert.equal(jumper.sombreros,1);assert.equal(jumper.score,100);jumper.step(.02);assert.equal(jumper.score,100);
 const grounded=running();grounded.items=[{id:1,kind:'defender',lane:0,z:-.7,handled:false,tackle:'slide',slideElapsed:.3}];grounded.step(1/60);grounded.step(.02);assert.equal(grounded.energy,2);assert.equal(grounded.events.filter(e=>e.type==='hit').length,1);
});
test('jump has one launch and landing, and resetting clears trick state/events',()=>{
 const s=running();s.action('JUMP');s.action('JUMP');assert.equal(s.jumpId,1);assert.equal(s.events.filter(e=>e.type==='jump').length,1);
 s.step(motionTuning.jump.duration);assert.equal(s.jumpTime,-1);assert.equal(s.events.filter(e=>e.type==='land').length,1);
 for(let i=0;i<100;i++)s.emit('coin');assert.equal(s.events.length,64);
 s.start(2);assert.equal(s.events.length,0);assert.equal(s.jumpId,0);assert.equal(s.sombreros,0);
});
