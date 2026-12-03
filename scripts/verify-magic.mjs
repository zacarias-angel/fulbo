import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import sharp from 'sharp';

const server=await createServer({server:{host:'127.0.0.1',port:5178,strictPort:true}});await server.listen();
const browser=await chromium.launch();await fs.mkdir('artifacts',{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:540,height:960}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/magic-inspection',r=>r.fulfill({contentType:'text/html',body:'<html><body style="margin:0"><div id="world" style="width:540px;height:960px"></div></body></html>'}));
 await page.goto('http://127.0.0.1:5178/magic-inspection');
 await page.evaluate(async()=>{
  const {World}=await import('/client/src/world/World.ts'),{Simulation}=await import('/client/src/game/simulation.ts');
  let ready;const loaded=new Promise(resolve=>{ready=resolve;});const world=new World(document.getElementById('world'),ready);await loaded;
  if(!world.loaded)throw new Error('Character failed to load');
  const s=new Simulation();s.start(42);world.update(s,0);s.step(3);s.spawnIn=999;
  const check=(value,message)=>{if(!value)throw new Error(message);};
  const advance=seconds=>{for(let i=0;i<Math.round(seconds*60);i++){s.step(1/60);world.update(s,1/60);}};
  const startZ=-(s.config.initialSpeed+4)*.86;
  s.items=[{id:90,kind:'defender',lane:1,z:startZ,handled:false,tackle:'run',approachSpeed:4,slideElapsed:-1},{id:91,kind:'defender',lane:0,z:startZ,handled:false,tackle:'slide',approachSpeed:4,slideElapsed:-1}];advance(1/60);
  const runner=world.objects.get(90).userData.actor,slider=world.objects.get(91).userData.actor;
  const angle=runner.legs[0].hip.rotation.x;advance(.25);check(runner.legs[0].hip.rotation.x!==angle,'Runner legs did not animate');check(slider.warning.visible,'No slide warning');
  advance(.15);
  window.magic={world,s,advance,check,runner,slider};
 });
 await page.screenshot({path:'artifacts/rivals-running.png'});
 await page.evaluate(()=>{const {s}=window.magic;s.action('JUMP');});
 const frames=[],samples=[];
 for(const time of [0,.15,.30,.50,.75,1.15]){
  const delta=time-(samples.at(-1)?.time??0);
  samples.push(await page.evaluate(({time,delta})=>{
   const {world,s,advance,check,slider}=window.magic;advance(delta);
   if(time===.30){
    s.pause();const ball=world.ball.position.clone(),life=Array.from(world.effects.life),angle=slider.legs[0].hip.rotation.x;
    world.update(s,.5);check(ball.distanceTo(world.ball.position)<1e-6&&JSON.stringify(life)===JSON.stringify(Array.from(world.effects.life))&&angle===slider.legs[0].hip.rotation.x,'Pause advanced tricks/effects/rivals');s.action('PAUSE');
   }
   return {time,ball:world.ball.position.toArray(),playerHeight:s.height,slide:slider.slideProgress,sombreros:s.sombreros,energy:s.energy,trail:world.effects.trailCount,particles:Array.from(world.effects.life).filter(x=>x>0).length};
  },{time,delta}));
  const image=await page.screenshot(),index=samples.length-1;
  const crop=await sharp(image).extract({left:0,top:330,width:540,height:540}).resize(360,360).toBuffer();
  const label=Buffer.from(`<svg width="360" height="28"><rect width="360" height="28" fill="#102237"/><text x="12" y="20" font-family="Arial" font-size="16" fill="white">SOMBRERITO · ${time.toFixed(2)} s</text></svg>`);
  frames.push({input:crop,left:(index%3)*360,top:Math.floor(index/3)*388+28},{input:label,left:(index%3)*360,top:Math.floor(index/3)*388});
  if(time===.5)await page.screenshot({path:'artifacts/sombrerito-apex.png'});
 }
 await sharp({create:{width:1080,height:776,channels:4,background:'#102237'}}).composite(frames).png().toFile('artifacts/sombrerito-sequence.png');
 const result=await page.evaluate(()=>{
  const {world,s,advance,check}=window.magic;check(s.sombreros===1&&s.energy===3,'Jump did not beat the slide');check(world.ball.position.y<.45,'Ball did not return to foot control');
  check(s.events.filter(e=>e.type==='sombrero').length===1,'Trick was rewarded twice');
  s.start(43);world.update(s,0);s.step(3);s.spawnIn=999;s.action('RIGHT');s.action('JUMP');
  for(let i=0;i<60;i++){advance(1/60);check(Math.abs(world.ball.position.x-s.x)<.65,'Airborne ball did not accompany the lane change');}
  advance(.2);check(world.ball.position.y<.4,'Combined jump/dodge did not recover control');
  const materials=world.opponents.materials.size;
  for(let i=0;i<12;i++){
   s.start(i);world.update(s,0);check(world.effects.life.every(life=>life===0)&&world.effects.trailCount===0,'Effects survived reset');s.step(3);s.spawnIn=999;
   s.items=[{id:100,kind:'defender',lane:0,z:-12,handled:false,tackle:'slide',approachSpeed:4,slideElapsed:-1}];advance(.1);
  }
  check(world.opponents.materials.size===materials,'Rival pooling leaked materials');
  return {sombreroReward:100,pooledMaterials:world.opponents.materials.size,particleCapacity:world.effects.life.length,resets:12};
 });
 if(!samples.some(frame=>frame.ball[1]>4.8&&frame.ball[1]>frame.playerHeight+2.2))throw new Error('Ball did not clear the player head');
 if(!samples.some(frame=>frame.trail>2&&frame.particles>0))throw new Error('No trick effects were visible');
 if(!samples.some(frame=>frame.slide>.8))throw new Error('Rival did not complete its slide');
 if(errors.length)throw new Error(errors.join('\n'));
 await fs.writeFile('artifacts/magic-verification.json',JSON.stringify({result,samples},null,2));
 await page.evaluate(()=>window.magic.world.dispose());
 console.log('Magic OK: articulated runners, warned slides, jump clearance/reward, sombrero arc/catch, effects, pause, 12 resets and rival pooling.');
 console.log(JSON.stringify(result,null,2));
}finally{await browser.close();await server.close();}
