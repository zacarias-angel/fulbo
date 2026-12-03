import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

await fs.mkdir('artifacts',{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:5180,strictPort:true}});await server.listen();
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:540,height:960}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 await page.route('**/client/src/game/simulation.ts*',async route=>{
  const response=await route.fetch(),text=await response.text(),body=text.replace(/start\(seed[^\{]*\{/,match=>match+'globalThis.__feelSession=this;');
  assert.notEqual(body,text);await route.fulfill({response,body});
 });
 await page.route('**/client/src/world/World.ts*',async route=>{
  const response=await route.fetch(),text=await response.text(),body=text.replace(/this\.root\s*=\s*root;/,match=>match+'globalThis.__feelWorld=this;');
  assert.notEqual(body,text);await route.fulfill({response,body});
 });
 const begin=async()=>{
  await page.getByRole('button',{name:'¡A LA CANCHA!'}).waitFor();await page.waitForFunction(()=>!document.querySelector('button.arcade')?.disabled);
  await page.getByRole('button',{name:'¡A LA CANCHA!'}).click();await page.getByRole('button',{name:'¡VAMOS!'}).click();await page.waitForSelector('[data-phase="RUNNING"]');
 };
 await page.goto('http://127.0.0.1:5180');await begin();
 await page.waitForFunction(()=>globalThis.__feelSession.items.some(item=>['wall','barrier','defender'].includes(item.kind)));
 const opening=await page.evaluate(()=>{const s=globalThis.__feelSession;const item=s.items.find(item=>['wall','barrier','defender'].includes(item.kind));return {arrival:item.arrivalAt,z:item.z,initialSpeed:s.config.initialSpeed,maxSpeed:s.config.maxSpeed};});
 assert.ok(opening.arrival<3.1&&opening.z>-65);assert.equal(opening.initialSpeed,26.4);assert.equal(opening.maxSpeed,40);
 assert.equal(await page.locator('.wall-hint').count(),0);
 await page.getByRole('button',{name:'Silenciar sonido'}).click();assert.equal(await page.getByRole('button',{name:'Activar sonido'}).getAttribute('aria-pressed'),'false');
 assert.equal(await page.evaluate(()=>globalThis.__feelWorld.audio.enabled),false);
 await page.getByRole('button',{name:'Activar sonido'}).click();await page.waitForFunction(()=>globalThis.__feelWorld.audio.context?.state==='running');
 await page.keyboard.press('Space');await page.waitForFunction(()=>globalThis.__feelSession.jumpId===1);
 await page.evaluate(()=>{
  const s=globalThis.__feelSession;s.spawnIn=999;s.jumpTime=-1;s.height=0;s.x=2.5;s.lane=1;s.laneTransitionElapsed=.72;s.laneTransitionFrom=s.laneTransitionTo=2.5;
  s.energy=3;s.invulnerable=0;s.streak=0;s.bestStreak=0;globalThis.__feelWorld.effects.reset();
  s.items=[{id:400,kind:'wall',lane:-1,z:-24,handled:false},...[2,4,6].map((z,index)=>({id:401+index,kind:'coin',lane:1,z:-z,handled:false}))];
 });
 await page.waitForFunction(()=>globalThis.__feelSession.streak>=3);await page.keyboard.press('Escape');await page.waitForSelector('[data-phase="PAUSED"]');
 assert.match(await page.locator('.streak-badge').innerText(),/RACHA/);
 const feel=await page.evaluate(()=>{
  const world=globalThis.__feelWorld;
  return {stripes:world.mowing.count,pitchLines:world.pitchLines.count,speedOpacity:world.effects.speedMaterial.opacity,popups:world.effects.floats.filter(item=>item.life>0).length,audioCue:world.audio.lastCue.has('coin'),voices:world.audio.voices.size};
 });
 assert.equal(feel.stripes,14);assert.equal(feel.pitchLines,7);assert.ok(feel.speedOpacity>0&&feel.popups>0&&feel.audioCue);assert.equal(feel.voices,0);
 await page.screenshot({path:'artifacts/game-feel.png',style:'.modal-overlay{visibility:hidden!important}'});
 await page.getByRole('button',{name:'SEGUIR JUGANDO'}).click();
 await page.evaluate(()=>{const s=globalThis.__feelSession;s.items=[{id:500,kind:'barrier',lane:1,z:-.7,handled:false}];});
 await page.waitForFunction(()=>globalThis.__feelSession.energy===2);await page.keyboard.press('Escape');await page.waitForSelector('[data-phase="PAUSED"]');
 assert.equal(await page.evaluate(()=>globalThis.__feelSession.streak),0);assert.ok(await page.evaluate(()=>globalThis.__feelSession.bestStreak>=3));
 assert.equal(await page.evaluate(()=>globalThis.__feelWorld.audio.lastCue.has('hit')),true);
 await page.screenshot({path:'artifacts/game-feel-impact.png',style:'.modal-overlay{visibility:hidden!important}'});
 await page.emulateMedia({reducedMotion:'reduce'});await page.reload();await begin();
 await page.evaluate(()=>{const s=globalThis.__feelSession;s.spawnIn=999;s.items=[];s.emit('hit');});
 await page.waitForFunction(()=>globalThis.__feelWorld.effects.shake>0);
 const reduced=await page.evaluate(()=>({reduced:globalThis.__feelWorld.effects.reducedMotion,fov:globalThis.__feelWorld.camera.fov,roll:globalThis.__feelWorld.camera.rotation.z,lines:globalThis.__feelWorld.effects.speedMaterial.opacity,animation:getComputedStyle(document.querySelector('.score-value')).animationName}));
 assert.deepEqual(reduced,{reduced:true,fov:53,roll:0,lines:0,animation:'none'});
 assert.deepEqual(errors,[]);await fs.writeFile('artifacts/game-feel-verification.json',JSON.stringify({opening,feel,reduced},null,2));
 console.log('Game feel OK: close opening encounter, faster pace, no wall overlay, audio unlock/mute, keyboard after audio click, floating rewards, streak/reset, field flow, impact and reduced-motion mode.');
}finally{await browser.close();await server.close();}
