import * as T from 'three';
import type {GameEvent} from '../game/simulation';

const CAPACITY=384,TRAIL=30;
export class ArcadeEffects {
 root=new T.Group();positions=new Float32Array(CAPACITY*3);colors=new Float32Array(CAPACITY*3);
 velocity=new Float32Array(CAPACITY*3);life=new Float32Array(CAPACITY);ttl=new Float32Array(CAPACITY);baseColors=new Float32Array(CAPACITY*3);
 cursor=0;seed=731;shake=0;
 rewardPulse=0;landPulse=0;nearPulse=0;
 reducedMotion=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 floatCursor=0;floatTextures=new Map<string,T.CanvasTexture>();floats:{sprite:T.Sprite;life:number}[]=[];
 speedDistance=0;speedPositions=new Float32Array(24*6);speedGeometry=new T.BufferGeometry();
 speedMaterial=new T.LineBasicMaterial({color:'#c6f8eb',transparent:true,opacity:0,depthWrite:false});
 geometry=new T.BufferGeometry();material:T.PointsMaterial;texture:T.CanvasTexture;
 trailGeometry=new T.BufferGeometry();trailMaterial=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending});
 trailPositions=new Float32Array(TRAIL*3);trailColors=new Float32Array(TRAIL*3);trailAge=new Float32Array(TRAIL);trailCount=0;
 ringGeometry=new T.RingGeometry(.55,.61,48);rings:{mesh:T.Mesh;life:number;ttl:number}[]=[];ringCursor=0;
 constructor(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=32;const ctx=canvas.getContext('2d')!;
  const gradient=ctx.createRadialGradient(16,16,1,16,16,15);gradient.addColorStop(0,'white');gradient.addColorStop(.35,'#ffffffe0');gradient.addColorStop(1,'#ffffff00');ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32);this.texture=new T.CanvasTexture(canvas);
  this.positions.fill(-999);this.geometry.setAttribute('position',new T.BufferAttribute(this.positions,3));this.geometry.setAttribute('color',new T.BufferAttribute(this.colors,3));
  this.material=new T.PointsMaterial({map:this.texture,vertexColors:true,size:.15,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending});
  const points=new T.Points(this.geometry,this.material);points.frustumCulled=false;this.root.add(points);
  this.trailGeometry.setAttribute('position',new T.BufferAttribute(this.trailPositions,3));this.trailGeometry.setAttribute('color',new T.BufferAttribute(this.trailColors,3));this.trailGeometry.setDrawRange(0,0);
  const trail=new T.Line(this.trailGeometry,this.trailMaterial);trail.frustumCulled=false;this.root.add(trail);
  this.speedGeometry.setAttribute('position',new T.BufferAttribute(this.speedPositions,3));const speedLines=new T.LineSegments(this.speedGeometry,this.speedMaterial);speedLines.frustumCulled=false;this.root.add(speedLines);
  for(const [key,text,color] of [['coin','+10','#ffe75f'],['dodge','+50','#b8ff73'],['sombrero','+100','#ffe75f'],['time','TIEMPO +','#8dffc4'],['nearMiss','¡POR POCO!','#b6f7ff'],['streak','¡RACHA!','#edc4ff'],['hit','−1','#ff947b']]){
   const canvas=document.createElement('canvas');canvas.width=320;canvas.height=80;const ctx=canvas.getContext('2d')!;ctx.font='900 46px Arial';ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=9;ctx.strokeStyle='#08243b';ctx.strokeText(text,160,58);ctx.fillStyle=color;ctx.fillText(text,160,58);
   const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;this.floatTextures.set(key,texture);
  }
  for(let i=0;i<12;i++){const sprite=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,depthTest:false}));sprite.visible=false;sprite.scale.set(1.55,.39,1);this.floats.push({sprite,life:0});this.root.add(sprite);}
  for(let i=0;i<8;i++){
   const material=new T.MeshBasicMaterial({color:'#75eeff',transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
   const mesh=new T.Mesh(this.ringGeometry,material);mesh.rotation.x=-Math.PI/2;mesh.visible=false;this.rings.push({mesh,life:0,ttl:1});this.root.add(mesh);
  }
 }
 float(type:string,x:number,z:number){
  const map=this.floatTextures.get(type);if(!map)return;
  const item=this.floats[this.floatCursor++%this.floats.length];item.life=.65;item.sprite.visible=true;item.sprite.position.set(x,1.25,z);
  (item.sprite.material as T.SpriteMaterial).map=map;(item.sprite.material as T.SpriteMaterial).opacity=1;item.sprite.material.needsUpdate=true;
 }
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 burst(x:number,y:number,z:number,count:number,color:number[],power=1){
  for(let i=0;i<count;i++){
   const n=this.cursor++%CAPACITY,p=n*3,angle=this.random()*Math.PI*2,speed=(.3+this.random()*1.5)*power;
   this.positions[p]=x;this.positions[p+1]=y;this.positions[p+2]=z;
   this.velocity[p]=Math.cos(angle)*speed;this.velocity[p+1]=(.7+this.random()*2)*power;this.velocity[p+2]=Math.sin(angle)*speed;
   this.life[n]=this.ttl[n]=.22+this.random()*.40;
   for(let c=0;c<3;c++)this.colors[p+c]=this.baseColors[p+c]=color[c];
  }
 }
 ring(x:number,z:number,color:number){
  const ring=this.rings[this.ringCursor++%this.rings.length];ring.life=ring.ttl=.42;ring.mesh.visible=true;ring.mesh.position.set(x,.035,z);ring.mesh.scale.setScalar(.4);
  (ring.mesh.material as T.MeshBasicMaterial).color.setHex(color);
 }
 handle(event:GameEvent){
  const {x,z,type}=event;
  this.float(type,x,z);
  if(type==='coin')this.rewardPulse=Math.min(1,this.rewardPulse+.4);
  if(type==='time'||type==='sombrero'||type==='streak')this.rewardPulse=1;
  if(type==='land')this.landPulse=1;
  if(type==='coin')this.burst(x,.85,z,12,[1,.82,.12],.7);
  else if(type==='time'){this.burst(x,1.0,z,30,[.15,1,.64],1.2);this.ring(x,z,0x67ffad);}
  else if(type==='level'){this.burst(x,.2,z,18,[.8,.65,1],.8);this.ring(x,z,0xc29aff);}
  else if(type==='hit'){this.burst(x,.7,z,34,[1,.24,.08],1.5);this.ring(x,z,0xff6b32);this.shake=.22;}
  else if(type==='slide')this.burst(x,.08,z,30,[.55,.78,.28],1.2);
  else if(type==='land'){this.burst(x,.06,z,24,[.55,.83,.25],.9);this.ring(x,z,0x9aff52);}
  else if(type==='jump'){this.burst(x,.10,z,18,[.15,.8,1],.8);this.ring(x,z,0x56ddff);}
  else if(type==='sombrero'){this.burst(x,1.3,z,44,[1,.85,.15],1.5);this.ring(x,z,0xffe550);}
  else if(type==='turn')this.burst(x,.06,z,10,[.35,.85,.65],.6);
  else if(type==='dodge')this.burst(x,.45,z,16,[.4,1,.28],.8);
  else if(type==='nearMiss'){this.nearPulse=1;this.burst(x,.65,z,22,[.3,.86,1],.85);this.ring(x,z,0x71e9ff);}
  else if(type==='streak'){this.burst(x,1,z,30,[.8,.55,1],1.1);this.ring(x,z,0xe5baff);}
 }
 update(dt:number,travel:number,ball:T.Vector3,airborne:boolean,speed=0){
  if(dt<=0)return;
  this.shake=Math.max(0,this.shake-dt);
  this.rewardPulse=Math.max(0,this.rewardPulse-dt*4);this.landPulse=Math.max(0,this.landPulse-dt*6);this.nearPulse=Math.max(0,this.nearPulse-dt*5);
  for(const item of this.floats)if(item.life>0){item.life=Math.max(0,item.life-dt);item.sprite.visible=item.life>0;item.sprite.position.y+=dt*(this.reducedMotion?.35:.75);(item.sprite.material as T.SpriteMaterial).opacity=Math.min(1,item.life/.18);}
  this.speedDistance+=travel;const intensity=T.MathUtils.clamp((speed-12)/24,0,1);
  this.speedMaterial.opacity=this.reducedMotion?0:.08+intensity*.18;
  for(let i=0;i<24;i++){
   const p=i*6,side=i%2===0?-1:1,z=4-((i*3.1-this.speedDistance*1.4)%46+46)%46;
   this.speedPositions[p]=this.speedPositions[p+3]=side*(4.65+(i%3)*.25);this.speedPositions[p+1]=this.speedPositions[p+4]=.4+(i%4)*.55;
   this.speedPositions[p+2]=z;this.speedPositions[p+5]=z-1.1-intensity;
  }
  this.speedGeometry.attributes.position.needsUpdate=true;
  for(let i=0;i<CAPACITY;i++){
   if(this.life[i]<=0)continue;this.life[i]-=dt;const p=i*3;
   if(this.life[i]<=0){this.positions[p+1]=-999;continue;}
   this.velocity[p+1]-=5*dt;this.positions[p]+=this.velocity[p]*dt;this.positions[p+1]+=this.velocity[p+1]*dt;this.positions[p+2]+=this.velocity[p+2]*dt+travel;
   const fade=Math.max(0,this.life[i]/this.ttl[i]);for(let c=0;c<3;c++)this.colors[p+c]=this.baseColors[p+c]*fade;
  }
  this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.color.needsUpdate=true;
  for(const ring of this.rings){
   if(ring.life<=0)continue;ring.life=Math.max(0,ring.life-dt);ring.mesh.position.z+=travel;ring.mesh.visible=ring.life>0;
   ring.mesh.scale.setScalar(.4+(1-ring.life/ring.ttl)*2.2);(ring.mesh.material as T.MeshBasicMaterial).opacity=ring.life/ring.ttl*.8;
  }
  for(let i=0;i<this.trailCount;i++){this.trailAge[i]+=dt;this.trailPositions[i*3+2]+=travel;}
  while(this.trailCount>0&&this.trailAge[this.trailCount-1]>.23)this.trailCount--;
  if(airborne){
   this.trailCount=Math.min(TRAIL,this.trailCount+1);
   for(let i=this.trailCount-1;i>0;i--){this.trailAge[i]=this.trailAge[i-1];for(let c=0;c<3;c++)this.trailPositions[i*3+c]=this.trailPositions[(i-1)*3+c];}
   this.trailAge[0]=0;this.trailPositions.set([ball.x,ball.y,ball.z],0);
  }
  for(let i=0;i<this.trailCount;i++){
   const fade=Math.max(0,1-this.trailAge[i]/.23);this.trailColors.set([.24*fade,.85*fade,fade],i*3);
  }
  this.trailGeometry.setDrawRange(0,this.trailCount);this.trailGeometry.attributes.position.needsUpdate=true;this.trailGeometry.attributes.color.needsUpdate=true;
 }
 reset(){
  this.life.fill(0);this.positions.fill(-999);this.geometry.attributes.position.needsUpdate=true;
  this.trailCount=0;this.trailGeometry.setDrawRange(0,0);this.shake=0;for(const ring of this.rings){ring.life=0;ring.mesh.visible=false;}
  this.rewardPulse=this.landPulse=this.nearPulse=0;this.speedDistance=0;this.speedMaterial.opacity=0;
  for(const item of this.floats){item.life=0;item.sprite.visible=false;}
 }
 dispose(){this.geometry.dispose();this.material.dispose();this.texture.dispose();this.trailGeometry.dispose();this.trailMaterial.dispose();this.ringGeometry.dispose();this.speedGeometry.dispose();this.speedMaterial.dispose();for(const texture of this.floatTextures.values())texture.dispose();for(const item of this.floats)item.sprite.material.dispose();for(const ring of this.rings)(ring.mesh.material as T.Material).dispose();this.root.removeFromParent();}
}
