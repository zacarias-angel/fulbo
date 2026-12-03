import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
await fs.mkdir('artifacts',{recursive:true});
const production=process.argv.includes('--production');
let server,processHandle;
if(production){
 processHandle=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:'5175'},stdio:'inherit'});
 let listening=false;for(let i=0;i<60;i++){try{const response=await fetch('http://127.0.0.1:5175/api/config');if(response.ok){const c=await response.json();assert.equal(c.duration,90);listening=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,100));}
 if(!listening){processHandle.kill();throw new Error('Production server did not start');}
}else{server=await createServer({server:{host:'127.0.0.1',port:5175,strictPort:true}});await server.listen();}
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:540,height:960},deviceScaleFactor:1});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://127.0.0.1:5175');await page.getByRole('button',{name:'¡A LA CANCHA!'}).waitFor();await page.waitForFunction(()=>!document.querySelector('button.arcade')?.disabled);
  assert.match(await page.locator('.asset-status').innerText(),/Modelo listo/);
  assert.doesNotMatch(await page.locator('.asset-status').innerText(),/procedural/);
 await page.screenshot({path:'artifacts/menu.png'});
 await page.getByRole('button',{name:'¡A LA CANCHA!'}).click();await page.screenshot({path:'artifacts/instructions.png'});await page.getByRole('button',{name:'¡VAMOS!'}).click();
 await page.waitForSelector('[data-phase="RUNNING"]');await page.waitForTimeout(1200);await page.screenshot({path:'artifacts/running.png'});
 await page.keyboard.press('ArrowRight');await page.keyboard.press('Space');await page.waitForTimeout(220);await page.screenshot({path:'artifacts/game.png'});
 await page.keyboard.press('Escape');assert.equal(await page.locator('main').getAttribute('data-phase'),'PAUSED');await page.screenshot({path:'artifacts/pause.png'});
 await page.getByRole('button',{name:'SEGUIR JUGANDO'}).click();assert.equal(await page.locator('main').getAttribute('data-phase'),'RUNNING');
 // Verify results/reset using a second page with a short, valid server configuration.
 const short=await browser.newPage({viewport:{width:390,height:844}});short.on('pageerror',e=>errors.push(e.message));
 await short.route('**/api/config',route=>route.fulfill({json:{duration:1,maxEnergy:3,initialSpeed:12,maxSpeed:23}}));
 await short.goto('http://127.0.0.1:5175');await short.waitForFunction(()=>!document.querySelector('button.arcade')?.disabled);await short.getByRole('button',{name:'¡A LA CANCHA!'}).click();await short.getByRole('button',{name:'¡VAMOS!'}).click();await short.waitForSelector('[data-phase="RESULTS"]');await short.screenshot({path:'artifacts/results.png'});await short.getByRole('button',{name:'OTRO PARTIDO'}).click();await short.waitForSelector('[data-phase="COUNTDOWN"]');
 assert.deepEqual(errors,[]);console.log('Browser OK: menu, instructions, model, countdown, running, keyboard, jump, pause/resume, results, restart.');
}finally{await browser.close();await server?.close();processHandle?.kill();}
