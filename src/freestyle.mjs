import {clearance} from './flight.mjs'
import {hazardNames,objectX} from './adventure.mjs'

const unit=x=>Math.max(0,Math.min(1,x))
const ease=x=>unit(x)**2*(3-2*unit(x))
const tau=2*Math.PI
const names={auto:'自动',spin:'转体 360°',front:'前空翻',back:'后空翻',double:'转体 720°',spread:'飞鹰展板',straight:'直跳'}
const points={straight:0,spread:80,spin:120,front:180,back:180,double:260}
export const modes=Object.keys(names)
export const trickName=(r,mode=r.mode)=>mode==='spread'&&r.kit.board?'横板摆尾':names[mode]
export function cycle(r){
  if(!r.finished)r.mode=modes[(modes.indexOf(r.mode)+1)%modes.length]
}
export function freestyle(){
  return {mode:'auto',trick:null,lastTrick:null,hops:0,stylePoints:0,cleanTricks:0}
}
const sequences=[['spin','front','spread','back'],['spread','spin','back','front'],['front','spin','spread','back']]
const ramps=['back','double','front']
function choose(r,arc,manual){
  // Check actual snow clearance over the middle of the arc, where the skis
  // and poles swing closest to the surface. Reserve both ends for alignment.
  const order=manual?sequences[r.map.id][r.hops%4]:ramps[(r.flights.length-1)%3]
  const request=r.mode==='auto'?order:r.mode
  const t=arc.duration
  let gap=Infinity
  for(let i=4;i<=16;i++)gap=Math.min(gap,clearance(r.map,arc,i*t/20))
  let kind=request
  if(kind==='double'&&(t<1.84||gap<1.38))kind='spin'
  if((kind==='front'||kind==='back')&&(t<.98||gap<.77))kind='spin'
  if(kind==='spin'&&(t<.89||gap<.51))kind='spread'
  if(t<.7||gap<.36||(!manual&&arc.landS-arc.s<7))kind='straight'
  for(let i=r.cursor;i<r.map.objects.length;i++){
    const o=r.map.objects[i]
    if(o.s>arc.landS+1)break
    if(!hazardNames[o.kind])continue
    const dt=(o.s-arc.s)/arc.vs
    if(Math.abs(arc.x+r.vx*dt-objectX(o,arc.start+dt))<o.width/2+1.25&&
      clearance(r.map,arc,Math.max(0,dt))<o.height+.55)kind='straight'
  }
  return {kind,request}
}
export function beginTrick(r,arc,manual){
  const {kind,request}=choose(r,arc,manual)
  const direction=Math.abs(r.edge)>.19?-Math.sign(r.edge):(r.hops%2?1:-1)
  const turns=kind==='double'?2:kind==='spin'?1:0
  const flip=kind==='front'?-1:kind==='back'?1:0
  r.trick={kind,request,arc,turns:direction*turns,flip,name:trickName(r,kind),
    bumps:r.bumps,manual}
  if(manual)r.hops++
}
export function finishTrick(r){
  const action=r.trick
  const clean=r.bumps===action.bumps&&r.drift<action.arc.start
  const score=clean?points[action.kind]:0
  r.lastTrick={name:action.name,kind:action.kind,score,clean,at:r.landed}
  r.stylePoints+=score
  if(score)r.cleanTricks++
  r.trick=null
}

// Smooth acceleration into a tuck, a faster central rotation, then open up
// to arrest rotation. Angle stays unwrapped through 360 and 720 degrees.
function turnProgress(u){
  const k=.19
  if(u<k)return u*u/(2*k*(1-k))
  if(u>1-k)return 1-(1-u)**2/(2*k*(1-k))
  return (u-.5*k)/(1-k)
}
export function trickPose(r){
  const a=r.trick
  if(!a)return {progress:0,spin:0,flip:0,air:0,tuck:0,spread:0,lead:0,bank:0}
  const age=r.time-a.arc.start,t=a.arc.duration
  const progress=unit(age/t)
  const open=Math.min(.15,t*.11),end=Math.min(.2,t*.135)
  const u=unit((age-open)/(t-open-end))
  const angle=tau*turnProgress(u)
  // On slow ramp exits the tails are still over the lip even though the
  // surface below the boots has dropped away. Delay banking until clear.
  const lip=a.manual?1:ease((age*a.arc.vs-.75)/.74)
  const air=lip*ease(age/Math.min(.24,t*.25))*ease((t-age)/Math.min(.31,t*.29))
  const fold=air*ease(u/.31)*ease((1-u)/.31)
  const spread=a.kind==='spread'?fold:0
  const tuck=(a.flip?1:a.turns?.78:.33)*fold
  const lead=Math.sin(tau*u)*Math.sign(a.turns)*.39
  const bank=(a.turns?.12*Math.sign(a.turns):spread*.29)*air
  return {progress,spin:a.turns*angle,flip:a.flip*angle,air,tuck,spread,lead,bank}
}
