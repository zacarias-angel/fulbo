import * as T from 'three';
import type {Item} from '../game/simulation';
import {motionTuning,smoothRange} from '../character/motion';

export class OpponentFactory {
 geometries=new Set<T.BufferGeometry>();materials=new Set<T.Material>();textures=new Set<T.Texture>();
 box=new T.BoxGeometry(1,1,1);sphere=new T.SphereGeometry(1,10,8);
 limb=new T.CapsuleGeometry(1,1,4,8);torso=new T.CapsuleGeometry(.29,.34,4,10);
 ring=new T.RingGeometry(.59,.68,36);marker=new T.ConeGeometry(.16,.29,3);
 skin=this.material('#b77d58');hair=this.material('#182334');white=this.material('#f5f9f0');
 shirt=this.material('#f02f4c');shorts=this.material('#142c54');boots=this.material('#ffdb35');dark=this.material('#101823');
 constructor(){for(const g of [this.box,this.sphere,this.limb,this.torso,this.ring,this.marker])this.geometries.add(g);}
 material(color:string){const m=new T.MeshStandardMaterial({color,roughness:.75});this.materials.add(m);return m;}
 mesh(g:T.BufferGeometry,m:T.Material,parent:T.Object3D,position:number[],scale:number[]=[1,1,1]){
  const mesh=new T.Mesh(g,m);mesh.position.fromArray(position);mesh.scale.fromArray(scale);mesh.castShadow=true;parent.add(mesh);return mesh;
 }
 create(){return new Opponent(this);}
 dispose(){for(const g of this.geometries)g.dispose();for(const m of this.materials)m.dispose();for(const t of this.textures)t.dispose();}
}

export class Opponent {
 root=new T.Group();hips=new T.Group();torso=new T.Group();
 legs:{hip:T.Group;knee:T.Group}[]=[];arms:{shoulder:T.Group;elbow:T.Group}[]=[];
 warning:T.Mesh;marker:T.Mesh;warningMaterial:T.MeshBasicMaterial;slideProgress=0;skids=new T.Group();
 constructor(f:OpponentFactory){
  this.root.add(this.hips);this.hips.add(this.torso);
  f.mesh(f.torso,f.shirt,this.torso,[0,.40,0]);
  f.mesh(f.box,f.white,this.torso,[0,.42,.292],[.085,.53,.025]);
  f.mesh(f.box,f.boots,this.torso,[-.15,.60,.265],[.09,.11,.02]);
  f.mesh(f.box,f.shorts,this.hips,[0,.03,0],[.57,.30,.36]);
  f.mesh(f.sphere,f.skin,this.torso,[0,.98,0],[.22,.25,.21]);
  f.mesh(f.sphere,f.hair,this.torso,[0,1.12,-.025],[.226,.14,.213]);
  for(const side of [-1,1]){
   f.mesh(f.sphere,f.skin,this.torso,[side*.22,.98,0],[.045,.065,.055]);
   f.mesh(f.sphere,f.white,this.torso,[side*.078,1.015,.187],[.047,.038,.022]);
   f.mesh(f.sphere,f.dark,this.torso,[side*.078,1.012,.207],[.02,.025,.01]);
   const hip=new T.Group(),knee=new T.Group();hip.position.x=side*.18;this.hips.add(hip);
   f.mesh(f.limb,f.shorts,hip,[0,-.22,0],[.135,.16,.135]);knee.position.y=-.46;hip.add(knee);
   f.mesh(f.limb,f.skin,knee,[0,-.17,0],[.092,.135,.092]);
   f.mesh(f.box,f.white,knee,[0,-.32,0],[.19,.20,.19]);
   f.mesh(f.box,f.boots,knee,[0,-.43,.095],[.22,.14,.36]);this.legs.push({hip,knee});
   const shoulder=new T.Group(),elbow=new T.Group();shoulder.position.set(side*.35,.64,0);this.torso.add(shoulder);
   f.mesh(f.limb,f.shirt,shoulder,[0,-.14,0],[.105,.115,.105]);elbow.position.y=-.29;shoulder.add(elbow);
   f.mesh(f.limb,f.skin,elbow,[0,-.12,0],[.075,.10,.075]);
   f.mesh(f.sphere,f.skin,elbow,[0,-.28,0],[.08,.09,.075]);this.arms.push({shoulder,elbow});
  }
  this.warningMaterial=new T.MeshBasicMaterial({color:'#ff493b',transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide});f.materials.add(this.warningMaterial);
  this.warning=new T.Mesh(f.ring,this.warningMaterial);this.warning.rotation.x=-Math.PI/2;this.warning.position.y=.025;this.root.add(this.warning);
  this.marker=new T.Mesh(f.marker,f.boots);this.marker.rotation.z=Math.PI;this.root.add(this.marker);
  const skidMaterial=new T.MeshBasicMaterial({color:'#173f27',transparent:true,opacity:.48,depthWrite:false});f.materials.add(skidMaterial);
  for(const side of [-1,1])f.mesh(f.box,skidMaterial,this.skids,[side*.19,.018,-.75],[.10,.012,2.2]);
  this.root.add(this.skids);this.skids.visible=false;
 }
 update(item:Item,time:number){
  const phase=time*10.5+item.id*1.73;
  const slide=(item.slideElapsed??-1)>=0?smoothRange(item.slideElapsed??0,0,.28):0;this.slideProgress=slide;
  this.hips.position.set(0,T.MathUtils.lerp(.94+Math.abs(Math.sin(phase))*.045,.30,slide),0);
  this.torso.rotation.set(T.MathUtils.lerp(.09,-1.05,slide),0,Math.sin(phase)*.035*(1-slide));
  for(let i=0;i<2;i++){
   const wave=Math.sin(phase+i*Math.PI),leg=this.legs[i],arm=this.arms[i];
   leg.hip.rotation.x=T.MathUtils.lerp(wave*.62,i===0?-1.48:-2.1,slide);
   leg.knee.rotation.x=T.MathUtils.lerp(Math.max(0,-wave)*1.05+.12,i===0?.08:2.4,slide);
   leg.hip.rotation.z=T.MathUtils.lerp(0,i===0?-.10:.24,slide);
   arm.shoulder.rotation.x=T.MathUtils.lerp(-wave*.58,i===0?.25:-.35,slide);
   arm.shoulder.rotation.z=T.MathUtils.lerp(i===0?.08:-.08,i===0?.55:-.55,slide);
   arm.elbow.rotation.x=T.MathUtils.lerp(-.85,-.25,slide);
  }
  const warning=item.tackle==='slide'&&item.z>-motionTuning.rival.warningDistance&&item.z<1;
  this.skids.visible=slide>.2;this.skids.scale.z=Math.max(.05,slide);
  this.warning.visible=warning;this.marker.visible=warning&&slide<.8;
  const pulse=1+Math.sin(time*15)*.10;this.warning.scale.setScalar(pulse);
  this.warningMaterial.opacity=.38+.25*(.5+.5*Math.sin(time*15));
  this.marker.position.set(0,2.50-slide*1.1,0);
 }
 updateWall(time:number,id:number){
  this.slideProgress=0;this.hips.position.set(0,.94+Math.sin(time*3+id)*.006,0);this.torso.rotation.set(-.015,0,0);
  for(let i=0;i<2;i++){
   const side=i===0?1:-1;this.legs[i].hip.rotation.set(0,0,side*.025);this.legs[i].knee.rotation.set(.035,0,0);
   this.arms[i].shoulder.rotation.set(-.10,0,side*.35);this.arms[i].elbow.rotation.set(-.75,0,side*.80);
  }
  this.skids.visible=false;this.marker.visible=false;this.warning.visible=true;
  this.warningMaterial.color.setHex(0xffca36);this.warningMaterial.opacity=.36+.09*Math.sin(time*5);
  this.warning.scale.setScalar(1.03);
 }
}
