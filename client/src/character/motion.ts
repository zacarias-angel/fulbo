// One shared timeline for gameplay travel, authored animation and ball control.
export const motionTuning={
 dodge:{name:'Soccer Spin Dodge',fps:30,startFrame:0,endFrame:38,duration:.72,fadeIn:.14,fadeOut:.16,travelStart:.12,travelEnd:.90},
 jump:{duration:1,height:2.3,ballLift:4.9,ballReach:1.55},
 rival:{warningDistance:19,slideDistance:9.5,slideClearance:.7,standingClearance:1.8},
 ball:{radius:.24,forwardRoll:.10,lateralRoll:.35,maxForwardRadiansPerSecond:6,footLead:.16}
} as const;

export function smoothRange(value:number,start:number,end:number){
 const t=Math.min(1,Math.max(0,(value-start)/(end-start)));
 return t*t*(3-2*t);
}

export function laneTravel(progress:number){
 return smoothRange(progress,motionTuning.dodge.travelStart,motionTuning.dodge.travelEnd);
}
