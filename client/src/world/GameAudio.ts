import type {GameEvent} from '../game/simulation';

// Small, locally synthesized cues. Audio is unlocked only by a user gesture.
export class GameAudio {
 enabled=true;paused=true;context?:AudioContext;master?:GainNode;noise?:AudioBuffer;
 voices=new Set<OscillatorNode|AudioBufferSourceNode>();lastCue=new Map<string,number>();
 async unlock(){
  if(!this.enabled||typeof AudioContext==='undefined')return;
  try{
   if(!this.context){this.context=new AudioContext();this.master=this.context.createGain();this.master.gain.value=.10;this.master.connect(this.context.destination);}
   await this.context.resume();
  }catch{/* Visual feedback remains available when audio is unavailable. */}
 }
 setEnabled(value:boolean){this.enabled=value;if(!value)this.stop();else void this.unlock();}
 setPaused(value:boolean){if(value&&!this.paused)this.stop();this.paused=value;}
 stop(){for(const voice of this.voices){try{voice.stop();}catch{}}this.voices.clear();}
 tone(frequency:number,duration:number,offset=0,type:OscillatorType='sine',volume=.30){
  const ctx=this.context;if(!ctx||!this.master||this.voices.size>=14)return;
  const voice=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+offset;voice.type=type;voice.frequency.value=frequency;
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.006);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  voice.connect(gain);gain.connect(this.master);this.voices.add(voice);voice.onended=()=>{this.voices.delete(voice);voice.disconnect();gain.disconnect();};voice.start(start);voice.stop(start+duration+.01);
 }
 whoosh(duration:number,frequency:number,volume=.18){
  const ctx=this.context;if(!ctx||!this.master||this.voices.size>=14)return;
  if(!this.noise){this.noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.3),ctx.sampleRate);const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}
  const voice=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),now=ctx.currentTime;voice.buffer=this.noise;
  filter.type='lowpass';filter.frequency.setValueAtTime(frequency,now);filter.frequency.exponentialRampToValueAtTime(180,now+duration);
  gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  voice.connect(filter);filter.connect(gain);gain.connect(this.master);this.voices.add(voice);
  voice.onended=()=>{this.voices.delete(voice);voice.disconnect();filter.disconnect();gain.disconnect();};voice.start();voice.stop(now+duration);
 }
 play(type:GameEvent['type']){
  const ctx=this.context;if(!this.enabled||this.paused||ctx?.state!=='running')return;
  if(ctx.currentTime-(this.lastCue.get(type)??-100)<(type==='coin'?.055:.12))return;this.lastCue.set(type,ctx.currentTime);
  if(type==='coin'){this.tone(880,.085);this.tone(1320,.10,.045,'sine',.20);}
  else if(type==='time'||type==='level'||type==='streak')for(let i=0;i<4;i++)this.tone([523,659,784,1047][i],.14,i*.06,'sine',.22);
  else if(type==='sombrero'){this.tone(784,.12);this.tone(1047,.16,.08);this.tone(1568,.22,.16,'sine',.22);}
  else if(type==='hit'){this.tone(90,.18,0,'triangle',.65);this.whoosh(.16,650,.40);}
  else if(type==='jump'){this.tone(330,.15,0,'sine',.17);this.whoosh(.16,1900,.14);}
  else if(type==='turn'||type==='nearMiss')this.whoosh(.10,2400,.17);
  else if(type==='slide')this.whoosh(.22,1000,.18);
  else if(type==='land')this.tone(130,.09,0,'triangle',.25);
  else if(type==='dodge')this.tone(660,.085,0,'sine',.13);
 }
 reset(){this.stop();this.lastCue.clear();}
 dispose(){this.stop();void this.context?.close().catch(()=>{});}
}
