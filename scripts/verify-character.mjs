import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

await fs.mkdir('artifacts',{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:5176,strictPort:true}});
await server.listen();
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1000,height:600}});
 await page.route('**/character-inspection',route=>route.fulfill({contentType:'text/html',body:'<html><body style="margin:0;background:#172638"></body></html>'}));
 await page.goto('http://127.0.0.1:5176/character-inspection');
 const report=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js');
  const {FBXLoader}=await import('/node_modules/three/examples/jsm/loaders/FBXLoader.js');
  const {GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
  const source=await new FBXLoader().loadAsync('/assets/characters/soccer-spin.fbx');
  const gltf=await new GLTFLoader().loadAsync('/assets/characters/player.glb');
  const original=source.animations.find(clip=>clip.duration>0&&clip.tracks.length>0);
  const exported=gltf.animations.find(clip=>clip.name==='Soccer Spin');
  if(!original||!exported)throw new Error('Missing original Soccer Spin');
  const sourceMixer=new T.AnimationMixer(source),exportMixer=new T.AnimationMixer(gltf.scene);
  sourceMixer.clipAction(original).play();exportMixer.clipAction(exported).play();
  const sourceMeshes=[],exportMeshes=[];
  source.traverse(n=>{if(n.isSkinnedMesh)sourceMeshes.push(n);});gltf.scene.traverse(n=>{if(n.isSkinnedMesh)exportMeshes.push(n);});
  if(sourceMeshes.length!==exportMeshes.length)throw new Error('Changed mesh count');
  let maxError=0,samples=0;
  for(const time of [0,.15,.35,.6,.9,1.2]){
   sourceMixer.setTime(time);exportMixer.setTime(time);source.updateMatrixWorld(true);gltf.scene.updateMatrixWorld(true);
   for(let i=0;i<sourceMeshes.length;i++){
    const a=sourceMeshes[i],b=exportMeshes[i];a.skeleton.update();b.skeleton.update();
    const count=a.geometry.attributes.position.count;if(count!==b.geometry.attributes.position.count)throw new Error('Changed geometry');
    for(let v=0;v<count;v+=Math.max(1,Math.floor(count/64))){
     const pa=a.getVertexPosition(v,new T.Vector3()).applyMatrix4(a.matrixWorld),pb=b.getVertexPosition(v,new T.Vector3()).applyMatrix4(b.matrixWorld);
     maxError=Math.max(maxError,pa.distanceTo(pb));samples++;
    }
   }
  }
   const joggingSource=await new FBXLoader().loadAsync('/Jogging.fbx');
   const joggingOriginal=joggingSource.animations.find(clip=>clip.duration>0&&clip.tracks.length>0);
   const joggingExport=gltf.animations.find(clip=>clip.name==='Jogging');
   if(!joggingOriginal||!joggingExport)throw new Error('Missing Jogging animation');
   exportMixer.stopAllAction();exportMixer.clipAction(joggingExport).play();
   const joggingMixer=new T.AnimationMixer(joggingSource);joggingMixer.clipAction(joggingOriginal).play();
   const joggingMeshes=[];joggingSource.traverse(n=>{if(n.isSkinnedMesh)joggingMeshes.push(n);});
   let joggingError=0,joggingSamples=0;
   for(const time of [0,.3,.7,1.2,1.8,2.4]){
    joggingMixer.setTime(time);exportMixer.setTime(time);joggingSource.updateMatrixWorld(true);gltf.scene.updateMatrixWorld(true);
    for(let i=0;i<joggingMeshes.length;i++){
     const a=joggingMeshes[i],b=exportMeshes[i];a.skeleton.update();b.skeleton.update();
     const count=a.geometry.attributes.position.count;
     if(count!==b.geometry.attributes.position.count)throw new Error('Jogging geometry differs');
     for(let v=0;v<count;v+=Math.max(1,Math.floor(count/64))){const pa=a.getVertexPosition(v,new T.Vector3()).applyMatrix4(a.matrixWorld),pb=b.getVertexPosition(v,new T.Vector3()).applyMatrix4(b.matrixWorld);joggingError=Math.max(joggingError,pa.distanceTo(pb));joggingSamples++;}
    }
   }
   exportMixer.stopAllAction();exportMixer.clipAction(exported).play();
   // Contact sheet of the exported original clip, including the arms throughout the turn.
  const renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(1000,600);renderer.setPixelRatio(1);document.body.appendChild(renderer.domElement);
  const scene=new T.Scene();scene.background=new T.Color('#172638');scene.add(new T.HemisphereLight(0xe2f5ff,0x74736b,3));
  const light=new T.DirectionalLight(0xffffff,3);light.position.set(2,5,4);scene.add(light);
  const camera=new T.PerspectiveCamera(38,1,.1,100);camera.position.set(3,2.5,5);camera.lookAt(0,1,0);
  const box=new T.Box3().setFromObject(gltf.scene);const scale=2.1/box.getSize(new T.Vector3()).y;gltf.scene.scale.multiplyScalar(scale);box.setFromObject(gltf.scene);gltf.scene.position.y-=box.min.y;scene.add(gltf.scene);
  renderer.setScissorTest(true);
  for(let i=0;i<6;i++){
   const time=[0,.15,.35,.6,.9,1.2][i];exportMixer.setTime(time);gltf.scene.updateMatrixWorld(true);
   const hip=gltf.scene.getObjectByName('mixamorig1Hips');const center=hip?hip.getWorldPosition(new T.Vector3()):new T.Vector3();
   camera.position.set(center.x+3,2.5,center.z+5);camera.lookAt(center.x,1.1,center.z);
   renderer.setViewport((i%3)*333,i<3?300:0,333,300);renderer.setScissor((i%3)*333,i<3?300:0,333,300);renderer.render(scene,camera);
  }
   return {originalDuration:original.duration,exportedDuration:exported.duration,originalTracks:original.tracks.length,exportedTracks:exported.tracks.length,clips:gltf.animations.map(c=>c.name),samples,maxVertexError:maxError,jogging:{originalDuration:joggingOriginal.duration,exportedDuration:joggingExport.duration,originalTracks:joggingOriginal.tracks.length,exportedTracks:joggingExport.tracks.length,samples:joggingSamples,maxVertexError:joggingError}};
 });
 assert.equal(report.originalDuration,report.exportedDuration);assert.equal(report.originalTracks,report.exportedTracks);
  assert.ok(report.maxVertexError<.001,`FBX and GLB poses differ: ${report.maxVertexError}`);
  assert.equal(report.jogging.originalDuration,report.jogging.exportedDuration);assert.equal(report.jogging.originalTracks,report.jogging.exportedTracks);
  assert.ok(report.jogging.maxVertexError<.001,`Jogging poses differ: ${report.jogging.maxVertexError}`);
 await page.screenshot({path:'artifacts/original-animation.png'});
 await fs.writeFile('artifacts/character-verification.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
}finally{await browser.close();await server.close();}
