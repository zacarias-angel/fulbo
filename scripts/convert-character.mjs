import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const server=await createServer({server:{host:'127.0.0.1',port:5174,strictPort:true}});
await server.listen();
const browser=await chromium.launch({headless:true});
try{
 const extraNames=(await fs.readdir('assets/mixamo')).filter(name=>/^(run|jump|dodgeLeft|dodgeRight|stumble)\.fbx$/i.test(name));
 const page=await browser.newPage();page.on('console',msg=>console.log('[browser]',msg.text()));
 await page.route('**/character-conversion',route=>route.fulfill({contentType:'text/html',body:'<html></html>'}));
 await page.goto('http://127.0.0.1:5174/character-conversion');
 const result=await page.evaluate(async(extraNames)=>{
  const T=await import('/node_modules/three/build/three.module.js');
  const {FBXLoader}=await import('/node_modules/three/examples/jsm/loaders/FBXLoader.js');
  const {GLTFExporter}=await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js');
  const manager=new T.LoadingManager();const texturesReady=new Promise(resolve=>{manager.onLoad=resolve;});
  const model=await new FBXLoader(manager).loadAsync('/assets/characters/soccer-spin.fbx');await texturesReady;
  // Preserve the FBX transforms and authored animation. Do not rebuild a pose or synthesize motion.
  model.updateMatrixWorld(true);
  const bones=[];let meshes=0;model.traverse(n=>{if(n.isBone&&!bones.includes(n))bones.push(n);if(n.isMesh)meshes++;});
  // Embedded textures have loaded; wait for image decoding before export.
  const images=[];model.traverse(n=>{if(n.isMesh)for(const m of Array.isArray(n.material)?n.material:[n.material])for(const v of Object.values(m))if(v?.isTexture&&v.image instanceof HTMLImageElement)images.push(v.image.decode().catch(()=>{}));});await Promise.all(images);
  model.traverse(n=>{if(n.isMesh)for(const m of Array.isArray(n.material)?n.material:[n.material])for(const [key,v] of Object.entries(m))if(v?.isTexture&&!v.image){console.warn('Missing FBX texture',n.name,key);m[key]=null;}});
  const report={meshes,bones:bones.map(b=>b.name),sourceClips:model.animations.map(a=>({name:a.name,duration:a.duration,tracks:a.tracks.length})),generatedClips:[],importedClips:[],notes:'Soccer Spin is the original FBX clip. No procedural skeletal animations are generated.'};
  model.animations=model.animations.filter(clip=>clip.duration>0&&clip.tracks.length>0);
  if(!model.animations.length)throw new Error('The FBX has no usable original animation');
   model.animations[0].name='Soccer Spin';
   const normalize=name=>name.toLowerCase().replace(/^mixamorig\d*[:_]?/,'').replace(/[^a-z]/g,'');
   const jogging=await new FBXLoader().loadAsync('/Jogging.fbx');
   const joggingClip=jogging.animations.find(clip=>clip.duration>0&&clip.tracks.length>0);
   if(!joggingClip)throw new Error('Jogging.fbx has no usable animation');
   const joggingBones=[];jogging.traverse(node=>{if(node.isBone)joggingBones.push(node);});
   if(joggingBones.length!==bones.length||joggingBones.some((bone,index)=>normalize(bone.name)!==normalize(bones[index].name)))throw new Error('Jogging rig hierarchy does not match Soccer Spin');
   const joggingTracks=joggingClip.tracks.map(track=>{
    const binding=T.PropertyBinding.parseTrackName(track.name);
    const sourceBone=T.PropertyBinding.findNode(jogging,binding.nodeName);
    const target=bones[joggingBones.indexOf(sourceBone)];
    if(!target)throw new Error('Jogging bone not found: '+binding.nodeName);
    // Bind once to the matching animated node, not every FBX helper sharing its name.
    const copy=track.clone();copy.name=target.uuid+'.'+binding.propertyName;return copy;
   });
   model.animations.push(new T.AnimationClip('Jogging',joggingClip.duration,joggingTracks));
   report.importedClips.push({file:'Jogging.fbx',name:'Jogging',duration:joggingClip.duration,tracks:joggingTracks.length});
  for(const filename of extraNames){
   const source=await new FBXLoader().loadAsync('/assets/mixamo/'+encodeURIComponent(filename));
   const incoming=source.animations.find(a=>a.duration>0);if(!incoming)throw new Error('No animation in '+filename);
   const tracks=[];
   for(const track of incoming.tracks){
    const binding=T.PropertyBinding.parseTrackName(track.name);if(binding.propertyName!=='quaternion')continue;
     const bone=bones.find(b=>normalize(b.name)===normalize(binding.nodeName));
     if(bone){const copy=track.clone();copy.name=bone.uuid+'.quaternion';tracks.push(copy);}
   }
   if(!tracks.length)throw new Error('No compatible bones in '+filename);
   const name=filename.replace(/\.fbx$/i,'');const canonical=['run','jump','dodgeLeft','dodgeRight','stumble'].find(n=>n.toLowerCase()===name.toLowerCase());
   model.animations=model.animations.filter(a=>a.name!==canonical);model.animations.push(new T.AnimationClip(canonical,incoming.duration,tracks));report.importedClips.push({file:filename,name:canonical,duration:incoming.duration,tracks:tracks.length});report.generatedClips=report.generatedClips.filter(c=>c.name!==canonical);
  }
  const binary=await new GLTFExporter().parseAsync(model,{binary:true,animations:model.animations});
  const bytes=new Uint8Array(binary);let str='';for(let i=0;i<bytes.length;i+=32768)str+=String.fromCharCode(...bytes.subarray(i,i+32768));
  return {base64:btoa(str),report};
 },extraNames);
 await fs.writeFile('client/public/assets/characters/player.glb',Buffer.from(result.base64,'base64'));
 await fs.writeFile('client/public/assets/characters/animation-report.json',JSON.stringify(result.report,null,2));
  const {bones,...summary}=result.report;
  console.log(JSON.stringify({...summary,boneCount:bones.length},null,2));
}finally{await browser.close();await server.close();}
