import {laneTravel,motionTuning} from '../character/motion.ts';
import {difficultyAt,gameBalance} from './balance.ts';

export type Action = 'LEFT' | 'RIGHT' | 'JUMP' | 'PAUSE';
export type Phase = 'MENU' | 'COUNTDOWN' | 'RUNNING' | 'PAUSED' | 'RESULTS';
export type Config = {duration:number;maxEnergy:number;initialSpeed:number;maxSpeed:number};
export const defaultConfig:Config={duration:90,maxEnergy:3,initialSpeed:18,maxSpeed:32};
export type Item={id:number;kind:'coin'|'clock'|'barrier'|'defender'|'wall';lane:number;z:number;handled:boolean;tackle?:'run'|'slide';approachSpeed?:number;slideElapsed?:number;rowId?:number;safeLane?:number;arrivalAt?:number;encounterGap?:number};
export type GameEvent={id:number;type:'coin'|'time'|'level'|'hit'|'dodge'|'sombrero'|'slide'|'jump'|'land'|'turn'|'nearMiss'|'streak';x:number;z:number};
export function isHazard(item:Item){return item.kind==='barrier'||item.kind==='defender'||item.kind==='wall';}
export function blockedLanes(item:Item){return item.kind==='wall'?[item.lane,item.lane+1]:isHazard(item)?[item.lane]:[];}
export class Simulation {
 phase:Phase='MENU'; lane=0; x=0; height=0; jumpTime=-1; time=0; distance=0; score=0; energy=3; speed=defaultConfig.initialSpeed;
 countdown=3; invulnerable=0; items:Item[]=[]; seed=1; nextId=0; spawnIn:number=gameBalance.firstSpawnDelay; dodges=0; coins=0; feedback=''; feedbackTime=0;
 jumpId=0;sombreros=0;events:GameEvent[]=[];nextEventId=0;
  extraTime=0;clocks=0;timeBonusFlash=0;lastTimeBonus=0;levelFlash=0;lastLevel=1;
 streak=0;bestStreak=0;nearMisses=0;
 reward(points:number,type:GameEvent['type'],x=this.x,z=0){
  this.score+=points;this.streak++;this.bestStreak=Math.max(this.bestStreak,this.streak);this.emit(type,x,z);
  if(this.streak%10===0)this.emit('streak');
 }
 nextRowId=0;lastWallRow=-gameBalance.wallCooldownRows;lastClockRow=-gameBalance.clockEveryRows;lastSafeLane=0;
 lastClockAt=-gameBalance.clockCooldownSeconds;nextSpawnGap:number=gameBalance.initialRowGap;
 get difficulty(){return difficultyAt(this.time);}
 get timeLimit(){return Math.min(gameBalance.maxSessionSeconds,this.config.duration+this.extraTime);}
 emit(type:GameEvent['type'],x=this.x,z=0){this.events.push({id:this.nextEventId++,type,x,z});if(this.events.length>64)this.events.shift();}
  config:Config;
 laneTransitionId=0;laneTransitionElapsed:number=motionTuning.dodge.duration;
 laneTransitionFrom=0;laneTransitionTo=0;queuedLane:number|null=null;
 get laneChanging(){return this.laneTransitionElapsed<motionTuning.dodge.duration;}
 get laneProgress(){return Math.min(1,this.laneTransitionElapsed/motionTuning.dodge.duration);}
 beginLaneChange(lane:number){
  this.lane=lane;this.laneTransitionFrom=this.x;this.laneTransitionTo=lane*2.5;
  this.laneTransitionElapsed=0;this.laneTransitionId++;
  this.emit('turn');
 }
 constructor(config:Config=defaultConfig){this.config=config;this.energy=config.maxEnergy;}
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 start(seed=Date.now()){
  this.seed=seed>>>0;this.phase='COUNTDOWN';this.lane=0;this.x=0;this.height=0;this.jumpTime=-1;
  this.time=0;this.distance=0;this.score=0;this.energy=this.config.maxEnergy;this.speed=this.config.initialSpeed;
  this.countdown=3;this.invulnerable=0;this.items=[];this.nextId=0;this.spawnIn=gameBalance.firstSpawnDelay;
  this.dodges=0;this.coins=0;this.feedback='';this.feedbackTime=0;
  this.laneTransitionId=0;this.laneTransitionElapsed=motionTuning.dodge.duration;this.laneTransitionFrom=0;this.laneTransitionTo=0;this.queuedLane=null;
  this.jumpId=0;this.sombreros=0;this.events=[];this.nextEventId=0;
  this.extraTime=0;this.clocks=0;this.timeBonusFlash=0;this.lastTimeBonus=0;this.levelFlash=0;this.lastLevel=1;
  this.nextRowId=0;this.lastWallRow=-gameBalance.wallCooldownRows;this.lastClockRow=-gameBalance.clockEveryRows;this.lastSafeLane=0;
  this.lastClockAt=-gameBalance.clockCooldownSeconds;this.nextSpawnGap=gameBalance.initialRowGap;
  this.streak=0;this.bestStreak=0;this.nearMisses=0;
 }
 action(action:Action){
  if(action==='PAUSE'){if(this.phase==='RUNNING'||this.phase==='COUNTDOWN'){this.resumePhase=this.phase;this.phase='PAUSED';}else if(this.phase==='PAUSED')this.phase=this.resumePhase;return;}
  if(this.phase!=='RUNNING')return;
   if(action==='LEFT'||action==='RIGHT'){
    const target=Math.max(-1,Math.min(1,this.lane+(action==='LEFT'?-1:1)));
    if(this.laneChanging)this.queuedLane=target===this.lane?null:target;
    else if(target!==this.lane)this.beginLaneChange(target);
   }
   if(action==='JUMP'&&this.jumpTime<0){this.jumpTime=0;this.jumpId++;this.emit('jump');}
 }
 resumePhase:Phase='RUNNING';
 pause(){if(this.phase==='RUNNING'||this.phase==='COUNTDOWN')this.action('PAUSE');}
  predictTravel(seconds:number){
   const integral=(duration:number)=>{
    const acceleration=(this.config.maxSpeed-this.config.initialSpeed)/gameBalance.rampSeconds;
    const ramp=Math.min(duration,Math.max(0,gameBalance.rampSeconds-this.time));
    const speed=this.config.initialSpeed+(this.config.maxSpeed-this.config.initialSpeed)*Math.min(1,this.time/gameBalance.rampSeconds);
    return speed*ramp+.5*acceleration*ramp*ramp+this.config.maxSpeed*(duration-ramp);
   };
   return integral(seconds)-.35*integral(Math.min(seconds,Math.max(0,this.invulnerable-1)));
  }
  arrivalEta(z:number,approach=0){
   let low=0,high=Math.max(1,-z/(Math.max(.1,this.config.initialSpeed*.65)+approach)+1);
   for(let i=0;i<22;i++){const mid=(low+high)/2;if(this.predictTravel(mid)+approach*mid<-z)low=mid;else high=mid;}
   return high;
  }
   chooseSafeLane(candidates:number[],level:number){
    if(level<3){candidates.sort((a,b)=>Math.abs(a-this.lastSafeLane)-Math.abs(b-this.lastSafeLane));return candidates[0];}
    const near=candidates.filter(lane=>Math.abs(lane-this.lastSafeLane)<=1);
    if(near.length&&this.random()<.82){
     const moving=near.filter(lane=>lane!==this.lastSafeLane),pool=moving.length&&this.random()<.65?moving:near;
     return pool[Math.floor(this.random()*pool.length)];
    }
    return candidates[Math.floor(this.random()*candidates.length)];
   }
   spawn(){
   const difficulty=this.difficulty,rowId=this.nextRowId++;
   const humanWall=rowId-this.lastWallRow>=gameBalance.wallCooldownRows&&this.random()<difficulty.wallChance;
   let lane=Math.floor(this.random()*3)-1;
    const kind:Item['kind']=humanWall?'wall':this.random()<difficulty.defenderChance?'defender':'barrier';
    const double=!humanWall&&difficulty.doubleChance>0&&this.random()<difficulty.doubleChance;
   let safeLane:number;
   if(humanWall){lane=this.random()<.5?-1:0;safeLane=lane===-1?1:-1;this.lastWallRow=rowId;}
    else safeLane=this.chooseSafeLane(double?[-1,0,1]:[-1,0,1].filter(value=>value!==lane),difficulty.level);
    const specs:{kind:Item['kind'];lane:number;approach:number}[]=[];
    const lanes=double?[-1,0,1].filter(value=>value!==safeLane):[lane];
    for(const [index,blocked] of lanes.entries()){
     const itemKind=index===0?kind:this.random()<difficulty.defenderChance?'defender':'barrier';
     specs.push({kind:itemKind,lane:blocked,approach:itemKind==='defender'?difficulty.rivalMinSpeed+this.random()*(difficulty.rivalMaxSpeed-difficulty.rivalMinSpeed):0});
    }
    const moves=Math.abs(safeLane-this.lastSafeLane);
    const encounterGap=Math.max(difficulty.rowGap,moves*motionTuning.dodge.duration+gameBalance.laneReactionMargin);
    this.nextSpawnGap=encounterGap;
     let arrival:number=humanWall?gameBalance.wallPreviewSeconds:gameBalance.previewSeconds;
   // Schedule encounter times, not just spawn distances: runners must not catch a wall row.
   for(const item of this.items)if(isHazard(item)&&!item.handled&&item.z<0){
     arrival=Math.max(arrival,this.arrivalEta(item.z,item.approachSpeed??0)+encounterGap);
   }
    const arrivalAt=this.time+arrival;
    for(const spec of specs){
     const obstacle:Item={id:this.nextId++,kind:spec.kind,lane:spec.lane,z:-(this.predictTravel(arrival)+spec.approach*arrival),handled:false,rowId,safeLane,arrivalAt,encounterGap};
     if(spec.kind==='defender'){obstacle.tackle=this.random()<difficulty.slideChance?'slide':'run';obstacle.approachSpeed=spec.approach;obstacle.slideElapsed=-1;}
     this.items.push(obstacle);
    }
    const clock=this.time>=gameBalance.clockStartSeconds&&rowId-this.lastClockRow>=gameBalance.clockEveryRows&&this.time-this.lastClockAt>=gameBalance.clockCooldownSeconds&&this.timeLimit<gameBalance.maxSessionSeconds;
    if(clock){this.lastClockRow=rowId;this.lastClockAt=this.time;}
   for(let i=0;i<4;i++){
    const pickupArrival=arrival+.04+i*.11;
    this.items.push({id:this.nextId++,kind:clock&&i===2?'clock':'coin',lane:safeLane,z:-this.predictTravel(pickupArrival),handled:false,rowId,safeLane,arrivalAt:this.time+pickupArrival});
   }
   this.lastSafeLane=safeLane;
  }
 step(dt:number){
  if(this.phase==='COUNTDOWN'){this.countdown-=dt;if(this.countdown<=0)this.phase='RUNNING';return;}
  if(this.phase!=='RUNNING')return;
   this.time=Math.min(gameBalance.maxSessionSeconds,this.time+dt);
   this.timeBonusFlash=Math.max(0,this.timeBonusFlash-dt);this.levelFlash=Math.max(0,this.levelFlash-dt);
  this.invulnerable=Math.max(0,this.invulnerable-dt);this.feedbackTime=Math.max(0,this.feedbackTime-dt);
   const difficulty=this.difficulty;
   if(difficulty.level>this.lastLevel){this.lastLevel=difficulty.level;this.levelFlash=1.6;this.emit('level');}
   this.speed=(this.config.initialSpeed+(this.config.maxSpeed-this.config.initialSpeed)*difficulty.progress)*(this.invulnerable>1?.65:1);
  const travel=this.speed*dt;this.distance+=travel;
   if(this.laneChanging){
    this.laneTransitionElapsed=Math.min(motionTuning.dodge.duration,this.laneTransitionElapsed+dt);
    this.x=this.laneTransitionFrom+(this.laneTransitionTo-this.laneTransitionFrom)*laneTravel(this.laneProgress);
    if(!this.laneChanging){
     this.x=this.laneTransitionTo;
     if(this.queuedLane!==null){const next=this.queuedLane;this.queuedLane=null;this.beginLaneChange(next);}
    }
   }
   if(this.jumpTime>=0){this.jumpTime+=dt;this.height=motionTuning.jump.height*Math.sin(Math.PI*Math.min(1,this.jumpTime/motionTuning.jump.duration));if(this.jumpTime>=motionTuning.jump.duration){this.jumpTime=-1;this.height=0;this.emit('land');}}
     this.spawnIn-=dt;if(this.spawnIn<=0){this.spawn();this.spawnIn=this.nextSpawnGap;}
  for(const item of this.items){
    const prev=item.z;item.z+=travel+(item.kind==='defender'?(item.approachSpeed??0)*dt:0);
    if(item.kind==='defender'&&item.tackle==='slide'){
     if((item.slideElapsed??-1)>=0)item.slideElapsed=(item.slideElapsed??0)+dt;
     else if(item.z>=-motionTuning.rival.slideDistance){item.slideElapsed=0;this.emit('slide',item.lane*2.5,item.z);}
    }
   if(!item.handled&&prev<=.65&&item.z>=-.65){
     const sameLane=item.kind==='wall'?this.x>=item.lane*2.5-1.1&&this.x<=(item.lane+1)*2.5+1.1:Math.abs(this.x-item.lane*2.5)<.85;
     if(item.kind==='coin'||item.kind==='clock'){
      if(sameLane&&this.height<1.4){
       item.handled=true;
        if(item.kind==='coin'){this.coins++;this.reward(10,'coin',item.lane*2.5,item.z);}
       else{
        const added=Math.max(0,Math.min(gameBalance.clockSeconds,gameBalance.maxSessionSeconds-this.timeLimit));
        if(added>0){this.extraTime+=added;this.clocks++;this.lastTimeBonus=added;this.timeBonusFlash=1.5;this.feedback=`+${added} s · TIEMPO EXTRA`;this.feedbackTime=1.5;this.emit('time',item.lane*2.5,item.z);}
       }
      }
    }else{
     item.handled=true;
     const sliding=item.kind==='defender'&&item.tackle==='slide'&&(item.slideElapsed??-1)>=0;
      const clearance=item.kind==='wall'?2.05:item.kind==='barrier'?.95:sliding?motionTuning.rival.slideClearance:motionTuning.rival.standingClearance;
     const cleared=this.height>clearance;
     if(sameLane&&!cleared){
       if(this.invulnerable<=0){this.energy--;this.streak=0;this.invulnerable=2;this.feedback='¡CUIDADO!';this.feedbackTime=1;this.emit('hit');if(this.energy<=0)this.phase='RESULTS';}
     }else{
      this.dodges++;
       if(sameLane&&cleared&&(item.kind==='defender'||item.kind==='wall')){
        this.sombreros++;this.reward(100,'sombrero');this.feedback='¡SOMBRERITO! +100';
       }else{
        const edge=item.kind==='wall'?Math.min(Math.abs(this.x-(item.lane*2.5-1.1)),Math.abs(this.x-((item.lane+1)*2.5+1.1))):Math.abs(this.x-item.lane*2.5)-.85;
        const close=!sameLane&&edge>=0&&edge<.45;
        this.reward(50,close?'nearMiss':'dodge');if(close)this.nearMisses++;
        this.feedback=close?'¡POR POCO! +50':'¡BUEN REGATE! +50';
       }
      this.feedbackTime=1;
     }
    }
   }
  }
   this.items=this.items.filter(i=>i.z<7&&!((i.kind==='coin'||i.kind==='clock')&&i.handled));
   if(this.time>=this.timeLimit){this.time=this.timeLimit;this.phase='RESULTS';}
 }
 get totalScore(){return Math.floor(this.distance)+this.score;}
  get remaining(){return Math.max(0,Math.ceil(this.timeLimit-this.time));}
}
