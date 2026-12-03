import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import sharp from 'sharp';

const server=await createServer({server:{host:'127.0.0.1',port:5177,strictPort:true}});await server.listen();
const browser=await chromium.launch();
await fs.mkdir('artifacts',{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:540,height:960}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/motion-inspection',r=>r.fulfill({contentType:'text/html',body:'<html><body style="margin:0"><div id="world" style="width:540px;height:960px"></div></body></html>'}));
 await page.goto('http://127.0.0.1:5177/motion-inspection');
 await page.evaluate(async()=>{
  const {World}=await import('/client/src/world/World.ts');const {Simulation}=await import('/client/src/game/simulation.ts');
  let ready;const loaded=new Promise(resolve=>{ready=resolve;});const world=new World(document.getElementById('world'),ready);await loaded;
  if(!world.loaded||!world.leftFoot||!world.rightFoot)throw new Error('Character feet did not load');
  const s=new Simulation();s.start(42);world.update(s,0);s.step(3);
  const check=(value,message)=>{if(!value)throw new Error(message);};
  const metrics={maxPlayerStep:0,maxBallStep:0,minFootDistance:Infinity,maxFootDistance:0};
  const advance=seconds=>{for(let i=0;i<Math.round(seconds*60);i++){
   const previousX=s.x,previousBall=world.ball.position.clone();s.step(1/60);world.update(s,1/60);
   check(Math.abs(world.motionRoot.position.x-world.motionOrigin.x)<.00001&&Math.abs(world.motionRoot.position.z-world.motionOrigin.z)<.00001,'Root motion escaped the simulation');
   metrics.maxPlayerStep=Math.max(metrics.maxPlayerStep,Math.abs(s.x-previousX));
   metrics.maxBallStep=Math.max(metrics.maxBallStep,previousBall.distanceTo(world.ball.position));
   const footDistance=Math.min(world.ball.position.distanceTo(world.leftFootPosition),world.ball.position.distanceTo(world.rightFootPosition));
   metrics.minFootDistance=Math.min(metrics.minFootDistance,footDistance);metrics.maxFootDistance=Math.max(metrics.maxFootDistance,footDistance);
  }};
  advance(.4);check(world.currentAction.getClip().name==='Jogging','Default motion is not Jogging');
  const ball=world.ball.position.clone(),rotation=world.ball.quaternion.clone(),time=world.currentAction.time;
  world.update(s,.2);check(world.ball.position.distanceTo(ball)<.000001&&rotation.angleTo(world.ball.quaternion)<.000001&&world.currentAction.time===time,'Render advanced without a simulation step');
  window.motionTest={world,s,advance,check,metrics};
 });
 await page.screenshot({path:'artifacts/jogging.png'});
 const frames=[],samples=[];
 await page.evaluate(()=>{const {s}=window.motionTest;s.action('RIGHT');});
 for(const time of [0,.1,.2,.3,.4,.5,.6,.8]){
  const delta=time-(samples.at(-1)?.time??0);
  samples.push(await page.evaluate(({time,delta})=>{
   const {world,s,advance}=window.motionTest;advance(delta);
   return {time,x:s.x,ball:world.ball.position.toArray(),leftFoot:world.leftFootPosition.toArray(),rightFoot:world.rightFootPosition.toArray(),animation:world.currentAction.getClip().name,clipTime:world.currentAction.time};
  },{time,delta}));
  const image=await page.screenshot();
  const label=Buffer.from(`<svg width="360" height="28"><rect width="360" height="28" fill="#102237"/><text x="12" y="20" font-family="Arial" font-size="16" fill="white">${time.toFixed(2)} s</text></svg>`);
  const crop=await sharp(image).extract({left:0,top:510,width:540,height:330}).resize(360,220).toBuffer();
  const index=samples.length-1;
  frames.push({input:crop,left:(index%4)*360,top:Math.floor(index/4)*248+28});
  frames.push({input:label,left:(index%4)*360,top:Math.floor(index/4)*248});
 }
 await sharp({create:{width:1440,height:496,channels:4,background:'#102237'}}).composite(frames).png().toFile('artifacts/dribble-sequence.png');
 await page.screenshot({path:'artifacts/dodge-right.png'});
 const report=await page.evaluate(()=>{
  const {world,s,advance,check,metrics}=window.motionTest;
  check(world.currentAction.getClip().name==='Jogging'&&s.x===2.5,'Dodge did not settle in 0.8s');
  const id=s.laneTransitionId;s.action('RIGHT');advance(.05);check(s.laneTransitionId===id,'Boundary triggered a dodge');
  s.action('LEFT');advance(.2);check(world.currentAction.getClip().name==='Soccer Spin Dodge','Left did not trigger the gesture');
  const currentId=s.laneTransitionId,clipTime=world.currentAction.time;s.action('LEFT');advance(.1);
  check(s.laneTransitionId===currentId&&world.currentAction.time>clipTime,'Queued input snapped/restarted the active gesture');
  s.action('PAUSE');const ball=world.ball.position.clone(),time=world.currentAction.time,x=s.x;world.update(s,.5);
  check(s.x===x&&world.currentAction.time===time&&world.ball.position.distanceTo(ball)<.000001,'Pause advanced motion');s.action('PAUSE');
  advance(.5);check(s.lane===-1&&s.laneTransitionId===currentId+1,'Queued second lane change did not begin');
  advance(.8);check(s.x===-2.5&&world.currentAction.getClip().name==='Jogging','Queued change did not return to Jogging');
  check(metrics.maxPlayerStep<.16,'Lateral travel is still too abrupt');check(metrics.maxBallStep<.22,'Ball teleported');
  check(metrics.minFootDistance<.5,'Ball never approaches a foot');check(metrics.maxFootDistance<1,'Ball escapes foot control');
  return metrics;
 });
 await page.screenshot({path:'artifacts/dodge-left.png'});
 if(errors.length)throw new Error(errors.join('\n'));
 await fs.writeFile('artifacts/dribble-verification.json',JSON.stringify({metrics:report,samples},null,2));
 await page.evaluate(()=>window.motionTest.world.dispose());
 console.log('Motion OK: shared 0.72s gesture/travel, foot-driven ball path, queued input, pause, no render-clock drift, bounded travel.');
 console.log(JSON.stringify(report,null,2));
}finally{await browser.close();await server.close();}
