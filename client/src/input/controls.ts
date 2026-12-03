import type {Action} from '../game/simulation';
export function bindControls(element:HTMLElement, dispatch:(action:Action)=>void){
 const keys:Record<string,Action>={ArrowLeft:'LEFT',a:'LEFT',A:'LEFT',ArrowRight:'RIGHT',d:'RIGHT',D:'RIGHT',' ':'JUMP',ArrowUp:'JUMP',Escape:'PAUSE'};
 const key=(e:KeyboardEvent)=>{if(keys[e.key]&&!e.repeat&&!(e.target instanceof HTMLButtonElement&&e.key===' ')){e.preventDefault();dispatch(keys[e.key]);}};
 let start:{x:number;y:number}|null=null;
 const down=(e:PointerEvent)=>{if((e.target as HTMLElement).closest('button'))return;start={x:e.clientX,y:e.clientY};};
 const up=(e:PointerEvent)=>{if(!start)return;const x=e.clientX-start.x,y=e.clientY-start.y;start=null;if(Math.max(Math.abs(x),Math.abs(y))<25)return;dispatch(Math.abs(x)>Math.abs(y)?(x>0?'RIGHT':'LEFT'):(y<0?'JUMP':'PAUSE'));};
 const cancel=()=>{start=null;};
 window.addEventListener('keydown',key);element.addEventListener('pointerdown',down);element.addEventListener('pointerup',up);element.addEventListener('pointercancel',cancel);
 return()=>{window.removeEventListener('keydown',key);element.removeEventListener('pointerdown',down);element.removeEventListener('pointerup',up);element.removeEventListener('pointercancel',cancel);};
}
