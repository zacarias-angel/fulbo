export const gameBalance={
 maxSessionSeconds:600,clockSeconds:5,clockEveryRows:7,clockStartSeconds:12,
 levelSeconds:20,rampSeconds:100,wallStartSeconds:20,wallCooldownRows:4,
 initialRowGap:2.6,minRowGap:.82,firstSpawnDelay:.45,
 previewSeconds:2.35,wallPreviewSeconds:2.6,clockCooldownSeconds:14,
 laneReactionMargin:.28,
 encounterGaps:[2.6,1.85,1.15,.95,.82] as readonly number[]
} as const;

export function difficultyAt(time:number){
 const progress=Math.min(1,Math.max(0,time/gameBalance.rampSeconds));
 const level=Math.min(5,1+Math.floor(Math.max(0,time)/gameBalance.levelSeconds));
 const phase=Math.min(1,Math.max(0,time/gameBalance.levelSeconds-(level-1)));
 const rowGap=Math.max(gameBalance.minRowGap,gameBalance.encounterGaps[level-1]+((gameBalance.encounterGaps[Math.min(4,level)]??.82)-gameBalance.encounterGaps[level-1])*phase);
 return {
  level,progress,label:['CALENTAMIENTO','EN PARTIDO','PRESIÓN ALTA','MODO PRO','A TODO GAS'][level-1],
  rowGap,doubleChance:level<3?0:.35+(level-3)*.15,
  wallChance:time<gameBalance.wallStartSeconds?0:.08+(level-2)*.055,
  defenderChance:.45+.25*progress,slideChance:.25+.47*progress,
  rivalMinSpeed:2.8+1.2*progress,rivalMaxSpeed:4.2+1.4*progress
 };
}
