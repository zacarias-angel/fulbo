export const gameBalance={
 maxSessionSeconds:600,clockSeconds:5,clockEveryRows:7,clockStartSeconds:12,
 levelSeconds:20,rampSeconds:100,wallStartSeconds:0,wallCooldownRows:4,
 initialRowGap:.95,minRowGap:.62,firstSpawnDelay:.45,
 previewSeconds:2,wallPreviewSeconds:2.2,clockCooldownSeconds:14,
 laneReactionMargin:.28,
 encounterGaps:[.95,.82,.74,.68,.62] as readonly number[],
 doubleChances:[.50,.65,.76,.86,.94] as readonly number[]
} as const;

export function difficultyAt(time:number){
 const progress=Math.min(1,Math.max(0,time/gameBalance.rampSeconds));
 const level=Math.min(5,1+Math.floor(Math.max(0,time)/gameBalance.levelSeconds));
 const phase=Math.min(1,Math.max(0,time/gameBalance.levelSeconds-(level-1)));
 const rowGap=Math.max(gameBalance.minRowGap,gameBalance.encounterGaps[level-1]+((gameBalance.encounterGaps[Math.min(4,level)]??.62)-gameBalance.encounterGaps[level-1])*phase);
 return {
  level,progress,label:['MODO PRO','A TODO GAS','SIN RESPIRO','ÉLITE','MÁXIMA PRESIÓN'][level-1],
  rowGap,doubleChance:gameBalance.doubleChances[level-1],
  wallChance:.19+(level-1)*.0225,
  defenderChance:.60+.22*progress,slideChance:.532+.31*progress,
  rivalMinSpeed:3.52+1.48*progress,rivalMaxSpeed:5.04+1.96*progress
 };
}
