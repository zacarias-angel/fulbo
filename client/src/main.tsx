import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Simulation,defaultConfig,type Config,type Action} from './game/simulation';
import {World} from './world/World';
import {bindControls} from './input/controls';
import './style.css';

function App(){
 const host=useRef<HTMLDivElement>(null),shell=useRef<HTMLDivElement>(null),sim=useRef(new Simulation());
 const [view,setView]=useState(0),[ready,setReady]=useState(false),[status,setStatus]=useState('Preparando el estadio…'),[fatal,setFatal]=useState(''),[instructions,setInstructions]=useState(false);
 const dispatch=(action:Action)=>{sim.current.action(action);setView(v=>v+1);};
 useEffect(()=>{
  let disposed=false;fetch('/api/config').then(r=>r.ok?r.json():defaultConfig).then((c:Config)=>{if(!disposed&&sim.current.phase==='MENU'&&Number.isFinite(c.duration)&&c.duration>0&&c.duration<=600&&Number.isInteger(c.maxEnergy)&&c.maxEnergy>0&&c.maxEnergy<=10&&c.initialSpeed>0&&c.maxSpeed>=c.initialSpeed&&c.maxSpeed<=40)sim.current.config=c;}).catch(()=>{});
  let world:World;try{world=new World(host.current!,message=>{if(!disposed){setStatus(message);setReady(true);}});}catch(e){setFatal('No se pudo iniciar WebGL. Activa la aceleración gráfica del navegador.');console.error(e);return;}
  const unbind=bindControls(shell.current!,dispatch);
  let frame=0,last=performance.now(),accumulator=0,lastUI=0;
  const loop=(now:number)=>{if(disposed)return;const dt=Math.min((now-last)/1000,.1);last=now;accumulator+=dt;while(accumulator>=1/60){sim.current.step(1/60);accumulator-=1/60;}world.update(sim.current,dt);if(now-lastUI>60){setView(v=>v+1);lastUI=now;}frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);
  const pause=()=>{sim.current.pause();accumulator=0;last=performance.now();};window.addEventListener('blur',pause);document.addEventListener('visibilitychange',pause);
  return()=>{disposed=true;cancelAnimationFrame(frame);unbind();window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',pause);world.dispose();};
 },[]);
 const s=sim.current;void view;
 const start=()=>{sim.current.start();setInstructions(false);setView(v=>v+1);};
 const menu=s.phase==='MENU';const results=s.phase==='RESULTS';
 return <main className="experience" ref={shell} data-phase={s.phase}>
  <div className="world" ref={host}/>
  {(menu||results||instructions)&&<div className={'backdrop '+(instructions?'preparation':results?'results':'menu')}/>}
  <header className="topbar"><a className="wordmark" href="#" onClick={e=>e.preventDefault()}>FR<span>⚡</span></a><span className="edition">THE FOOTBALL RUNNER</span><span className="live-dot">LOCAL PLAY</span></header>
  {menu&&!instructions&&<section className="screen menu-screen">
   <div className="eyebrow">TU MOMENTO. TU CANCHA.</div>
   <h1>FOOTBALL<br/><em>RUSH<span>⚡</span></em></h1>
   <p className="tagline">El estadio ruge.<br/>¿Hasta dónde puedes llegar?</p>
   <div className="menu-bottom"><div className="pill">3 CARRILES <b>•</b> {s.config.duration} SEGUNDOS <b>•</b> PURO FÚTBOL</div>
   <button className="arcade green" disabled={!ready||!!fatal} onClick={()=>setInstructions(true)}>{ready?'¡A LA CANCHA!':'CARGANDO…'} <span>➜</span></button>
   <div className="asset-status">{fatal||status}</div>
   <div className="menu-hint"><span>← → MOVER</span><span>ESPACIO SALTAR</span></div></div>
  </section>}
  {instructions&&<section className="screen instructions"><div className="eyebrow">ANTES DEL SILBATAZO</div><h2>QUE NO TE<br/><em>FRENEN.</em></h2><div className="instruction-list"><article><b>01</b><div><h3>CAMBIA DE CARRIL</h3><p>Flechas ← → o A / D. En pantalla, desliza a los lados.</p></div></article><article><b>02</b><div><h3>SALTA LAS VALLAS</h3><p>Espacio o desliza hacia arriba. Esquiva a los defensores.</p></div></article><article><b>03</b><div><h3>HAZ HISTORIA</h3><p>Recoge monedas y suma regates. Tienes {s.config.maxEnergy} de energía.</p></div></article></div><button className="arcade green" onClick={start}>¡VAMOS! <span>➜</span></button><button className="text-button" onClick={()=>setInstructions(false)}>VOLVER</button></section>}
  {!(menu||results)&&<><div className="hud"><div className="hud-score"><small>PUNTUACIÓN</small><strong>{String(s.totalScore).padStart(5,'0')}</strong></div><div className={'hud-time '+(s.remaining<=10?'urgent':'')}><small>TIEMPO</small><strong>{Math.floor(s.remaining/60)}:{String(s.remaining%60).padStart(2,'0')}</strong></div><div className="hud-energy"><small>ENERGÍA</small><strong>{Array.from({length:s.config.maxEnergy},(_,i)=><span className={i<s.energy?'':'lost'} key={i}>ϟ</span>)}</strong></div></div><div className="distance">{Math.floor(s.distance)} <small>METROS</small></div><button className="pause-button" aria-label="Pausar" onClick={()=>dispatch('PAUSE')}>Ⅱ</button><div className="feedback" style={{opacity:s.feedbackTime>0?1:0}}>{s.feedback}</div><div className="touch-controls"><button aria-label="Izquierda" onClick={()=>dispatch('LEFT')}>←</button><button aria-label="Saltar" onClick={()=>dispatch('JUMP')}>↑</button><button aria-label="Derecha" onClick={()=>dispatch('RIGHT')}>→</button></div></>}
  {s.phase==='COUNTDOWN'&&<div className="countdown" key={Math.ceil(s.countdown)}><span>PREPÁRATE</span><strong>{Math.max(1,Math.ceil(s.countdown))}</strong></div>}
  {s.phase==='PAUSED'&&<div className="modal-overlay"><section className="pause-card"><div className="eyebrow">TOMA AIRE</div><h2>EN PAUSA</h2><p>Tu cancha te espera.</p><button className="arcade green" onClick={()=>dispatch('PAUSE')}>SEGUIR JUGANDO</button><button className="text-button" onClick={()=>{s.phase='MENU';setView(v=>v+1);}}>VOLVER AL INICIO</button></section></div>}
  {results&&<section className="screen results-screen"><div className="eyebrow">{s.energy>0?'¡TIEMPO CUMPLIDO!':'¡BUEN PARTIDO!'}</div><h2>DEJASTE<br/><em>HUELLA.</em></h2><div className="result-card"><img className="trophy" src="/assets/ui/icon-trophy.png" alt=""/><small>PUNTUACIÓN FINAL</small><strong>{s.totalScore.toLocaleString('es-ES')}</strong><div className="result-stats"><div><b>{Math.floor(s.distance)}</b><small>METROS</small></div><div><b>{s.coins}</b><small>MONEDAS</small></div><div><b>{s.dodges}</b><small>REGATES</small></div></div></div><button className="arcade green" onClick={start}>OTRO PARTIDO <span>↻</span></button><button className="text-button" onClick={()=>{s.phase='MENU';setView(v=>v+1);}}>VOLVER AL INICIO</button></section>}
  <footer>FOOTBALL RUSH <span>JUEGA SIN LÍMITES.</span></footer>
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
