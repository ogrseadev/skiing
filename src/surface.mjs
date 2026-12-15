export function baseY(map,s){
  return map.height(s<=map.finish?s:map.finish+16*(1-Math.exp((map.finish-s)/16)))
}
export function ground(map,s){
  let y=baseY(map,s)
  for(const lip of map.jumps){
    const t=s-lip.s
    if(t>=-21&&t<=0)y+=lip.h*((t+21)/21)**2
    if(t>0&&t<14)y+=lip.h*(1-t/14)**2
  }
  return y
}
export function incline(map,s){
  const atLip=map.jumps.some(j=>s<=j.s&&s>j.s-.3)
  return Math.atan(atLip?(ground(map,s)-ground(map,s-.2))*5:(ground(map,s+.25)-ground(map,s-.25))*2)
}
