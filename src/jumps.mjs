import {awardCharge} from './moments.mjs'
import {nominal,launchArc} from './flight.mjs'
import {lineAt,objectX} from './adventure.mjs'

// Keep player jumps separate from the three long ballistic ramp flights.
const load=.1
export const hang=nominal
export const prizes=[
  {kind:'feather',name:'火羽',gift:'吸福提速 5 秒',color:0xff7529,radius:2.65},
  {kind:'wind',name:'风芯',gift:'加速 2.4 秒',color:0x00ecc3,radius:2.2},
  {kind:'crystal',name:'时晶',gift:'风暴 +2 秒',color:0x5be4ff,radius:1.95}
]
export function trials(m){
  const positions=[[66,270,516],[59,302,557,834],[117,382,598,818]][m.id]
  return positions.map((s,i)=>({s,x:lineAt(s,m.line)+(m.id===1?(i%2?1:-1)*1.25:0),
    swing:m.id===2?1.38:0,...prizes[m.id]}))
}
export function canJump(r){
  if(r.finished||r.air||r.deflection||r.loadAt!=null||r.time-r.landed<.32)return false
  // Leave enough room to land on snow before the next takeoff ramp.
  const lip=r.map.jumps[r.flights.length]
  const clear=(r.speed+2.2)*(hang+load)+1
  return r.map.finish-r.s>clear&&(!lip||lip.s-21-r.s>clear)
}
export function jump(r){
  if(!canJump(r))return false
  r.loadAt=r.time
  return true
}
export function takeOff(r){
  if(r.loadAt==null||r.time-r.loadAt+1e-8<load)return
  r.loadAt=null
  r.hop=launchArc(r)
  r.air=true
  return true
}
export function approach(r){
  const item=r.map.trials[r.attempts.length]
  if(!item)return null
  const dist=item.s-r.s,eta=dist/Math.max(5,r.vs)
  const dx=objectX(item,r.time+eta)-r.x
  return {item,dist,eta,dx,go:eta<=.96&&eta>=.33&&canJump(r)}
}
export function demoJump(r){
  const next=approach(r)
  if(next?.go&&next.eta<=load+hang/2)jump(r)
}

export function crossTrial(r,x0,s0,lift0,dt){
  const item=r.map.trials[r.attempts.length]
  if(!item||r.s<item.s)return
  const f=(item.s-s0)/(r.s-s0)
  const at=r.time+dt*f
  const x=x0+(r.x-x0)*f,lift=lift0+(r.lift-lift0)*f
  const offset=Math.abs(x-objectX(item,at))
  const got=offset<=item.radius&&lift>=.98
  const perfect=got&&lift>=1.46&&offset<=1.1
  const drag=lift<.57&&Math.abs(x-item.x)<3.15
  const direction=r.hop?(lift0>r.lift?'early':'late'):r.loadAt!=null?'late':at-r.landed<1?'early':null
  const refill=perfect&&awardCharge(r)
  const bypass=item.kind==='crystal'&&item.s===598&&x<=item.x-3.15&&x>=-1.8&&r.checks[10]?.hit&&!got
  r.attempts.push({at,got,perfect,drag,lift,offset,direction,refill,bypass})
  if(drag){
    // Loose snow slows a grounded rider, without spending a shield.
    r.speed=Math.max(5,r.speed*.82)
    r.drift=at
  }
  if(!got)return
  r.tokens++
  if(item.kind==='feather')r.feather=at+5
  if(item.kind==='wind')r.boost=at+2.4
  if(item.kind==='crystal')r.bonus+=2
  r.events.push({kind:item.kind,source:item.kind,at,perfect})
}
