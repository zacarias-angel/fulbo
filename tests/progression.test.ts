import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Simulation,defaultConfig,isHazard,blockedLanes} from '../client/src/game/simulation.ts';
import {difficultyAt,gameBalance} from '../client/src/game/balance.ts';
import {motionTuning} from '../client/src/character/motion.ts';

function running(seed=1){const s=new Simulation();s.start(seed);s.step(3);s.spawnIn=999;return s;}

test('difficulty progresses in five levels without resetting when time is added',()=>{
 let gap=Infinity;
 for(const [index,time] of [0,20,40,60,80].entries()){
  const d=difficultyAt(time);assert.equal(d.level,index+1);assert.ok(d.rowGap<gap);gap=d.rowGap;
 }
 const s=running();s.time=80;s.extraTime=40;s.step(1/60);assert.equal(s.difficulty.level,5);assert.ok(s.speed>s.config.initialSpeed);
 s.time=120;s.config={...defaultConfig,duration:180};s.step(1/60);assert.equal(s.speed,s.config.maxSpeed);
 assert.ok(difficultyAt(0).wallChance>0);assert.ok(difficultyAt(80).slideChance>difficultyAt(20).slideChance);
});

test('level one starts with the complete former level-four difficulty profile',()=>{
 const initial=difficultyAt(0);assert.equal(initial.level,1);assert.equal(initial.label,'MODO PRO');
 assert.equal(initial.rowGap,.95);assert.equal(initial.doubleChance,.50);assert.equal(initial.wallChance,.19);
 assert.equal(initial.defenderChance,.60);assert.equal(initial.slideChance,.532);
 assert.equal(initial.rivalMinSpeed,3.52);assert.equal(initial.rivalMaxSpeed,5.04);assert.equal(defaultConfig.initialSpeed,26.4);
 assert.equal(defaultConfig.maxSpeed,40);assert.equal(gameBalance.wallStartSeconds,0);
 const final=difficultyAt(100);assert.ok(final.rowGap<initial.rowGap&&final.doubleChance>initial.doubleChance&&final.slideChance>initial.slideChance);
});

test('clock extends the real deadline, is collected once, freezes in pause and resets cleanly',()=>{
 const s=running();s.time=89.98;s.items=[{id:1,kind:'clock',lane:0,z:-.7,handled:false}];
 s.step(.04);assert.equal(s.phase,'RUNNING');assert.equal(s.timeLimit,95);assert.equal(s.clocks,1);assert.equal(s.extraTime,5);assert.equal(s.remaining,5);
 s.step(.02);assert.equal(s.clocks,1);assert.equal(s.events.filter(e=>e.type==='time').length,1);
 s.pause();const time=s.time,flash=s.timeBonusFlash;s.step(10);assert.equal(s.time,time);assert.equal(s.timeBonusFlash,flash);s.action('PAUSE');
 s.items=[];s.time=94.99;s.step(.02);assert.equal(s.phase,'RESULTS');assert.equal(s.time,95);
 s.start(2);assert.equal(s.extraTime,0);assert.equal(s.clocks,0);assert.equal(s.timeLimit,90);assert.equal(s.timeBonusFlash,0);assert.equal(s.difficulty.level,1);
});

test('extra time never exceeds the ten minute session limit',()=>{
 const s=running();s.config={...defaultConfig,duration:598};s.time=597;
 s.items=[{id:1,kind:'clock',lane:0,z:-.7,handled:false}];s.step(1/60);assert.equal(s.timeLimit,600);assert.equal(s.lastTimeBonus,2);
 s.items=[{id:2,kind:'clock',lane:0,z:-.7,handled:false}];s.step(1/60);assert.equal(s.timeLimit,600);assert.equal(s.clocks,1);
 s.time=599.99;s.step(.02);assert.equal(s.phase,'RESULTS');assert.equal(s.time,600);
});

test('seeded rows retain old obstacles, have two-person walls and guide pickups through a free lane',()=>{
 const kinds=new Set<string>();let walls=0,clocks=0;
 for(const time of [0,25,45,65,90]){
  const a=running(42),b=running(42);a.time=b.time=time;
  let lastWall=-999,previousArrival=-Infinity,previousSafe=0;
  for(let row=0;row<80;row++){
   a.spawn();b.spawn();const items=a.items.filter(item=>item.rowId===row),hazards=items.filter(isHazard);
   assert.ok(hazards.length>=1&&hazards.length<=2);const hazard=hazards[0];hazards.forEach(item=>kinds.add(item.kind));
   const blocked=[...new Set(hazards.flatMap(blockedLanes))];assert.ok(blocked.length<=2);assert.ok(!blocked.includes(hazard.safeLane!));
   for(const item of items.filter(item=>!isHazard(item)))assert.equal(item.lane,hazard.safeLane);
   const required=Math.max(a.difficulty.rowGap,Math.abs(hazard.safeLane!-previousSafe)*motionTuning.dodge.duration+gameBalance.laneReactionMargin);
   assert.ok(hazard.arrivalAt!-previousArrival>=required-.001);previousArrival=hazard.arrivalAt!;previousSafe=hazard.safeLane!;
   assert.ok(hazards.every(item=>item.arrivalAt===hazard.arrivalAt&&item.safeLane===hazard.safeLane));
   if(hazard.kind==='wall'){
    assert.ok(time>=gameBalance.wallStartSeconds);assert.equal(blocked[1]-blocked[0],1);assert.ok(row-lastWall>=gameBalance.wallCooldownRows);lastWall=row;walls++;
   }
   clocks+=items.filter(item=>item.kind==='clock').length;
  }
  assert.deepEqual(a.items,b.items);
 }
 assert.ok(kinds.has('barrier')&&kinds.has('defender')&&kinds.has('wall'));assert.ok(walls>0&&clocks>0);
});

test('the opening has former level-four density and later levels keep increasing it',()=>{
 const rows=[0,0,0,0,0],actors=[0,0,0,0,0];let pairedRows=0,maxVisible=0,steadyOpeningActors=0;
 for(let seed=1;seed<=20;seed++){
  const s=new Simulation({...defaultConfig,duration:120});s.start(seed);s.step(3);const passed=new Set<number>(),counted=new Set<number>();
  for(let tick=0;tick<100*60;tick++){
   const next=s.items.filter(item=>isHazard(item)&&!item.handled&&item.z<0).sort((a,b)=>(a.arrivalAt??Infinity)-(b.arrivalAt??Infinity))[0];
   if(next&&!s.laneChanging&&next.safeLane!==s.lane)s.action(next.safeLane!<s.lane?'LEFT':'RIGHT');
   s.step(1/60);assert.equal(s.energy,3);
   const visible=s.items.filter(item=>isHazard(item)&&item.z>-65&&item.z<5);
   maxVisible=Math.max(maxVisible,visible.reduce((sum,item)=>sum+(item.kind==='wall'?2:1),0));
   for(const item of s.items.filter(isHazard)){
    const row=item.rowId!;
    if(!counted.has(row)){const group=s.items.filter(other=>other.rowId===row&&isHazard(other));if(group.length===2)pairedRows++;counted.add(row);}
    if(item.handled&&!passed.has(row)){
     passed.add(row);const level=s.difficulty.level-1,group=s.items.filter(other=>other.rowId===row&&isHazard(other)),count=group.reduce((sum,other)=>sum+(other.kind==='wall'?2:1),0);rows[level]++;actors[level]+=count;
     if(s.time>=5&&s.time<20)steadyOpeningActors+=count;
    }
   }
  }
 }
 const average=rows.map(total=>total/20),averageActors=actors.map(total=>total/20);
 const openingRate=steadyOpeningActors/15;
 assert.ok(average[0]>=15&&averageActors[0]>=24&&openingRate>=28,JSON.stringify({average,averageActors,openingRate}));
 assert.ok(averageActors[4]>averageActors[0]*1.15);assert.ok(pairedRows>100);assert.ok(maxVisible>=5);
 console.log('Density per 20s:',JSON.stringify({rows:average,obstacles:averageActors,steadyOpeningRate:openingRate,maxVisible}));
});

test('clock pickups retain a real-time cooldown despite denser late rows',()=>{
 const s=running();s.time=50;s.spawn();assert.equal(s.items.filter(item=>item.kind==='clock').length,1);
 for(let i=0;i<20;i++)s.spawn();assert.equal(s.items.filter(item=>item.kind==='clock').length,1);
 s.time+=gameBalance.clockCooldownSeconds;s.spawn();assert.equal(s.items.filter(item=>item.kind==='clock').length,2);
 s.start(2);assert.equal(s.lastClockAt,-gameBalance.clockCooldownSeconds);assert.equal(s.nextSpawnGap,gameBalance.initialRowGap);
});

test('a human wall blocks both occupied lanes including the space between players, but leaves the third free',()=>{
 for(const x of [-2.5,-1.25,0,2.5]){
  const s=running();s.x=x;s.lane=Math.round(x/2.5);s.items=[{id:1,kind:'wall',lane:-1,z:-.7,handled:false}];s.step(1/60);
  assert.equal(s.energy,x===2.5?3:2);s.step(.03);assert.equal(s.events.filter(e=>e.type==='hit').length,x===2.5?0:1);
 }
 const jumper=running();jumper.jumpTime=.48;jumper.items=[{id:1,kind:'wall',lane:-1,z:-.7,handled:false}];jumper.step(1/60);assert.equal(jumper.energy,3);assert.equal(jumper.sombreros,1);
});

test('actual controls can follow a no-jump route across many seeds and speed ranges',()=>{
 let humanWalls=0;
 for(const maxSpeed of [32,40])for(let seed=1;seed<=30;seed++){
  const s=new Simulation({...defaultConfig,maxSpeed});s.start(seed);s.step(3);
  const seen=new Set<number>();
  for(let step=0;step<110*60&&s.phase==='RUNNING';step++){
   const next=s.items.filter(item=>isHazard(item)&&!item.handled&&item.z<0).sort((a,b)=>(a.arrivalAt??Infinity)-(b.arrivalAt??Infinity))[0];
   if(next){
    if(next.kind==='wall'&&!seen.has(next.id)){humanWalls++;seen.add(next.id);}
    const target=next.safeLane!;
    if(!s.laneChanging&&target!==s.lane)s.action(target<s.lane?'LEFT':'RIGHT');
   }
   s.step(1/60);
   assert.equal(s.energy,3,`No reachable route: seed ${seed}, speed ${maxSpeed}, time ${s.time}, next ${JSON.stringify(next)}`);
  }
 }
 assert.ok(humanWalls>50);
});

test('the opening encounter arrives within three seconds and later encounters remain close',()=>{
 for(let seed=1;seed<=40;seed++){
  const s=new Simulation();s.start(seed);s.step(3);
  while(s.items.length===0)s.step(1/60);
  const first=s.items.find(isHazard)!;assert.ok(first.arrivalAt!<3.1);assert.ok(first.z>-65,'opening obstacle is still too far away');
  for(let i=0;i<30*60&&s.phase==='RUNNING';i++){
   const next=s.items.filter(item=>isHazard(item)&&!item.handled).sort((a,b)=>(a.arrivalAt??Infinity)-(b.arrivalAt??Infinity))[0];
   if(next&&!s.laneChanging&&next.safeLane!==s.lane)s.action(next.safeLane!<s.lane?'LEFT':'RIGHT');
   s.step(1/60);
   for(const item of s.items.filter(isHazard))if(!item.handled)assert.ok((item.arrivalAt??0)-s.time<3.3,'encounter buffer grew too distant');
  }
 }
});

test('streaks reward continuity without changing point values and reset on impact/restart',()=>{
 const s=running();for(let i=0;i<10;i++)s.reward(10,'coin');assert.equal(s.score,100);assert.equal(s.streak,10);assert.equal(s.bestStreak,10);assert.equal(s.events.filter(event=>event.type==='streak').length,1);
 s.items=[{id:1,kind:'barrier',lane:0,z:-.7,handled:false}];s.step(1/60);assert.equal(s.streak,0);assert.equal(s.bestStreak,10);
 s.start(2);assert.equal(s.streak,0);assert.equal(s.bestStreak,0);assert.equal(s.nearMisses,0);
});

test('a tight lateral escape emits near-miss feedback once',()=>{
 const s=running();s.x=1.05;s.items=[{id:1,kind:'defender',lane:0,z:-.7,handled:false}];s.step(1/60);s.step(.02);
 assert.equal(s.energy,3);assert.equal(s.score,50);assert.equal(s.nearMisses,1);assert.equal(s.events.filter(event=>event.type==='nearMiss').length,1);
});
