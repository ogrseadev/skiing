// A seal belongs to this edition. Existing best times, equipment and stars
// stay valid when a new edition starts.
export const finaleSeconds=2.4
export const year='2027'
export const edition=year+' 新春灯会'
export const blessings=['福','喜','安']
export const wishes=['福满松岭','喜上云霄','岁岁平安']
const gates=[[1,4,7,11],[0,3,6,9],[0,5,10,15]]
export const lightGates=map=>gates[map.id]
export const lanternIndex=(map,gate)=>lightGates(map).indexOf(gate)
export function lights(r){
  return lightGates(r.map).map(i=>r.checks[i]?.hit)
}
export const hasSeal=record=>record?.lanternYear===year
export function claimSeal(r,profile,preview){
  if(preview||!r.finished||!lights(r).every(Boolean)||hasSeal(profile))return false
  profile.lanternYear=year
  return true
}
export function greeting(r){
  const n=lights(r).filter(Boolean).length
  return n===year.length?wishes[r.map.id]+'  ·  '+year+' 全亮':'点亮花灯 '+n+' / '+year.length
}
