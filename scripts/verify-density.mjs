import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

await fs.mkdir('artifacts',{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:5181,strictPort:true}});await server.listen();
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:540,height:960}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 await page.route('**/client/src/game/simulation.ts*',async route=>{
  const response=await route.fetch(),text=await response.text(),body=text.replace(/start\(seed[^\{]*\{/,match=>match+'globalThis.__densitySession=this;');
  assert.notEqual(body,text);await route.fulfill({response,body});
 });
 await page.route('**/client/src/world/World.ts*',async route=>{
  const response=await route.fetch(),text=await response.text(),body=text.replace(/this\.root\s*=\s*root;/,match=>match+'globalThis.__densityWorld=this;');
  assert.notEqual(body,text);await route.fulfill({response,body});
 });
 await page.goto('http://127.0.0.1:5181');await page.waitForFunction(()=>!document.querySelector('button.arcade')?.disabled);
 await page.getByRole('button',{name:'¡A LA CANCHA!'}).click();await page.getByRole('button',{name:'¡VAMOS!'}).click();await page.waitForSelector('[data-phase="RUNNING"]');
 const report=await page.evaluate(()=>{
  const s=globalThis.__densitySession;
  const hazard=item=>item.kind==='wall'||item.kind==='defender'||item.kind==='barrier';
  let visible=[];
  for(const seed of [1,7,11,42]){
   s.start(seed);s.step(3);
   for(let tick=0;tick<19.5*60;tick++){
    const next=s.items.filter(item=>hazard(item)&&!item.handled&&item.z<0).sort((a,b)=>a.arrivalAt-b.arrivalAt)[0];
    if(next&&!s.laneChanging&&next.safeLane!==s.lane)s.action(next.safeLane<s.lane?'LEFT':'RIGHT');
    s.step(1/60);
    visible=s.items.filter(item=>hazard(item)&&item.z>-60&&item.z<.3);
    if(s.time>=4&&s.difficulty.level===1&&!s.laneChanging&&visible.reduce((count,item)=>count+(item.kind==='wall'?2:1),0)>=4)break;
   }
   if(!s.laneChanging&&visible.reduce((count,item)=>count+(item.kind==='wall'?2:1),0)>=4)break;
  }
  s.events=[];s.phase='PAUSED';
  const world=globalThis.__densityWorld;world.dribble.reset(s.x);world.lastDistance=s.distance;world.lastSimTime=s.time;world.effects.reset();
  return {time:s.time,level:s.difficulty.level,energy:s.energy,rowGap:s.difficulty.rowGap,doubleChance:s.difficulty.doubleChance,visible:visible.map(item=>({kind:item.kind,lane:item.lane,z:item.z,row:item.rowId})),visibleObstacles:visible.reduce((count,item)=>count+(item.kind==='wall'?2:1),0)};
 });
 await page.waitForSelector('[data-phase="PAUSED"]');assert.equal(report.level,1);assert.equal(report.energy,3);assert.ok(report.visibleObstacles>=4);assert.ok(report.rowGap<=.95);assert.equal(report.doubleChance,.5);
 assert.equal(await page.locator('.wall-hint').count(),0);
 await page.screenshot({path:'artifacts/density-level-1.png',style:'.modal-overlay{visibility:hidden!important}'});
 await page.getByRole('button',{name:'SEGUIR JUGANDO'}).click();
 await page.evaluate(()=>{
  globalThis.__densityBot=setInterval(()=>{
   const s=globalThis.__densitySession;
   const next=s.items.filter(item=>['wall','defender','barrier'].includes(item.kind)&&!item.handled&&item.z<0).sort((a,b)=>a.arrivalAt-b.arrivalAt)[0];
   if(s.phase==='RUNNING'&&next&&!s.laneChanging&&next.safeLane!==s.lane)s.action(next.safeLane<s.lane?'LEFT':'RIGHT');
  },12);
 });
 await page.waitForTimeout(1500);await page.keyboard.press('Escape');await page.waitForSelector('[data-phase="PAUSED"]');
 assert.equal(await page.evaluate(()=>globalThis.__densitySession.energy),3);
 await page.screenshot({path:'artifacts/density-sequence.png',style:'.modal-overlay{visibility:hidden!important}'});
 await page.evaluate(()=>clearInterval(globalThis.__densityBot));assert.deepEqual(errors,[]);
 await fs.writeFile('artifacts/density-verification.json',JSON.stringify(report,null,2));
 console.log('Density browser OK: level one already uses the former level-four profile, with four or more visible obstacles, reachable corridor, no overlay, live playback and pause.');
 console.log(JSON.stringify(report,null,2));
}finally{await browser.close();await server.close();}
