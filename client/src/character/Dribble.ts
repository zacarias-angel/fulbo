import {Vector3} from 'three';
import type {Simulation} from '../game/simulation';
import {motionTuning,smoothRange} from './motion';

export class Dribble {
 position=new Vector3(.22,motionTuning.ball.radius+.015,-.55);
 target=this.position.clone();controlFoot=new Vector3();transitionOrigin=this.position.clone();
 transitionId=-1;

 reset(x:number){
  this.position.set(x+.22,motionTuning.ball.radius+.015,-.55);
  this.target.copy(this.position);this.transitionOrigin.copy(this.position);this.transitionId=-1;
 }

 update(s:Simulation,dt:number,left:Vector3,right:Vector3){
  if(dt<=0)return;
  if(this.transitionId!==s.laneTransitionId){
   this.transitionId=s.laneTransitionId;this.transitionOrigin.copy(this.position);
  }
  // Softly select the grounded, forward foot rather than attaching the ball to the hip.
  const weight=(foot:Vector3)=>Math.exp(-Math.max(0,foot.y-s.height)*8-Math.max(-.8,Math.min(.8,foot.z))*2);
  const lw=weight(left),rw=weight(right);
  this.controlFoot.copy(right).lerp(left,lw/(lw+rw));
  const localX=Math.max(-.4,Math.min(.4,this.controlFoot.x-s.x));
  this.target.set(s.x+localX, motionTuning.ball.radius+.015,
   Math.max(-.95,Math.min(-.30,this.controlFoot.z-motionTuning.ball.radius-motionTuning.ball.footLead)));

  if(s.laneChanging){
   const p=s.laneProgress;
   // Prepare at the old foot, draw across during contact, then release in the new lane.
   const travel=smoothRange(p,.17,.78);
   const pathX=this.transitionOrigin.x+(s.laneTransitionTo+localX-this.transitionOrigin.x)*travel;
   const contact=Math.sin(Math.PI*travel)*.55;
   this.target.x=pathX+(this.controlFoot.x-pathX)*contact;
   this.target.z+=.16*Math.sin(Math.PI*p);
  }
  this.target.x=Math.max(s.x-.65,Math.min(s.x+.65,this.target.x));
  this.target.y+=Math.min(.12,s.height*.10);
  const grounded=Math.max(0,1-Math.max(0,this.controlFoot.y-s.height)/.3);
  const response=s.laneChanging?16:8+grounded*6;
  this.position.lerp(this.target,1-Math.exp(-response*dt));
  this.separateFoot(left,s.height,dt);this.separateFoot(right,s.height,dt);
 }

 private separateFoot(foot:Vector3,jumpHeight:number,dt:number){
  if(foot.y-jumpHeight>.35)return;
  const clearance=motionTuning.ball.radius+.035,dy=this.position.y-foot.y;
  if(Math.abs(dy)>=clearance)return;
  const dx=this.position.x-foot.x,dz=this.position.z-foot.z,distance=Math.hypot(dx,dz);
  const required=Math.sqrt(clearance*clearance-dy*dy);
  if(distance>=required)return;
  const correction=Math.min(3.6*dt,required-distance);
  if(distance>.0001){this.position.x+=dx/distance*correction;this.position.z+=dz/distance*correction;}
  else this.position.z-=correction;
 }
}
