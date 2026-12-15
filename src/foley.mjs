import {lanternIndex} from './festival.mjs'
import {presence,routes} from './encounters.mjs'
import {stride} from './stride.mjs'
import {rushAmount,stormLeft} from './adventure.mjs'

// Shared deterministic PCM sources for the game and the offline film mixer.
// All samples originate here. No runtime asset fetch or decoding is required.
export const rate=24000
export const beds=['wind','powder','edge','gust','rumble','passing','paws']
const cues={
  smash:[.59,0,0,0,[1175,1568]],powderHit:[.52,0,0,0,[]],
  splinter:[.43,0,0,0,[]],pole:[.29,0,0,0,[]],brush:[.37,0,0,0,[]],
  shutter:[.21,0,0,0,[]],
  bloom:[2.28,0,0,0,[]],
  lantern:[.89,0,0,.12,[523,659,784,1047]],festive:[1.65,0,0,.28,[523,587,784,880,1047,1319,1568]],
  carveAir:[.52,150,392,.4,[]],clean:[.48,0,0,.06,[988,1480]],
  push:[.25,0,0,.56,[]],drift:[.38,90,44,.75,[]],
  feather:[.65,440,990,.11,[784,988,1175]],wind:[.75,230,760,.35,[587,880,1319]],
  crystal:[.86,640,1280,.1,[1047,1319,1568,2093]],
  launch:[.48,0,0,.31,[523,784]],gate:[.46,0,0,.12,[880]],
  miss:[.32,0,0,.17,[233,185]],ember:[.37,0,0,.12,[1175,1760]],
  magnet:[.63,186,630,.22,[659,988]],shield:[.71,180,490,.19,[392,587,784]],
  block:[.55,920,112,.67,[1568,784,988]],wing:[.66,760,1680,.12,[784,1047,1319]],
  boost:[.83,114,465,.49,[440,880]],dash:[1.18,68,330,.83,[294,440,587]],
  takeoff:[.55,340,134,.5,[]],landing:[.66,124,53,.95,[]],crash:[.63,163,43,1.02,[]],
  ring:[.82,0,0,.17,[988,1319,1976]],finish:[1.42,0,0,.16,[587,740,880,1175]],
  light:[1.72,98,294,.15,[392,587,784,988,1175,1568]]
}
const cache=new Map()
export function sample(name){
  if(cache.has(name))return cache.get(name)
  const loop=beds.includes(name)
  const [duration,f0,f1,noise,notes]=loop?[2.83]:cues[name]
  const pcm=new Float32Array(Math.round(duration*rate))
  let seed=137+name.charCodeAt(0)*377,low=0,mid=0,high=0,grain=0,phase=0,rumble=0
  const tau=Math.PI*2
  for(let i=0;i<pcm.length;i++){
    const t=i/rate,u=t/duration
    const n=(seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648-1
    low+=.051*(n-low);mid+=.29*(n-mid);high+=.83*(n-high)
    rumble+=.028*(low-rumble)
    grain=grain*.981+(Math.abs(n)>.97?.065:0)
    const flow=low-rumble,flakes=(high-mid)*(.28+grain*3)
    let val=0
    if(loop){
      const wave=tau*t
      if(name==='wind')val=(.86*flow+.05*(mid-low))*(.84+.12*Math.sin(1.75*wave)+.1*Math.cos(3.89*wave))
      if(name==='powder')val=(.42*(mid-low)+.115*flakes)*(.27+3*grain)
      if(name==='edge')val=(.45*(mid-low)+.31*flakes)*(.66+.12*Math.sin(31*wave)+.18*Math.sin(12*wave))
      if(name==='gust')val=.67*flow+.25*(mid-low)+.041*Math.sin(182*wave+7*Math.sin(2.1*wave))
      if(name==='passing')val=(.52*(mid-low)+.27*flakes)*(.63+grain+.15*Math.sin(22*wave))
      if(name==='paws')val=.87*low+.21*flakes+.075*Math.sin(102*wave)
      if(name==='rumble')val=1.51*rumble+.15*(mid-low)
      val*=Math.min(1,t*100,(duration-t)*100)
    }else{
      const hit=['landing','crash','block','drift'].includes(name)
      const whoosh=['dash','boost','takeoff','push','wind','carveAir'].includes(name)
      const envelope=Math.min(1,t*(hit?270:54))*Math.exp(-u*(hit?6:3.8))
      const grainSound=hit?1.6*low+.65*flakes:whoosh?1.51*flow+.57*(mid-low)+.11*flakes:mid-low
      val=noise*envelope*grainSound
      if(name==='splinter'){
        for(const delay of [0,.032,.096,.143]){
          const v=t-delay
          if(v>=0)val+=(.52*n+.23*Math.sin(tau*(175+delay*710)*v)+.77*low)*Math.exp(-v*51)
        }
      }
      if(name==='pole')val=(.27*Math.sin(tau*t*(417-520*t))+.61*mid)*Math.exp(-26*t)
      if(name==='brush')val=(.7*(mid-low)+.13*high)*Math.sin(Math.PI*u)**2
      if(name==='powderHit'||name==='smash'){
        val=(2.9*low+.49*(mid-low)+.43*flakes)*Math.exp(-u*4.6)*Math.min(1,t*180)
        val+=.29*Math.sin(tau*83*t)*Math.exp(-16*t)
      }
      if(name==='shutter'){
        const snap=t=>t<0?0:Math.exp(-105*t)*(.74*(high-low)+.23*Math.sin(tau*1360*t))
        val=snap(t)+.74*snap(t-.066)
      }
      if(name==='bloom'){
        // Distant bursts, staggered behind the two primary blooms.
        for(const at of [.28,.54]){
          const elapsed=t-at
          if(elapsed<0)continue
          const env=Math.min(1,elapsed*42)*Math.exp(-elapsed*4.9)
          val+=env*(1.47*rumble+.4*low+.18*flakes*grain)
        }
      }
      if(name==='lantern'||name==='festive'){
        const drum=t%(name==='lantern'?1:.47)
        val+=Math.exp(-drum*14)*(.17*Math.sin(tau*(84*drum-8*drum*drum))+.27*low)
      }
      if(f0){
        phase+=tau*(f0+(f1-f0)*(hit?1-Math.exp(-u*13):Math.sqrt(u)))/rate
        val+=envelope*(hit?.22:whoosh?.087:.054)*Math.sin(phase)
      }
      for(let j=0;j<notes.length;j++){
        const a=t-j*(name==='festive'?.147:name==='lantern'?.094:name==='light'?.122:name==='finish'?.111:.052)
        if(a<=0)continue
        const phase=tau*notes[j]*a
        const gain=(name==='gate'?.099:name==='ember'?.105:.128)*Math.min(1,a*175)*Math.exp(-a*(name==='light'?4.1:8.8))
        val+=gain*(Math.sin(phase)+.26*Math.sin(2.003*phase)+.12*Math.sin(3.99*phase))
      }
      val*=Math.min(1,(duration-t)*95)
    }
    pcm[i]=Math.tanh(val)
  }
  cache.set(name,pcm)
  return pcm
}
// Pan the nearest audible cuts and footfalls. Keep them out of the event
// queue so they never mask a pickup or add gameplay events to a replay.
function nearby(r){
  const passing=[0,1,0],paws=[0,1,0]
  const defs=routes[r.map.id]
  for(let i=0;i<defs.length;i++){
    const a=r.visitors[i],d=defs[i]
    if(a.air||!a.pace||Math.abs(a.s-r.s)>15)continue
    const dx=a.x-r.x,dist=Math.hypot(dx,a.s-r.s,a.y-r.y)
    const gain=presence(r,i)*Math.max(0,1-dist/15)**2
    if(!gain)continue
    const pan=Math.tanh(dx/4)
    if(d.rider){
      const volume=gain*Math.min(1,a.pace/14)*(.48+.54*Math.abs(a.lean))
      if(volume>passing[0])passing.splice(0,3,volume,.92+a.pace*.018,pan)
    }else{
      const beat=(a.phase+.05)*2%1
      const volume=gain*a.moving*.44*Math.exp(-beat*5)
      if(volume>paws[0])paws.splice(0,3,volume,d.slot==='stag'?.75:1.27,pan)
    }
  }
  return [passing,paws]
}
export function ambience(r){
  const rush=rushAmount(r),v=Math.min(1,r.speed/29),edge=Math.abs(r.lean)
  const surface=r.air?0:v
  const storm=r.map.id===2?Math.max(0,Math.min(1,1-stormLeft(r)/25)):0
  const o=r.map.objects[r.cursor]
  const snowball=o?.kind==='ball'?Math.max(0,1-(o.s-r.s)/49):0
  return [
    [(.12+v*.36+storm*.25+(r.air?.16:0))*(r.air&&r.trick?.arc&&Math.abs((r.time-r.trick.arc.start)/r.trick.arc.duration-.5)<.145?.62:1),.76+v*.47,-.24*r.yaw],
    [surface*(r.kit.board?.43:.34),.65+.69*v,.19*r.lean],
    [surface*(edge*.62+.93*r.brake),.68+v*.3+edge*.25,-.74*r.lean],
    [rush*.53+.16*storm,.82+v*.46,-.22*r.lean],
    [.23*storm+snowball*.65,.8+v*.32,snowball?Math.max(-1,Math.min(1,(o.x-r.x)/12)):0],
    ...nearby(r)
  ]
}
export function soundEvents(){
  let swoosh,hop,contact=0,drift=-10
  let lastTouch=-1
  let checks=0,events=0,lifts=0,landed=-10,rings=0,over=false
  return (r,emit)=>{
    const pose=stride(r)
    const plant=Math.floor(pose.phase/Math.PI)
    if(plant!==contact&&pose.push>.35)emit('push',plant%2?1.08:.89)
    const action=r.trick
    if(action&&action!==swoosh&&action.kind!=='straight'&&r.time-action.arc.start>.25*action.arc.duration){
      swoosh=action;emit('carveAir',action.flip?.84:action.turns?1.16:1)
    }
    if(r.hop&&hop!==r.hop)emit('takeoff',1.17)
    hop=r.hop;contact=plant
    if(drift!==r.drift){drift=r.drift;emit('drift')}
    if(checks!==r.checks.length){
      checks=r.checks.length
      const light=lanternIndex(r.map,checks-1)
      if(r.streak&&light>=0)emit('lantern',[1,1.125,1.26,1.5][light])
      else emit(r.streak?'gate':'miss',r.streak?[1,1.125,1.26,1.5,1.68,2][Math.min(5,r.streak-1)]:1)
    }
    for(const e of r.touches)if(e.at>lastTouch){
      lastTouch=e.at
      emit(e.source==='post'?'pole':'brush',e.source==='net'?.81:1)
    }
    while(events<r.events.length){
      const e=r.events[events++]
      if(e.source==='log')emit('splinter')
      if(e.source==='ball'&&e.kind!=='smash')emit('powderHit')
      if(e.kind==='crash'&&e.source!=='rock')continue
      emit(e.kind,e.kind==='ember'?[1,1.125,1.26,1.5,1.68][(r.embers-1)%5]:e.perfect?1.25:1)
    }
    if(lifts<r.flights.length){lifts=r.flights.length;emit('takeoff')}
    if(r.rings>rings){rings=r.rings;emit('ring',r.flights[r.flights.length-1]?.center?1.26:1)}
    if(landed!==r.landed){
      landed=r.landed;emit('landing')
      if(r.lastTrick?.score)emit('clean',r.lastTrick.score>=180?1.25:1)
    }
    if(!over&&r.finished){
      over=true
      emit(r.map.id===2&&stormLeft(r)>=0?'light':'finish')
      emit('bloom')
    }
  }
}
