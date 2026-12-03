import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {Simulation} from '../game/simulation';
import {motionTuning} from '../character/motion';
import {Dribble} from '../character/Dribble';
import {AirTrickPose} from '../character/AirTrickPose';
import {OpponentFactory,Opponent} from './Opponent';
import {ArcadeEffects} from './ArcadeEffects';
import {gameBalance} from '../game/balance';
import {GameAudio} from './GameAudio';

export class World {
 renderer:T.WebGLRenderer; scene=new T.Scene();camera=new T.PerspectiveCamera(53,1,.1,150);
 player=new T.Group();avatar=new T.Group();ball:T.Mesh;grass:T.Texture; mixer?:T.AnimationMixer;
 objects=new Map<number,T.Object3D>();pool:Record<string,T.Object3D[]>={coin:[],clock:[],barrier:[],defender:[],wall:[]};
 geometries=new Set<T.BufferGeometry>();materials=new Set<T.Material>();textures=new Set<T.Texture>();
  disposed=false;loaded=false;resize:ResizeObserver;
   status:(s:string)=>void;root:HTMLElement; locomotion='Jogging';
  motionRoot?:T.Object3D;motionOrigin=new T.Vector3();
  clips=new Map<string,T.AnimationAction>();currentAction?:T.AnimationAction;lastLane=0;lastEnergy=3;lastJump=-1;oneShot=0;
  lastDistance=0;lastBallX=.22;lastBallZ=-.55;lastSimTime=0;lastTransitionId=0;
  leftFoot?:T.Object3D;rightFoot?:T.Object3D;leftFootPosition=new T.Vector3();rightFootPosition=new T.Vector3();
   dribble=new Dribble();rollAxis=new T.Vector3();rollRotation=new T.Quaternion();
 opponents=new OpponentFactory();effects:ArcadeEffects;airPose?:AirTrickPose;
 lastEventId=-1;ballShadow:T.Mesh;ballHalo:T.Mesh;
  clockFace:T.Texture;clockLabel:T.CanvasTexture;
 audio=new GameAudio();mowing:T.InstancedMesh;pitchLines:T.InstancedMesh;fieldMatrix=new T.Matrix4();followX=0;stepDust=0;
 constructor(root:HTMLElement,status:(s:string)=>void){
  this.root=root;this.status=status;
  this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFShadowMap;
   root.appendChild(this.renderer.domElement);
   this.effects=new ArcadeEffects();this.scene.add(this.effects.root);
  this.scene.background=new T.Color('#73c8ef');this.scene.fog=new T.Fog('#a9deed',42,120);
  this.camera.position.set(0,7.5,14);this.camera.lookAt(0,1,-15);
  this.scene.add(new T.HemisphereLight(0xd5f2ff,0x527144,2.5));
  const sun=new T.DirectionalLight(0xfff5d7,3);sun.position.set(-8,17,9);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-14;sun.shadow.camera.right=14;sun.shadow.camera.top=20;sun.shadow.camera.bottom=-20;sun.shadow.bias=-.001;this.scene.add(sun);
   const loader=new T.TextureLoader();
   this.clockFace=loader.load('/assets/ui/icon-timer.png');this.clockFace.colorSpace=T.SRGBColorSpace;this.textures.add(this.clockFace);
   const label=document.createElement('canvas');label.width=256;label.height=96;const labelContext=label.getContext('2d')!;
   labelContext.fillStyle='#073b46';labelContext.beginPath();labelContext.roundRect(4,4,248,88,25);labelContext.fill();
   labelContext.strokeStyle='#74ffbc';labelContext.lineWidth=6;labelContext.stroke();labelContext.fillStyle='#d1ffdf';labelContext.font='900 57px Arial';labelContext.textAlign='center';labelContext.fillText(`+${gameBalance.clockSeconds} s`,128,68);
   this.clockLabel=new T.CanvasTexture(label);this.clockLabel.colorSpace=T.SRGBColorSpace;this.textures.add(this.clockLabel);
  this.grass=loader.load('/assets/environment/grass.png');this.grass.wrapS=this.grass.wrapT=T.RepeatWrapping;this.grass.repeat.set(8,45);this.grass.colorSpace=T.SRGBColorSpace;this.grass.anisotropy=4;this.textures.add(this.grass);
   const field=this.mesh(new T.PlaneGeometry(24,180),this.material({map:this.grass,roughness:1}));field.rotation.x=-Math.PI/2;field.position.z=-65;field.receiveShadow=true;this.scene.add(field);
   const stripeGeometry=new T.PlaneGeometry(8.4,6),stripeMaterial=new T.MeshBasicMaterial({color:'#074a27',transparent:true,opacity:.15,depthWrite:false});
   this.geometries.add(stripeGeometry);this.materials.add(stripeMaterial);this.mowing=new T.InstancedMesh(stripeGeometry,stripeMaterial,14);this.mowing.frustumCulled=false;this.scene.add(this.mowing);
   const pitchGeometry=new T.PlaneGeometry(8.4,.055),pitchMaterial=new T.MeshBasicMaterial({color:'#edffe5',transparent:true,opacity:.72,depthWrite:false});
   this.geometries.add(pitchGeometry);this.materials.add(pitchMaterial);this.pitchLines=new T.InstancedMesh(pitchGeometry,pitchMaterial,7);this.pitchLines.frustumCulled=false;this.scene.add(this.pitchLines);
  const white=this.material({color:'#ecffe4',roughness:.8});
  for(const x of [-4.2,-1.25,1.25,4.2]){
   const line=this.mesh(new T.PlaneGeometry(Math.abs(x)>4?.09:.035,180),white);line.rotation.x=-Math.PI/2;line.position.set(x,.012,-65);this.scene.add(line);
  }
  const ad=loader.load('/assets/environment/advertising.png');ad.colorSpace=T.SRGBColorSpace;this.textures.add(ad);
  const adMat=this.material({map:ad,roughness:.7});
  for(const side of [-1,1]){
   for(let i=0;i<10;i++){
    const board=this.mesh(new T.BoxGeometry(.16,1.3,8),adMat);board.position.set(side*6,.65,-i*9);this.scene.add(board);
   }
   const stand=this.mesh(new T.BoxGeometry(12,2.8,120),this.material({color:side===-1?'#0860bb':'#163cad'}));stand.position.set(side*14,1.2,-48);this.scene.add(stand);
   // Low-cost, instanced crowd seating; deterministic colors.
   const crowdGeometry=new T.BoxGeometry(.48,.65,.5);this.geometries.add(crowdGeometry);
   const crowdMaterial=this.material({color:'#ffffff'});const crowd=new T.InstancedMesh(crowdGeometry,crowdMaterial,360);
   const matrix=new T.Matrix4();const colors=['#fcdf24','#ffffff','#28cc6b','#27b3ef','#ff665a'];
   for(let i=0;i<360;i++){const row=Math.floor(i/90);matrix.makeTranslation(side*(8.5+row*1.5),2+row*.8,-(i%90)*1.2);crowd.setMatrixAt(i,matrix);crowd.setColorAt(i,new T.Color(colors[(i*7+row)%5]));}this.scene.add(crowd);
   for(let i=0;i<5;i++){const pole=this.mesh(new T.CylinderGeometry(.1,.15,13,6),white);pole.position.set(side*9,6.5,-i*25);this.scene.add(pole);const lamp=this.mesh(new T.BoxGeometry(2,.65,.45),this.material({color:'#ffffff',emissive:'#f6ffff',emissiveIntensity:.4}));lamp.position.set(side*9,13,-i*25);this.scene.add(lamp);}
  }
  this.player.add(this.avatar);this.scene.add(this.player);this.makeFallback();
  const ballTexture=this.createBallTexture();this.textures.add(ballTexture);
    this.ball=this.mesh(new T.SphereGeometry(motionTuning.ball.radius,24,16),this.material({map:ballTexture,roughness:.6}));this.ball.castShadow=true;this.ball.position.copy(this.dribble.position);this.scene.add(this.ball);
   const shadowMaterial=new T.MeshBasicMaterial({color:'#082b22',transparent:true,opacity:.24,depthWrite:false});this.materials.add(shadowMaterial);
   this.ballShadow=this.mesh(new T.CircleGeometry(.26,24),shadowMaterial);this.ballShadow.rotation.x=-Math.PI/2;this.scene.add(this.ballShadow);
   const haloMaterial=new T.MeshBasicMaterial({color:'#76edff',transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending});this.materials.add(haloMaterial);
   this.ballHalo=this.mesh(new T.TorusGeometry(.32,.012,6,32),haloMaterial);this.ballHalo.visible=false;this.scene.add(this.ballHalo);
  this.loadCharacter();
  this.resize=new ResizeObserver(()=>{const w=root.clientWidth,h=root.clientHeight;this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();});this.resize.observe(root);
 }
 material(p:T.MeshStandardMaterialParameters){const m=new T.MeshStandardMaterial(p);this.materials.add(m);return m;}
 mesh(g:T.BufferGeometry,m:T.Material){this.geometries.add(g);return new T.Mesh(g,m);}
 makeFallback(){
  const blue=this.material({color:'#0959ff'}),skin=this.material({color:'#dba477'}),dark=this.material({color:'#071b38'});
  const torso=this.mesh(new T.CapsuleGeometry(.35,.55,4,8),blue);torso.position.y=1.2;this.avatar.add(torso);
  const head=this.mesh(new T.SphereGeometry(.25,12,8),skin);head.position.y=1.95;this.avatar.add(head);
  for(const side of [-1,1]){const leg=this.mesh(new T.CapsuleGeometry(.12,.6,4,8),dark);leg.position.set(side*.2,.45,0);this.avatar.add(leg);const arm=this.mesh(new T.CapsuleGeometry(.1,.5,4,8),skin);arm.position.set(side*.48,1.2,0);this.avatar.add(arm);}
 }
 async loadCharacter(){
  try{
   const gltf=await new GLTFLoader().loadAsync('/assets/characters/player.glb');
   if(this.disposed){gltf.scene.traverse(n=>{if(n instanceof T.Mesh){n.geometry.dispose();const mats=Array.isArray(n.material)?n.material:[n.material];for(const m of mats)m.dispose();}});return;}
   this.avatar.clear();const model=gltf.scene;const box=new T.Box3().setFromObject(model);const scale=2.1/box.getSize(new T.Vector3()).y;model.scale.multiplyScalar(scale);box.setFromObject(model);model.position.y-=box.min.y;
   model.rotation.y=Math.PI;this.avatar.add(model);
   model.traverse(n=>{if(n instanceof T.Mesh){n.castShadow=true;this.geometries.add(n.geometry);for(const mat of Array.isArray(n.material)?n.material:[n.material]){this.materials.add(mat);for(const v of Object.values(mat))if(v instanceof T.Texture)this.textures.add(v);}}});
    this.mixer=new T.AnimationMixer(model);
    for(const clip of gltf.animations)if(clip.duration>0)this.clips.set(clip.name,this.mixer.clipAction(clip));
    const originalSpin=gltf.animations.find(clip=>clip.name==='Soccer Spin');
    if(originalSpin){
     const dodge=motionTuning.dodge;
     const quickSpin=T.AnimationUtils.subclip(originalSpin,dodge.name,dodge.startFrame,dodge.endFrame,dodge.fps);
     this.clips.set(dodge.name,this.mixer.clipAction(quickSpin));
    }
     if(!this.clips.has('Jogging'))throw new Error('Falta la animación Jogging');
     this.airPose=new AirTrickPose(model,gltf.animations.find(clip=>clip.name==='Jogging')!);
    this.locomotion='Jogging';
    const rootTrack=gltf.animations.find(clip=>clip.name===this.locomotion)?.tracks.find(track=>track.name.toLowerCase().includes('hips')&&track.name.endsWith('.position'));
    const rootNode=rootTrack?T.PropertyBinding.findNode(model,T.PropertyBinding.parseTrackName(rootTrack.name).nodeName):undefined;
     this.motionRoot=rootNode instanceof T.Object3D?rootNode:undefined;
     const footNode=(side:string)=>{
      const track=gltf.animations.find(clip=>clip.name===this.locomotion)?.tracks.find(track=>track.name.toLowerCase().includes(side+'toebase'));
      const node=track?T.PropertyBinding.findNode(model,T.PropertyBinding.parseTrackName(track.name).nodeName):undefined;
      return node instanceof T.Object3D?node:undefined;
     };
     this.leftFoot=footNode('left');this.rightFoot=footNode('right');
    if(this.motionRoot)this.motionOrigin.copy(this.motionRoot.position);
    this.animate(this.locomotion);this.mixer.update(0);
    this.loaded=true;this.status('Modelo listo · Jogging + esquiva Soccer Spin');
  }catch(error){console.error('No se pudo cargar el personaje',error);this.status('Personaje provisional · revisa el modelo');}
 }
 createBallTexture(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#f7faf3';ctx.fillRect(0,0,512,256);
  for(let row=0;row<4;row++)for(let col=0;col<8;col++){const x=col*72+(row%2)*36,y=row*74;ctx.beginPath();for(let k=0;k<5;k++){const a=k*Math.PI*2/5;ctx.lineTo(x+23*Math.cos(a),y+23*Math.sin(a));}ctx.closePath();ctx.fillStyle='#102139';ctx.fill();ctx.strokeStyle='#8b9b9e';ctx.lineWidth=2;ctx.stroke();}
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
 }
 createItem(kind:string){
  const group=new T.Group();
   if(kind==='coin'){const coin=this.mesh(new T.CylinderGeometry(.29,.29,.1,16),this.material({color:'#ffe641',metalness:.55,roughness:.25}));coin.rotation.x=Math.PI/2;group.add(coin);group.position.y=.85;}
   else if(kind==='clock'){
    const faceMaterial=new T.SpriteMaterial({map:this.clockFace,depthWrite:false});this.materials.add(faceMaterial);
    const face=new T.Sprite(faceMaterial);face.scale.set(1.02,1.16,1);group.add(face);
    const labelMaterial=new T.SpriteMaterial({map:this.clockLabel,depthWrite:false});this.materials.add(labelMaterial);
    const caption=new T.Sprite(labelMaterial);caption.position.y=-.76;caption.scale.set(1.1,.41,1);group.add(caption);
    const glowMaterial=new T.MeshBasicMaterial({color:'#75ffbc',transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending});this.materials.add(glowMaterial);
    const glow=this.mesh(new T.TorusGeometry(.66,.025,6,40),glowMaterial);glow.rotation.x=-.25;group.add(glow);group.position.y=1.2;
   }
  else if(kind==='barrier'){
   const bar=this.mesh(new T.BoxGeometry(1.65,.65,.35),this.material({color:'#ffb91f'}));bar.position.y=.7;bar.castShadow=true;group.add(bar);
   for(const x of [-.65,.65]){const foot=this.mesh(new T.BoxGeometry(.12,.9,.6),this.material({color:'#173552'}));foot.position.set(x,.45,0);group.add(foot);}
   for(const x of [-.6,-.2,.2,.6]){const stripe=this.mesh(new T.BoxGeometry(.13,.55,.37),this.material({color:'#132338'}));stripe.position.set(x,.7,0);stripe.rotation.z=-.3;group.add(stripe);}
   }else if(kind==='wall'){
    const actors=[this.opponents.create(),this.opponents.create()];
    actors.forEach((actor,index)=>{actor.root.position.x=index*2.5;group.add(actor.root);});group.userData.wallActors=actors;
    const material=new T.MeshBasicMaterial({color:'#ffce36',transparent:true,opacity:.65,depthWrite:false});this.materials.add(material);
    const line=this.mesh(new T.BoxGeometry(3.7,.018,.10),material);line.position.set(1.25,.025,.35);group.add(line);
   }else{
    const actor=this.opponents.create();group.add(actor.root);group.userData.actor=actor;
  }return group;
 }
 animate(name:string,oneShot=false){
   const action=this.clips.get(name);if(!action||(this.currentAction===action&&!oneShot))return;
   const previous=this.currentAction;
    const rate=name===motionTuning.dodge.name?action.getClip().duration/motionTuning.dodge.duration:1;
    action.reset().setEffectiveTimeScale(rate).setEffectiveWeight(1).setLoop(oneShot?T.LoopOnce:T.LoopRepeat,oneShot?1:Infinity);action.clampWhenFinished=oneShot;action.play();
     if(previous&&previous!==action)action.crossFadeFrom(previous,name===this.locomotion?motionTuning.dodge.fadeOut:motionTuning.dodge.fadeIn,false);
   this.currentAction=action;this.oneShot=oneShot?action.getClip().duration/rate:0;
 }
 update(s:Simulation,dt:number){
   const moving=s.phase==='RUNNING',t=s.distance*.8;
    const simDt=moving?Math.max(0,s.time-this.lastSimTime):0;
   this.audio.setPaused(!moving);
   this.grass.offset.y=-s.distance/4;
   for(let i=0;i<14;i++){this.fieldMatrix.makeRotationX(-Math.PI/2).setPosition(0,.006,-i*12+s.distance%12);this.mowing.setMatrixAt(i,this.fieldMatrix);}
   for(let i=0;i<7;i++){this.fieldMatrix.makeRotationX(-Math.PI/2).setPosition(0,.010,-i*24+s.distance%24);this.pitchLines.setMatrixAt(i,this.fieldMatrix);}
   this.mowing.instanceMatrix.needsUpdate=true;this.pitchLines.instanceMatrix.needsUpdate=true;
   this.player.position.set(s.x,s.height,0);
   const lean=s.laneChanging?-Math.sign(s.laneTransitionTo-s.laneTransitionFrom)*.085*Math.sin(Math.PI*s.laneProgress):0;
   this.player.rotation.z=T.MathUtils.damp(this.player.rotation.z,lean,10,simDt);
   if(s.phase==='COUNTDOWN'||s.phase==='MENU')this.player.rotation.z=0;
  this.player.visible=!(s.invulnerable>0&&Math.floor(s.invulnerable*12)%2===0);
  if(this.mixer){
   if(moving){
     this.oneShot=Math.max(0,this.oneShot-simDt);
     if(s.laneTransitionId!==this.lastTransitionId){
      this.animate(motionTuning.dodge.name,true);
     }else if(s.energy<this.lastEnergy&&this.clips.has('stumble'))this.animate('stumble',true);
    else if(s.jumpTime>=0&&this.lastJump<0&&this.clips.has('jump'))this.animate('jump',true);
      else if(this.oneShot<=motionTuning.dodge.fadeOut)this.animate(this.locomotion);
     if(this.currentAction?.getClip().name===motionTuning.dodge.name){
      // The same simulation progress drives travel and clip pose, even at variable render FPS.
      const action=this.currentAction;
      action.time=Math.max(0,s.laneProgress*action.getClip().duration-simDt*action.getEffectiveTimeScale());
      this.oneShot=(1-s.laneProgress)*motionTuning.dodge.duration;
     }
    }else if(s.phase==='MENU'||s.phase==='COUNTDOWN'){this.animate(this.locomotion);this.currentAction?.reset();this.mixer.update(0);}
  }
     if(this.mixer&&moving){
      if(this.currentAction?.getClip().name===this.locomotion)this.currentAction.setEffectiveTimeScale(T.MathUtils.clamp(s.speed/s.config.initialSpeed,.75,1.32));
      this.mixer.update(simDt);
     }
   // Keep animation bounce/rotation, but let the simulation own lateral/forward travel.
    if(this.motionRoot){this.motionRoot.position.x=this.motionOrigin.x;this.motionRoot.position.z=this.motionOrigin.z;}
    const jumpProgress=s.jumpTime>=0?s.jumpTime/motionTuning.jump.duration:0;
    this.avatar.rotation.x=T.MathUtils.damp(this.avatar.rotation.x,s.jumpTime>=0?-.14*Math.sin(Math.PI*jumpProgress):0,12,simDt);
    if(simDt>0&&s.jumpTime>=0){this.player.updateWorldMatrix(true,true);this.airPose?.apply(jumpProgress);}
   this.lastLane=s.lane;this.lastEnergy=s.energy;this.lastJump=s.jumpTime;this.lastTransitionId=s.laneTransitionId;
  if(!this.loaded&&moving){this.avatar.children.slice(2).forEach((n,i)=>{n.rotation.x=Math.sin(t+(i%2)*Math.PI)*.6;});}
    this.player.updateWorldMatrix(true,true);
    if(this.leftFoot)this.leftFoot.getWorldPosition(this.leftFootPosition);else this.leftFootPosition.set(s.x-.18,s.height+.1,0);
    if(this.rightFoot)this.rightFoot.getWorldPosition(this.rightFootPosition);else this.rightFootPosition.set(s.x+.18,s.height+.1,0);
    const reset=s.time<this.lastSimTime||s.phase==='COUNTDOWN'||s.phase==='MENU';
    if(reset){this.dribble.reset(s.x);this.ball.quaternion.identity();this.effects.reset();this.audio.reset();this.lastEventId=-1;this.avatar.rotation.x=0;this.stepDust=0;}
    else if(moving)this.dribble.update(s,simDt,this.leftFootPosition,this.rightFootPosition);
    this.ball.position.copy(this.dribble.position);
    const ballX=this.ball.position.x,ballZ=this.ball.position.z,travel=Math.max(0,s.distance-this.lastDistance);
    if(!reset&&moving&&simDt>0){
     const tuning=motionTuning.ball;
     const forwardAngle=T.MathUtils.clamp((travel+this.lastBallZ-ballZ)*tuning.forwardRoll/tuning.radius,-tuning.maxForwardRadiansPerSecond*simDt,tuning.maxForwardRadiansPerSecond*simDt);
    const lateralAngle=(ballX-this.lastBallX)*tuning.lateralRoll/tuning.radius;
     this.rollAxis.set(-forwardAngle,0,-lateralAngle);
     if(s.jumpTime>=0)this.rollAxis.set(2.4*simDt,0,-lateralAngle*.3);
     const rollAngle=this.rollAxis.length();if(rollAngle>0)this.ball.quaternion.premultiply(this.rollRotation.setFromAxisAngle(this.rollAxis.multiplyScalar(1/rollAngle),rollAngle));
   }
    this.lastDistance=s.distance;this.lastBallX=ballX;this.lastBallZ=ballZ;this.lastSimTime=s.time;
  const active=new Set(s.items.map(i=>i.id));
  for(const [id,obj] of this.objects)if(!active.has(id)){obj.visible=false;this.pool[obj.userData.kind].push(obj);this.objects.delete(id);}
   for(const item of s.items){
    let obj=this.objects.get(item.id);
    if(!obj){obj=this.pool[item.kind].pop()??this.createItem(item.kind);obj.userData.kind=item.kind;obj.userData.dustTime=0;obj.visible=true;this.objects.set(item.id,obj);if(!obj.parent)this.scene.add(obj);}
    obj.position.x=item.lane*2.5;obj.position.z=item.z;
     if(item.kind==='coin')obj.rotation.y=s.distance*.15;
     if(item.kind==='clock')obj.position.y=1.2+Math.sin(s.time*3+item.id)*.10;
     const wallActors=obj.userData.wallActors as Opponent[]|undefined;
     wallActors?.forEach((actor,index)=>actor.updateWall(s.time,item.id+index));
    const actor=obj.userData.actor as Opponent|undefined;
    if(actor){
     actor.update(item,s.time);
     if(!reset&&simDt>0&&actor.slideProgress>.1&&item.z<3){
      obj.userData.dustTime+=simDt;
      if(obj.userData.dustTime>.065){obj.userData.dustTime=0;this.effects.burst(obj.position.x,.08,item.z-.25,6,[.52,.76,.22],.65);}
     }
    }
   }
   this.ballShadow.position.set(ballX,.018,ballZ);this.ballShadow.scale.setScalar(1+this.ball.position.y*.07);
   (this.ballShadow.material as T.MeshBasicMaterial).opacity=.25/(1+this.ball.position.y*.18);
    this.ballHalo.visible=s.jumpTime>=0||this.effects.rewardPulse>.05;this.ballHalo.position.copy(this.ball.position);this.ballHalo.lookAt(this.camera.position);
    this.ballHalo.scale.setScalar(1+this.effects.rewardPulse*.18);(this.ballHalo.material as T.MeshBasicMaterial).color.setHex(s.jumpTime>=0?0x76edff:0xffe56a);
    if(!reset){
     this.effects.update(simDt,travel,this.ball.position,s.jumpTime>=0,s.speed);
     if(moving&&s.jumpTime<0){this.stepDust+=simDt;if(this.stepDust>.16){this.stepDust=0;const foot=this.leftFootPosition.y<this.rightFootPosition.y?this.leftFootPosition:this.rightFootPosition;if(foot.y<.18)this.effects.burst(foot.x,.035,foot.z,3,[.45,.72,.25],.28);}}
     for(const event of s.events)if(event.id>this.lastEventId){this.effects.handle(event);this.audio.play(event.type);this.lastEventId=event.id;}
    }
    const reduced=this.effects.reducedMotion,intensity=T.MathUtils.clamp((s.speed-s.config.initialSpeed)/Math.max(1,s.config.maxSpeed-s.config.initialSpeed),0,1);
    this.followX=T.MathUtils.damp(this.followX,reduced?0:s.x*.075,9,simDt);
    this.camera.position.x=this.followX+(!reduced&&this.effects.shake>0?Math.sin(s.time*75)*this.effects.shake*.45:0);
    this.camera.position.y=7.5+(reduced?0:Math.sin(s.distance*1.1)*.012-this.effects.landPulse*.06);
    this.camera.rotation.z=reduced?0:T.MathUtils.damp(this.camera.rotation.z,-lean*.10,8,simDt);
    const fov=reduced?53:53+intensity*3+(s.jumpTime>=0?.5:0)+this.effects.nearPulse*.35;
    const nextFov=reset?53:T.MathUtils.damp(this.camera.fov,fov,7,simDt);
    if(Math.abs(this.camera.fov-nextFov)>.001){this.camera.fov=nextFov;this.camera.updateProjectionMatrix();}
    if(reset){this.followX=0;this.camera.position.set(0,7.5,14);this.camera.rotation.z=0;}
  this.renderer.render(this.scene,this.camera);
 }
   dispose(){this.disposed=true;this.resize.disconnect();this.mixer?.stopAllAction();this.effects.dispose();this.audio.dispose();this.opponents.dispose();for(const g of this.geometries)g.dispose();for(const m of this.materials)m.dispose();for(const t of this.textures)t.dispose();this.renderer.dispose();this.renderer.domElement.remove();}
}
