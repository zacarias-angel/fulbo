import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {Simulation} from '../game/simulation';
import {motionTuning} from '../character/motion';
import {Dribble} from '../character/Dribble';

export class World {
 renderer:T.WebGLRenderer; scene=new T.Scene();camera=new T.PerspectiveCamera(53,1,.1,150);
 player=new T.Group();avatar=new T.Group();ball:T.Mesh;grass:T.Texture; mixer?:T.AnimationMixer;
 objects=new Map<number,T.Object3D>();pool:Record<string,T.Object3D[]>={coin:[],barrier:[],defender:[]};
 geometries=new Set<T.BufferGeometry>();materials=new Set<T.Material>();textures=new Set<T.Texture>();
  disposed=false;loaded=false;resize:ResizeObserver;
   status:(s:string)=>void;root:HTMLElement; locomotion='Jogging';
  motionRoot?:T.Object3D;motionOrigin=new T.Vector3();
  clips=new Map<string,T.AnimationAction>();currentAction?:T.AnimationAction;lastLane=0;lastEnergy=3;lastJump=-1;oneShot=0;
  lastDistance=0;lastBallX=.22;lastBallZ=-.55;lastSimTime=0;lastTransitionId=0;
  leftFoot?:T.Object3D;rightFoot?:T.Object3D;leftFootPosition=new T.Vector3();rightFootPosition=new T.Vector3();
  dribble=new Dribble();rollAxis=new T.Vector3();rollRotation=new T.Quaternion();
 constructor(root:HTMLElement,status:(s:string)=>void){
  this.root=root;this.status=status;
  this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFShadowMap;
  root.appendChild(this.renderer.domElement);
  this.scene.background=new T.Color('#73c8ef');this.scene.fog=new T.Fog('#a9deed',42,120);
  this.camera.position.set(0,7.5,14);this.camera.lookAt(0,1,-15);
  this.scene.add(new T.HemisphereLight(0xd5f2ff,0x527144,2.5));
  const sun=new T.DirectionalLight(0xfff5d7,3);sun.position.set(-8,17,9);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-14;sun.shadow.camera.right=14;sun.shadow.camera.top=20;sun.shadow.camera.bottom=-20;sun.shadow.bias=-.001;this.scene.add(sun);
  const loader=new T.TextureLoader();
  this.grass=loader.load('/assets/environment/grass.png');this.grass.wrapS=this.grass.wrapT=T.RepeatWrapping;this.grass.repeat.set(8,45);this.grass.colorSpace=T.SRGBColorSpace;this.grass.anisotropy=4;this.textures.add(this.grass);
  const field=this.mesh(new T.PlaneGeometry(24,180),this.material({map:this.grass,roughness:1}));field.rotation.x=-Math.PI/2;field.position.z=-65;field.receiveShadow=true;this.scene.add(field);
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
  else if(kind==='barrier'){
   const bar=this.mesh(new T.BoxGeometry(1.65,.65,.35),this.material({color:'#ffb91f'}));bar.position.y=.7;bar.castShadow=true;group.add(bar);
   for(const x of [-.65,.65]){const foot=this.mesh(new T.BoxGeometry(.12,.9,.6),this.material({color:'#173552'}));foot.position.set(x,.45,0);group.add(foot);}
   for(const x of [-.6,-.2,.2,.6]){const stripe=this.mesh(new T.BoxGeometry(.13,.55,.37),this.material({color:'#132338'}));stripe.position.set(x,.7,0);stripe.rotation.z=-.3;group.add(stripe);}
  }else{
   const body=this.mesh(new T.CapsuleGeometry(.36,.65,4,8),this.material({color:'#fb4052'}));body.position.y=1.2;body.castShadow=true;group.add(body);
   const head=this.mesh(new T.SphereGeometry(.25,12,8),this.material({color:'#b97e58'}));head.position.y=2;group.add(head);
   for(const side of [-1,1]){const leg=this.mesh(new T.CapsuleGeometry(.13,.65,4,8),this.material({color:'#152442'}));leg.position.set(side*.22,.45,0);group.add(leg);const arm=this.mesh(new T.CapsuleGeometry(.12,.6,4,8),this.material({color:'#b97e58'}));arm.position.set(side*.55,1.15,0);arm.rotation.z=side*.7;group.add(arm);}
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
  this.grass.offset.y=-s.distance/4;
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
    if(this.mixer&&moving)this.mixer.update(simDt);
   // Keep animation bounce/rotation, but let the simulation own lateral/forward travel.
   if(this.motionRoot){this.motionRoot.position.x=this.motionOrigin.x;this.motionRoot.position.z=this.motionOrigin.z;}
   this.lastLane=s.lane;this.lastEnergy=s.energy;this.lastJump=s.jumpTime;this.lastTransitionId=s.laneTransitionId;
  if(!this.loaded&&moving){this.avatar.children.slice(2).forEach((n,i)=>{n.rotation.x=Math.sin(t+(i%2)*Math.PI)*.6;});}
    this.player.updateWorldMatrix(true,true);
    if(this.leftFoot)this.leftFoot.getWorldPosition(this.leftFootPosition);else this.leftFootPosition.set(s.x-.18,s.height+.1,0);
    if(this.rightFoot)this.rightFoot.getWorldPosition(this.rightFootPosition);else this.rightFootPosition.set(s.x+.18,s.height+.1,0);
    const reset=s.time<this.lastSimTime||s.phase==='COUNTDOWN'||s.phase==='MENU';
    if(reset){this.dribble.reset(s.x);this.ball.quaternion.identity();}
    else if(moving)this.dribble.update(s,simDt,this.leftFootPosition,this.rightFootPosition);
    this.ball.position.copy(this.dribble.position);
    const ballX=this.ball.position.x,ballZ=this.ball.position.z,travel=Math.max(0,s.distance-this.lastDistance);
    if(!reset&&moving&&simDt>0){
     const tuning=motionTuning.ball;
     const forwardAngle=T.MathUtils.clamp((travel+this.lastBallZ-ballZ)*tuning.forwardRoll/tuning.radius,-tuning.maxForwardRadiansPerSecond*simDt,tuning.maxForwardRadiansPerSecond*simDt);
    const lateralAngle=(ballX-this.lastBallX)*tuning.lateralRoll/tuning.radius;
    this.rollAxis.set(-forwardAngle,0,-lateralAngle);const angle=this.rollAxis.length();
    if(angle>0)this.ball.quaternion.premultiply(this.rollRotation.setFromAxisAngle(this.rollAxis.multiplyScalar(1/angle),angle));
   }
    this.lastDistance=s.distance;this.lastBallX=ballX;this.lastBallZ=ballZ;this.lastSimTime=s.time;
  const active=new Set(s.items.map(i=>i.id));
  for(const [id,obj] of this.objects)if(!active.has(id)){obj.visible=false;this.pool[obj.userData.kind].push(obj);this.objects.delete(id);}
  for(const item of s.items){let obj=this.objects.get(item.id);if(!obj){obj=this.pool[item.kind].pop()??this.createItem(item.kind);obj.userData.kind=item.kind;obj.visible=true;this.objects.set(item.id,obj);if(!obj.parent)this.scene.add(obj);}obj.position.x=item.lane*2.5;obj.position.z=item.z;if(item.kind==='coin')obj.rotation.y=s.distance*.15;}
  this.renderer.render(this.scene,this.camera);
 }
 dispose(){this.disposed=true;this.resize.disconnect();this.mixer?.stopAllAction();for(const g of this.geometries)g.dispose();for(const m of this.materials)m.dispose();for(const t of this.textures)t.dispose();this.renderer.dispose();this.renderer.domElement.remove();}
}
