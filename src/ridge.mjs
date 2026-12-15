// Continuous cross-sections. d is metres beyond the race boundary, never
// distance from a cluster centre. No separate cliffs intersect the piste.
function smooth(x){
  const t=Math.max(0,Math.min(1,x))
  return t*t*(3-2*t)
}
export function relief(side,s,d){
  const u=s+side*103.6, t=smooth((s-8)/75)*smooth((927-s)/104)
  if(!t||d<=0)return 0
  const channel=.5+.29*Math.sin(.036*u)+.21*Math.cos(.061*u+.9)
  const ribs=1.6*Math.sin(u*.21)+.97*Math.cos(.42*u+1.7)+.48*Math.sin(.95*u)+.26*Math.cos(2.16*u)
  const toe=8.9+channel*7+ribs+Math.sin(.12*u+.3*d)
  const thickness=9.8+2.4*Math.sin(.041*u+1)+1.9*channel
  const f=smooth((d-toe)/thickness)
  const rock=16+10*(1-channel)+7.3*Math.cos(.058*u)+3.4*Math.sin(.132*u)+ribs
  const cap=6.8*smooth((d-toe-5)/24)
  const ravine=.34+.66*smooth((.88-channel)*2)
  const apron=2.5*smooth(d/13)
  return t*(apron+ravine*(rock*f+cap)+
    smooth((d-4)/10)*(1.2*Math.sin(.32*d+.18*u)+.53*Math.cos(.83*d-.32*u)+.27*Math.sin(1.6*d+.59*u))+
    smooth((d-35)/30)*(7.2*Math.sin(u*.054+d*.053)+17+8.5*Math.cos(.02*u-.087*d)))
}
export function terrainLanes(dusk){
  if(!dusk)return Array.from({length:113},(_,i)=>{
    const n=Math.abs(i-56)
    return Math.sign(i-56)*(n<35?n:34+(n-34)**2*.35+(n-34)*.7)
  })
  const half=[]
  for(let x=1;x<=24;x++)half.push(x)
  for(let x=24.75;x<=60;x+=.75)half.push(x)
  for(let n=1;n<=17;n++)half.push(60+n+n*n*.39)
  return [...half.map(x=>-x).reverse(),0,...half]
}
