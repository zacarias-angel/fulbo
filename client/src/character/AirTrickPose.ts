import * as T from 'three';

// World-space aiming respects this FBX's helper nodes and local bone axes.
export class AirTrickPose {
 joints=new Map<string,T.Object3D>();
 start=new T.Vector3();end=new T.Vector3();direction=new T.Vector3();target=new T.Vector3();
 parentRotation=new T.Quaternion();correction=new T.Quaternion();localCorrection=new T.Quaternion();identity=new T.Quaternion();
 constructor(model:T.Object3D,jogging:T.AnimationClip){
  for(const label of ['leftupleg','leftleg','leftfoot','rightupleg','rightleg','rightfoot','leftarm','leftforearm','lefthand','rightarm','rightforearm','righthand']){
   const track=jogging.tracks.find(track=>track.name.toLowerCase().includes(label)&&track.name.endsWith('.quaternion'));
   const node=track?T.PropertyBinding.findNode(model,T.PropertyBinding.parseTrackName(track.name).nodeName):undefined;
   if(node instanceof T.Object3D)this.joints.set(label,node);
  }
 }
 aim(from:string,to:string,x:number,y:number,z:number,weight:number){
  const bone=this.joints.get(from),tip=this.joints.get(to);if(!bone?.parent||!tip||weight<=0)return;
  bone.getWorldPosition(this.start);tip.getWorldPosition(this.end);this.direction.subVectors(this.end,this.start).normalize();
  this.target.set(x,y,z).normalize();this.correction.setFromUnitVectors(this.direction,this.target).slerp(this.identity,1-weight);
  bone.parent.getWorldQuaternion(this.parentRotation);
  this.localCorrection.copy(this.parentRotation).invert().multiply(this.correction).multiply(this.parentRotation);
  bone.quaternion.premultiply(this.localCorrection);bone.updateWorldMatrix(false,true);
 }
 apply(progress:number){
  const air=Math.sin(Math.PI*progress),flick=Math.sin(Math.PI*Math.min(1,progress/.28));
  this.aim('rightupleg','rightleg',.10,-.40,-1,.48*air+.30*flick);
  this.aim('rightleg','rightfoot',0,-.7,-.25,.48*flick);
  this.aim('leftupleg','leftleg',-.12,-.75,-.40,.42*air);
  this.aim('leftleg','leftfoot',0,-.45,.85,.52*air);
  this.aim('leftarm','leftforearm',-.85,-.35,-.10,.40*air);
  this.aim('rightarm','rightforearm',.85,-.35,-.10,.40*air);
 }
}
