import {laneTravel,motionTuning} from '../character/motion.ts';

export type Action = 'LEFT' | 'RIGHT' | 'JUMP' | 'PAUSE';
export type Phase = 'MENU' | 'COUNTDOWN' | 'RUNNING' | 'PAUSED' | 'RESULTS';
export type Config = {duration:number;maxEnergy:number;initialSpeed:number;maxSpeed:number};
export const defaultConfig:Config={duration:90,maxEnergy:3,initialSpeed:12,maxSpeed:23};
export type Item={id:number;kind:'coin'|'barrier'|'defender';lane:number;z:number;handled:boolean};
export class Simulation {
 phase:Phase='MENU'; lane=0; x=0; height=0; jumpTime=-1; time=0; distance=0; score=0; energy=3; speed=12;
 countdown=3; invulnerable=0; items:Item[]=[]; seed=1; nextId=0; spawnIn=1; dodges=0; coins=0; feedback=''; feedbackTime=0;
  config:Config;
 laneTransitionId=0;laneTransitionElapsed:number=motionTuning.dodge.duration;
 laneTransitionFrom=0;laneTransitionTo=0;queuedLane:number|null=null;
 get laneChanging(){return this.laneTransitionElapsed<motionTuning.dodge.duration;}
 get laneProgress(){return Math.min(1,this.laneTransitionElapsed/motionTuning.dodge.duration);}
 beginLaneChange(lane:number){
  this.lane=lane;this.laneTransitionFrom=this.x;this.laneTransitionTo=lane*2.5;
  this.laneTransitionElapsed=0;this.laneTransitionId++;
 }
 constructor(config:Config=defaultConfig){this.config=config;this.energy=config.maxEnergy;}
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
  start(seed=Date.now()){this.seed=seed>>>0;this.phase='COUNTDOWN';this.lane=0;this.x=0;this.height=0;this.jumpTime=-1;this.time=0;this.distance=0;this.score=0;this.energy=this.config.maxEnergy;this.speed=this.config.initialSpeed;this.countdown=3;this.invulnerable=0;this.items=[];this.nextId=0;this.spawnIn=1;this.dodges=0;this.coins=0;this.feedback='';this.feedbackTime=0;this.laneTransitionId=0;this.laneTransitionElapsed=motionTuning.dodge.duration;this.laneTransitionFrom=0;this.laneTransitionTo=0;this.queuedLane=null;}
 action(action:Action){
  if(action==='PAUSE'){if(this.phase==='RUNNING'||this.phase==='COUNTDOWN'){this.resumePhase=this.phase;this.phase='PAUSED';}else if(this.phase==='PAUSED')this.phase=this.resumePhase;return;}
  if(this.phase!=='RUNNING')return;
   if(action==='LEFT'||action==='RIGHT'){
    const target=Math.max(-1,Math.min(1,this.lane+(action==='LEFT'?-1:1)));
    if(this.laneChanging)this.queuedLane=target===this.lane?null:target;
    else if(target!==this.lane)this.beginLaneChange(target);
   }
  if(action==='JUMP'&&this.jumpTime<0)this.jumpTime=0;
 }
 resumePhase:Phase='RUNNING';
 pause(){if(this.phase==='RUNNING'||this.phase==='COUNTDOWN')this.action('PAUSE');}
 spawn(){
   // Two coordinated 0.72s changes plus reaction margin fit within the 1.8s row gap.
  const blocked=Math.floor(this.random()*3)-1;
  this.items.push({id:this.nextId++,kind:this.random()<.5?'barrier':'defender',lane:blocked,z:-85,handled:false});
  const coinLane=[-1,0,1].filter(l=>l!==blocked)[Math.floor(this.random()*2)];
  for(let i=0;i<4;i++)this.items.push({id:this.nextId++,kind:'coin',lane:coinLane,z:-85-i*2.4,handled:false});
 }
 step(dt:number){
  if(this.phase==='COUNTDOWN'){this.countdown-=dt;if(this.countdown<=0)this.phase='RUNNING';return;}
  if(this.phase!=='RUNNING')return;
  this.time=Math.min(this.config.duration,this.time+dt);
  this.invulnerable=Math.max(0,this.invulnerable-dt);this.feedbackTime=Math.max(0,this.feedbackTime-dt);
  this.speed=Math.min(this.config.maxSpeed,this.config.initialSpeed+this.time*.13)*(this.invulnerable>1?.65:1);
  const travel=this.speed*dt;this.distance+=travel;
   if(this.laneChanging){
    this.laneTransitionElapsed=Math.min(motionTuning.dodge.duration,this.laneTransitionElapsed+dt);
    this.x=this.laneTransitionFrom+(this.laneTransitionTo-this.laneTransitionFrom)*laneTravel(this.laneProgress);
    if(!this.laneChanging){
     this.x=this.laneTransitionTo;
     if(this.queuedLane!==null){const next=this.queuedLane;this.queuedLane=null;this.beginLaneChange(next);}
    }
   }
  if(this.jumpTime>=0){this.jumpTime+=dt;this.height=2.3*Math.sin(Math.PI*Math.min(1,this.jumpTime/.85));if(this.jumpTime>=.85){this.jumpTime=-1;this.height=0;}}
   this.spawnIn-=dt;if(this.spawnIn<=0){this.spawn();this.spawnIn=Math.max(1.8,2.3-this.time*.009);}
  for(const item of this.items){
   const prev=item.z;item.z+=travel;
   if(!item.handled&&prev<=.65&&item.z>=-.65){
    const sameLane=Math.abs(this.x-item.lane*2.5)<.85;
    if(item.kind==='coin'){
     if(sameLane&&this.height<1.4){item.handled=true;this.coins++;this.score+=10;}
    }else{
     item.handled=true;
     if(sameLane&&!(item.kind==='barrier'&&this.height>.95)){
      if(this.invulnerable<=0){this.energy--;this.invulnerable=2;this.feedback='¡CUIDADO!';this.feedbackTime=1;if(this.energy<=0)this.phase='RESULTS';}
     }else{this.dodges++;this.score+=50;this.feedback='¡BUEN REGATE! +50';this.feedbackTime=.8;}
    }
   }
  }
  this.items=this.items.filter(i=>i.z<7&&!(i.kind==='coin'&&i.handled));
  if(this.time>=this.config.duration)this.phase='RESULTS';
 }
 get totalScore(){return Math.floor(this.distance)+this.score;}
 get remaining(){return Math.ceil(this.config.duration-this.time);}
}
