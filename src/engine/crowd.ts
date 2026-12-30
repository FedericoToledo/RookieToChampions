export const cheerSeconds=1.65
export function crowdFrame(time:number,remaining:number){
 const excited=remaining>0
 const phase=excited?cheerSeconds-remaining:time
 const i=Math.floor(Math.max(0,phase)*(excited?7:3))%4
 return (excited?3:0)+(i===3?1:i)
}

