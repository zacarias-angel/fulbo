import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

await fs.mkdir('artifacts',{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:5179,strictPort:true}});await server.listen();
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:540,height:960}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 // Expose only the live test session through a browser-side module fixture.
 await page.route('**/client/src/game/simulation.ts*',async route=>{
  const response=await route.fetch(),text=await response.text();
  const body=text.replace(/start\(seed[^\{]*\{/,match=>match+'globalThis.__progressionSession=this;');
  if(body===text)throw new Error('Could not attach browser test fixture');
  await route.fulfill({response,body});
 });
 await page.goto('http://127.0.0.1:5179');
 await page.getByRole('button',{name:'¡A LA CANCHA!'}).waitFor();await page.waitForFunction(()=>!document.querySelector('button.arcade')?.disabled);
 await page.getByRole('button',{name:'¡A LA CANCHA!'}).click();await page.getByRole('button',{name:'¡VAMOS!'}).click();await page.waitForSelector('[data-phase="RUNNING"]');
 await page.evaluate(()=>{
  const s=globalThis.__progressionSession;s.time=25;s.spawnIn=999;s.x=2.5;s.lane=1;s.laneTransitionFrom=2.5;s.laneTransitionTo=2.5;s.laneTransitionElapsed=.72;s.queuedLane=null;
  s.items=[{id:100,kind:'wall',lane:-1,safeLane:1,z:-25,handled:false},{id:101,kind:'clock',lane:1,z:-26,handled:false},{id:102,kind:'barrier',lane:-1,z:-40,handled:false}];
 });
 await page.waitForFunction(()=>document.querySelector('.difficulty-tag')?.textContent.includes('NIVEL 2'));
 assert.equal(await page.locator('.wall-hint').count(),0);
 await page.keyboard.press('Escape');await page.waitForSelector('[data-phase="PAUSED"]');
 assert.match(await page.locator('.difficulty-tag').innerText(),/NIVEL 2/);
 await page.screenshot({path:'artifacts/human-wall-and-clock.png',style:'.modal-overlay{visibility:hidden!important}'});
 await page.getByRole('button',{name:'SEGUIR JUGANDO'}).click();
 await page.waitForFunction(()=>globalThis.__progressionSession.clocks===1);
 await page.keyboard.press('Escape');await page.waitForSelector('[data-phase="PAUSED"]');
 assert.equal(await page.locator('.time-bonus').innerText(),'+5 s');assert.equal(await page.evaluate(()=>globalThis.__progressionSession.timeLimit),95);
 await page.screenshot({path:'artifacts/extra-time-hud.png',style:'.modal-overlay{visibility:hidden!important}'});
 const paused=await page.evaluate(()=>({time:globalThis.__progressionSession.time,bonus:globalThis.__progressionSession.timeBonusFlash}));
 await page.waitForTimeout(200);assert.deepEqual(await page.evaluate(()=>({time:globalThis.__progressionSession.time,bonus:globalThis.__progressionSession.timeBonusFlash})),paused);
 await page.evaluate(()=>{globalThis.__progressionSession.phase='RESULTS';});await page.getByRole('button',{name:'OTRO PARTIDO'}).waitFor();
 assert.match(await page.locator('.session-summary').innerText(),/NIVEL 2 · 1 RELOJ · \+5 s/);await page.screenshot({path:'artifacts/progression-results.png'});
 await page.getByRole('button',{name:'OTRO PARTIDO'}).click();await page.waitForSelector('[data-phase="COUNTDOWN"]');
 assert.deepEqual(await page.evaluate(()=>({clocks:globalThis.__progressionSession.clocks,extra:globalThis.__progressionSession.extraTime,level:globalThis.__progressionSession.difficulty.level})),{clocks:0,extra:0,level:1});
 assert.deepEqual(errors,[]);
 console.log('Progression browser OK: level HUD, two-person wall without overlay, original barrier, clock visual/pickup, +5s deadline/HUD, pause, results and clean restart.');
}finally{await browser.close();await server.close();}
