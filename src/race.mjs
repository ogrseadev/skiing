import {guardNet,flagContact} from './contact.mjs'
import {scoreRing,awardCharge} from './moments.mjs'
import {advanceVisitors,createVisitors,passingClearance} from './encounters.mjs'
import {tailPoints} from './kinematics.mjs'
import {freestyle,beginTrick,finishTrick} from './freestyle.mjs'
import {launchArc,advanceArc} from './flight.mjs'
import {stride,boot} from './stride.mjs'
import {takeOff,crossTrial} from './jumps.mjs'
import {relief} from './ridge.mjs'
import {journey,crossObjects,lineAt,objectX} from './adventure.mjs'
import {kitFor} from './kit.mjs'
import {maps,ground,incline} from './maps.mjs'
// One mountain rendered at a time. Every simulation owns its course, even during previews.
export let active=maps[0],course=active.gates,finish=active.finish
export function selectMap(index) {
  active=maps[index];course=active.gates;finish=active.finish
}
export const floorY=s=>ground(active,s)
export const pitch=s=>incline(active,s)
export const step = 1/60
export const clamp = (v,min,max)=>Math.min(max,Math.max(min,v))
export const mix = (a,b,t)=>a+(b-a)*t
export const ease = t=>t*t*(3-2*t)
// The groomed strip stays flat laterally. Natural banks start outside the race line.
export function edge(side,s) {
  const open=1-ease(clamp((s-20)/150,0,1))
  const runout=ease(clamp((s-finish+145)/120,0,1))
  return 22.7+1.86*(1+Math.cos(s*.036+side*1.65))+open*(side<0?6:2)+runout*4
}
export function snow(x,s) {
  const side=Math.sign(x), t=Math.max(0,Math.abs(x)-edge(side,s))
  const y=floorY(s)
  if(t===0)return y
  const bank=(1-Math.exp(-t*.34))*(.68+.33*Math.sin(x*.28+s*.16)+.21*Math.sin(x*.19-s*.32))
  const high=ease(clamp((t-5)/32,0,1))
  const ridge=.24+.18*Math.sin(s*.014+side*2.4)+.082*Math.sin(.041*s-.036*x)
  const fold=2.97*Math.sin(.087*x+.039*s)+1.3*Math.cos(.26*x-.062*s)+.75*Math.sin(.18*s+.08*x)
  return y+bank+high*(ridge*Math.min(t,113)+fold)+(active.id===2?relief(side,s,t):0)
}
export function clock(t){
  const n=Math.round(100*t)
  const pad=k=>String(k).padStart(2,'0')
  return pad(Math.floor(n/6000))+':'+pad(Math.floor(n/100)%60)+'.'+pad(n%100)
}
export function compareTime(total,best) {
  if(!Number.isFinite(best))return ''
  const gap=Math.round(100*total)-Math.round(100*best)
  if(!gap)return '追平个人最佳'
  return '比个人最佳'+(gap<0?'快 ':'慢 ')+(Math.abs(gap)/100).toFixed(2)+' 秒'
}
export function start(map=active,kit=kitFor()){
  return {...journey(),...freestyle(),visitors:createVisitors(map),kit:{...kit},map,s:0,x:0,edge:0,yaw:0,lean:0,speed:5.4,brake:0,time:0,checks:[],hits:0,penalty:0,finished:false,track:[],
    loadAt:null,hop:null,distance:0,streak:0,longest:0,air:false,y:ground(map,0),vy:0,vx:0,vs:0,lift:0,flights:[],rings:0,landed:-10}
}
export function pilot(r) {
  const look=4+r.speed*.42
  const target=r.map.trials[r.attempts.length]
  const aim=r.loadAt!=null&&target&&target.s-r.s<25
  const angle=aim?Math.atan2(objectX(target,r.time+(target.s-r.s)/r.vs)-r.x,target.s-r.s)
    :Math.atan2(lineAt(r.s+look,r.map.line)-r.x,look)
  return clamp((angle+(aim?4.5:.54)*(angle-r.yaw))/.765,-1,1)
}
function move(r,steer,brake) {
  const m=r.map,prev=r.s
  if(takeOff(r))beginTrick(r,r.hop,true)
  r.brake=mix(r.brake,Number(!r.air&&brake),.145)
  r.edge=mix(r.edge,clamp(steer,-1,1),steer===0?.145:r.kit.board?.076:.093)
  // A soft turn back into the fall line only outside the widest gate.
  // An intentional turn back into the course always takes precedence.
  const side=Math.sign(r.x)
  const bank=ease(clamp((Math.abs(r.x)-19.15)/2.45,0,1))
  const aim=side*r.edge
  const corrected=bank===0?r.edge:side*mix(aim,Math.min(aim,-.31),bank)
  const target=corrected*(.765+.13*r.brake)
  const limit=(r.kit.board?1.30:1.4)+bank*.48
  const turn=clamp((target-r.yaw)*6,-limit,limit)
  if(!r.air)r.yaw+=turn*step
  r.lean=mix(r.lean,r.air?0:clamp(.52*turn+.52*r.edge,-1,1),.14)
  if(!r.air){
    const rough=clamp((Math.abs(r.x)-19.8)/2.2,0,1)
    const slope=incline(m,r.s)
    const thrust=brake?0:r.dashEnd>r.time?6.3:r.boost>r.time?2.25:0
    const acceleration=thrust+3.82-9.81*Math.sin(slope)*Math.cos(r.yaw)-.0119*r.speed**2-1.18*Math.abs(turn)-1.12*r.edge**2-13*r.brake-10*rough
    r.speed=clamp(r.speed+acceleration*step,5,31)
    r.vx=Math.sin(r.yaw)*r.speed
    r.vs=Math.cos(r.yaw)*r.speed*Math.cos(slope)
  }
  r.x=clamp(r.x+r.vx*step,-21.96,21.96)
  r.s+=r.vs*step
  const lip=m.jumps[r.flights.length]
  let dt=step
  if(lip && prev<lip.s && r.s>=lip.s){
    dt=(r.s-lip.s)/r.vs
    r.air=true
    const arc=launchArc(r,lip,r.time+step-dt)
    r.flights.push({arc,start:arc.start,lip,hit:false,peak:0})
    beginTrick(r,arc,false)
  }
  const floor=ground(m,r.s)
  const flight=r.flights[r.flights.length-1]
  if(r.hop)advanceArc(r,r.hop,step,floor)
  else if(r.air){
    advanceArc(r,flight.arc,step,floor)
    if(r.air)r.speed=Math.hypot(r.vx,r.vs,r.vy)
    flight.peak=Math.max(flight.peak,r.lift)
    const j=flight.lip
    if(prev<j.target&&r.s>=j.target){
      flight.cross=r.time+step
      scoreRing(r,flight)
    }
    if(!r.air){
      r.distance=flight.distance=r.s-j.s;flight.duration=r.landed-flight.start
    }
  }
  if(!r.air){r.lift=0;r.y=floor}
}
export function tick(r,steer=0,brake=false){
  if(r.finished)return
  const prevX=r.x, prevS=r.s, lift0=r.lift, finish=r.map.finish
  move(r,steer,brake)
  passingClearance(r,prevX,step)
  guardNet(r,step)
  crossObjects(r,prevX,prevS,lift0,step)
  flagContact(r,prevX,prevS,lift0,step)
  crossTrial(r,prevX,prevS,lift0,step)
  if(!r.air&&r.trick){
    const auto=!r.trick.manual
    finishTrick(r)
    const flight=r.flights[r.flights.length-1]
    r.lastRamp=auto?flight?.arc:null
    if(auto&&flight?.center)flight.refill=r.lastTrick.clean&&awardCharge(r)
  }
  const g=r.map.gates[r.checks.length]
  if(g && r.s>=g[0]){
    const f=(g[0]-prevS)/(r.s-prevS)
    const delta=mix(prevX,r.x,f)-g[1]
    const hit=Math.abs(delta)<=g[2]/2
    if(hit){r.hits++;r.streak++;r.longest=Math.max(r.longest,r.streak)}
    else{r.penalty+=2;r.streak=0}
    r.checks.push({hit,delta,miss:Math.max(0,Math.abs(delta)-g[2]/2),at:r.time+f*step,penalty:r.penalty})
  }
  if(r.s>=finish) {
    const f=(finish-prevS)/(r.s-prevS)
    r.time+=step*f
    r.x=mix(prevX,r.x,f)
    r.s=finish;r.y=ground(r.map,finish)
    r.finished=true
  } else r.time+=step
  advanceVisitors(r,r.s-prevS,step)
  const prev=r.track[r.track.length-1]
  if(!prev||r.s-prev.s>.39||r.finished||r.air!==prev.air){
    const pose=stride(r)
    const cuts=r.kit.board?null:[-1,1].map(d=>{
      const foot=boot(pose,d,r.brake)
      return foot.raised?null:foot.x
    })
    // Retain the impulse at emission, so a brake or landing cannot alter old snow.
    const impact=clamp(1-(r.time-Math.max(r.landed,r.crash,r.drift))/.21,0,1)
    const tint=r.dashEnd>r.time?3:r.feather>r.time?1:r.boost>r.time?2:r.kit.trail
    r.track.push({x:r.x,s:r.s,y:r.y,yaw:r.yaw,at:r.time,lean:r.lean,air:r.air,cuts,tails:tailPoints(r,pose).map(({x,y,z})=>({x,y,z})),
      vx:r.vx,vs:r.vs,speed:r.speed,brake:r.brake,impact,tint})
  }
}
