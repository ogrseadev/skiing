import {touch} from './contact.mjs'
import {lineAt} from './adventure.mjs'
import {ground,incline} from './surface.mjs'
import {launchArc,heightAt} from './flight.mjs'

const saturate=n=>Math.max(0,Math.min(1,n))
const smooth=n=>saturate(n)**2*(3-2*saturate(n))
const mix=(a,b,u)=>a+(b-a)*u

// Coordinates are [distance downhill, lateral position]. The bends are authored
// around each gate, item and hazard. Entering a bend and leaving it share a tangent.
const glide=(slot,trigger,pace,path,lip=0)=>({slot,trigger,pace,path,lip,rider:true})
// Animals patrol a closed circuit from the first tick. Offset (seconds) sets
// their initial position along the loop, independently of the skier.
const animal=(slot,offset,pace,path,side,scale=1)=>({slot,offset,pace,path,side,scale,rider:false})
export const routes=[
  [
    animal('husky',0,15.3,[[4,2.8],[28,3.45],[50,4.5],[63.5,4.64],[71,11.6],[90,15]],-1),
    glide('skis',0,.69,[[10,-4],[24,-2.95],[46,-5.5],[62,-3.85],[88,-10],[124,-13]]),
    glide('board',0,.74,[[26,9.9],[45,12.2],[66,17.9],[92,19.5],[107,18.7],[129,15.4],[152,18]]),
    animal('shepherd',6.55,7.8,[[147,-2.4],[155,-3.8],[170,-10.5],[184,-17]],-1),
    glide('board',153,.63,[[211,-14],[231,-15.5],[252,-8.55],[266,-4.86],[288,-4.5],[317,-8],[338,-14]]),
    animal('husky',14.9,8.2,[[347,12.8],[360,13.3],[377,17],[387,15.5]],-1),
    glide('skis',384,.59,[[439,-2.1],[456,-3.6],[470,-4.85],[487,-6.25],[506,-5.16],[523,-5.6],[549,7.4],[573,15.5],[611,16]]),
    glide('board',545,.6,[[598,5.1],[619,8.9],[639,11],[659,.65],[683,-12],[701,-18],[733,-17]]),
    animal('shepherd',31,7.3,[[714,-11.7],[725,-10.7],[742,-13.7],[755,-17]],1),
    animal('husky',0,2.3,[[842,3.1],[849,4.55]],-1)
  ],[
    glide('skis',0,.72,[[9,3.3],[26,1.1],[46,5.9],[72,8],[94,15],[112,18]]),
    // The jump companion follows a separate straight lane across the lip.
    glide('board',0,.71,[[51,-9.7],[66,-11.1],[95,-4.9],[121,-3.8],[144,-1.35],[209,-1.35],[232,-6],[266,-12]],144),
    animal('shepherd',10,8.4,[[237,13.5],[254,16.8],[274,18.6]],-1),
    glide('skis',234,.66,[[286,10.2],[301,9.6],[319,4.7],[340,-8],[364,-18.4],[385,-19.4]]),
    glide('board',341,.7,[[363,0],[376,-.55],[465,-.55],[484,1.4],[506,-2.3],[531,-5]],388),
    animal('husky',23.3,8,[[538,12.9],[553,14.6],[571,17],[589,17.5]],-1),
    glide('skis',578,.67,[[608,-2.4],[633,-6.45],[656,-5.1],[720,-5.1],[749,-10],[786,-15.6]],656),
    glide('board',689,.62,[[749,-5.7],[775,-8.4],[794,-10.9],[821,-15.2],[837,-16.2],[865,-19]]),
    animal('shepherd',0,2.2,[[903,-3.7],[911,-5.3]],1)
  ],[
    animal('stag',0,9.65,[[6.9,-5.26],[17,-6.78],[32,-11.83],[46,-18.8]],1,1.06),
    animal('fawn',0.16,9.25,[[12.3,-1.66],[23,-2.41],[32,-4.56],[39,-7.75],[47,-12.4]],1,.77),
    glide('skis',0,.65,[[16,6.4],[33,3.7],[52,4.8],[74,9.7],[94,14],[123,18]]),
    animal('shepherd',6.45,8,[[161,11.2],[171,12.7],[190,16.55],[213,18]],-1),
    glide('board',144,.61,[[197,-8.7],[222,-10],[249,-16.7],[270,-17.7],[285,-14.4],[308,-6.2],[329,-7]]),
    animal('stag',14.7,8.8,[[334,14],[349,15.14],[354,15.46]],-1),
    animal('fawn',15,7.9,[[340,18.9],[352,19.46],[363,21.3]],-1,.75),
    {...animal('stag',19.7,8.6,[[443,-16],[457,-16.3],[468,-19.8],[477,-20.9]],1),rig:'westStag'},
    glide('skis',446,.65,[[494,-9.8],[517,-6],[538,8.4],[549,8.2],[572,4],[593,-6.35],[621,-7.9]]),
    glide('board',606,.62,[[670,1.5],[689,10],[707,12.2],[731,16.6],[755,16.45],[782,15.5]]),
    animal('stag',39,8.4,[[864,-4.55],[883,-2.1],[905,-9.2],[917,-14.5]],1,1.05),
    animal('fawn',39.5,7.9,[[871,-7.45],[889,-8.9],[905,-14.5],[923,-19.65]],1,.72),
    animal('shepherd',0,2.4,[[962.5,3.4],[970,4.8]],-1)
  ]
]
export const isDeer=slot=>slot==='stag'||slot==='fawn'
export const strideLength=slot=>isDeer(slot)?3.65:2.84
// Shared between leg IK, prints and the airborne snow particles. The pairs of
// front and hind feet do not strike simultaneously at galloping speed.
export const feet=[true,false].flatMap(front=>[-1,1].map(side=>({
  front,side,offset:(front?.05:.55)+(side>0?.15:0)
})))
export function footfall(cycle,slot){
  // Move back at ground speed in stance, then lift with equal velocity at both ends.
  const u=cycle-Math.floor(cycle),stance=isDeer(slot)?.224:.222
  const s=Math.max(0,(u-stance)/(1-stance))
  const length=strideLength(slot),z=length*(u-stance*.5-s*s*(3-2*s))
  // Shorten the far reach of the swinging leg. Start at full stance extension
  // with unit derivative, so planted paws and the track stamps agree exactly.
  const limit=length*stance*.5,gap=Math.max(0,Math.abs(z)-limit),radius=length*.03
  return {z:z+Math.sign(z)*(radius*Math.tanh(gap/radius)-gap),lift:Math.sin(Math.PI*s)**2}
}
function steps(a,d,travel,slope,time){
  const before=a.phase
  a.phase+=travel/(strideLength(d.slot)*d.scale*a.moving)
  const deer=isDeer(d.slot)
  for(const {front,side,offset} of feet){
    if(Math.floor(before+offset)===Math.floor(a.phase+offset))continue
    const dx=side*(deer?.164:.112)*d.scale
    const z=footfall(a.phase+offset,d.slot).z*a.moving
    const dz=((front?-1:1)*(deer?.43:.285)+(front?-.024:.048)+z)*d.scale
    const sin=Math.sin(a.yaw),cos=Math.cos(a.yaw)
    a.marks.push({x:a.x+dx*cos-dz*sin,s:a.s-(dz*cos+dx*sin)*Math.cos(slope),side,time})
    if(a.marks.length>18)a.marks.shift()
  }
}
function pathX(def,s){
  const last=def.path[def.path.length-1]
  return s>=last[0]?last[1]:lineAt(s,def.path)
}
// Sample the actual sloping track, not just its horizontal projection. Slow
// down through the two rounded ends, then run along the straights. Cache the
// timetable once per course. A late arrival sees the return journey too.
const circuits=new WeakMap()
function circuit(map,d){
  if(circuits.has(d))return circuits.get(d)
  const lo=d.path[0][0],hi=d.path[d.path.length-1][0],radius=.71*d.scale,arc=radius*Math.PI
  const span=hi-lo-2*radius,half=span+arc,points=[]
  const count=Math.ceil(half*2/.095)
  let duration=0
  for(let i=0;i<=count;i++){
    const along=i/count*half*2
    const reverse=along>=half
    const u=(reverse?along-half:along)-arc*.5
    const angle=Math.min(0,u)/radius+Math.max(0,u-span)/radius
    const v=Math.max(0,Math.min(u,span))+Math.sin(angle)*radius
    const s=reverse?hi-radius-v:lo+radius+v
    const x=pathX(d,s)+Math.cos(angle)*radius*d.side*(reverse?-1:1)
    const y=ground(map,s)
    const corner=d.offset===0?2.71:1.95
    const pace=mix(Math.min(d.pace,corner),d.pace*(reverse?.68:1),smooth(Math.min(u,span-u)/(d.offset===0?1.62:2.7)))
    if(i){
      const before=points[points.length-1]
      duration+=Math.hypot(s-before.s,x-before.x,y-before.y)/pace
    }
    points.push({x,s,y,at:duration})
  }
  const timetable={duration,points}
  circuits.set(d,timetable)
  return timetable
}
function locationAt({duration,points},t){
  t=(t%duration+duration)%duration
  let lo=0,hi=points.length-1
  while(hi>lo+1){
    const mid=(hi+lo)>>1
    if(points[mid].at>t)hi=mid
    else lo=mid
  }
  const a=points[lo],b=points[hi],f=(t-a.at)/(b.at-a.at)
  return {x:mix(a.x,b.x,f),s:mix(a.s,b.s,f)}
}
export function animalAt(map,d,time){
  const loop=circuit(map,d),t=time-d.offset
  const p=locationAt(loop,t),a=locationAt(loop,t-.08),b=locationAt(loop,t+.08)
  const slope=incline(map,p.s)
  return {...p,y:ground(map,p.s),yaw:Math.atan2((b.x-a.x)*Math.cos(slope),b.s-a.s)}
}
export function createVisitors(map){
  return routes[map.id].map((def,i)=>{
    const [s,x]=def.path[0]
    const start=def.rider?{s,x,y:ground(map,s),yaw:0}:animalAt(map,def,0)
    return {...start,vs:0,lean:0,pace:0,distance:0,moving:0,phase:i*.56,age:0,air:null,landed:-10,retired:false,marks:[]}
  })
}
// Animal circuits stay on their original timetable. Only guide the skier
// around an animal if both are at snow level and the tips would meet it.
export function passingClearance(r,x0,dt){
  if(r.deflection)return
  for(const [i,d] of routes[r.map.id].entries()){
    const a=r.visitors[i]
    if(Math.abs(a.s-r.s)>4.6||Math.abs(a.x-r.x)>2.4||a.retired)continue
    if(d.rider){
      // When pinned against a net, both skiers must share the lateral
      // impulse. Never force the outside skier through the safety mesh.
      const side=Math.sign(r.x)
      if(Math.abs(r.x)>19.7&&a.passSide===side&&Math.abs(a.y-r.y)<2.8){
        const gap=1.48*smooth((4.6-Math.abs(a.s-r.s))/2.5)
        const wall=21.29-gap
        if(Math.abs(r.x)>wall){
          r.x=side*Math.max(wall,Math.abs(x0)-.19)
          if(!r.air)r.yaw=-side*.16
        }
      }
      continue
    }
    const b=animalAt(r.map,d,r.time+dt)
    const ds=b.s-r.s
    const deer=isDeer(d.slot)
    const reach=deer?4.1:r.air?3.86:2.5
    const top=deer?2.4*d.scale:1.54
    const width=1.22*smooth((reach-Math.abs(ds))/(reach-1.12))*smooth((top+.38-r.lift)/.56)
    if(Math.abs(r.x-b.x)>=width)continue
    const side=Math.sign(x0-a.x)||Math.sign(-a.x)||1
    const correction=b.x+side*width-r.x
    r.x+=Math.min(15*dt,Math.max(-15*dt,correction))
    if(r.air)continue
    r.yaw=side*Math.max(.08,r.yaw*side)
    r.lean=mix(r.lean,side*.38,.18)
  }
}

// Drift into a passing lane while there is room. In the last two metres
// enforce a side constraint so two riders cannot exchange places in a tick.
function pass(r,a,d,base,oldX,dt){
  const ds=a.s-r.s,dx=oldX-r.x
  const lift=a.y-ground(r.map,a.s)
  const vertical=Math.abs(lift-r.lift)
  const width=1.13+.18*Math.abs(r.lean)+.11*Math.abs(a.lean)
  const factor=smooth((3.85-Math.abs(ds))/1.92)*smooth((2.12-vertical)/.66)
  const approach=smooth((6.7-Math.abs(ds))/3.4)*smooth((2-vertical)/.78)
  const side=a.passSide||(Math.abs(r.x)>19.55&&Math.abs(ds)>4.65?-Math.sign(r.x):Math.sign(dx))||Math.sign(-r.vx)||1
  const lane=side*(base-r.x)
  const target=approach*Math.min(1.4,Math.max(0,width+.32-lane))*side
  const max=dt*(a.air?2.3:4.8)
  let shift=(a.bias||0)
  shift+=Math.min(max,Math.max(-max,(target-shift)*Math.min(1,dt*10)))
  const near=side*(base+shift-r.x)
  if(factor>.06&&Math.abs(dx)<2.6&&!a.passSide)a.passSide=side
  if(!factor||Math.abs(dx)>3)a.passSide=0
  if(factor>0&&near<factor*width){
    shift+=side*(factor*width-near)
    if(factor>.38&&(a.bumpAt==null||r.time-a.bumpAt>1.15)){
      a.bumpAt=r.time
      touch(r,{source:'rider',s:(r.s+a.s)*.5,x:r.x+side*.53,side:-side,at:r.time,
        height:.22+Math.min(lift,r.lift),velocity:r.speed})
    }
  }
  a.x=Math.min(21.29,Math.max(-21.29,base+shift))
  a.bias=a.x-base
  // Let the skier turn into the slide and follow it back to the course.
  return Math.atan2(a.bias-(a.lastBias||0),Math.max(.16,a.vs*dt))
}
export function advanceVisitors(r,ds,dt){
  const defs=routes[r.map.id]
  for(let i=0;i<defs.length;i++){
    const d=defs[i],a=r.visitors[i],end=d.path[d.path.length-1][0]
    if(a.retired)continue
    const before=a.s,oldX=a.x
    if(!d.rider){
      const p=animalAt(r.map,d,r.time)
      const travel=Math.hypot(p.s-before,p.x-oldX,p.y-a.y)
      Object.assign(a,p,{age:r.time,pace:travel/dt,vs:(p.s-before)/dt})
      a.distance+=travel
      a.moving=.42+.58*smooth((a.pace-1.65)/4.3)
      steps(a,d,travel,incline(r.map,a.s),r.time)
      continue
    }
    if(r.s<d.trigger)continue
    a.age+=dt
    // Nearby skiers adjust to traffic. A committed jump instead keeps its takeoff velocity.
    const target=a.s>=end?Math.max(2.5,r.vs*.38):d.lip&&Math.abs(d.lip-a.s)<22?Math.min(24,Math.max(15.5,r.vs*.92)):
      Math.max(2.5,Math.min(20,ds/dt*d.pace))
    a.vs=a.air?a.air.vs:a.vs?mix(a.vs,target,1-Math.exp(-4.8*dt)):target
    a.s+=a.vs*dt
    const base=pathX(d,a.s)
    const slope=incline(r.map,a.s)
    const fall=ground(r.map,a.s)
    a.x=base+(a.bias||0)
    if(d.lip&&before<d.lip&&a.s>=d.lip){
      const lip=r.map.jumps.find(j=>j.s===d.lip)
      a.air=launchArc({map:r.map,vs:a.vs,s:a.s,x:a.x,vx:0},lip,r.time-(a.s-d.lip)/a.vs)
    }
    if(a.air&&r.time-a.air.start>=a.air.duration){a.air=null;a.landed=r.time}
    a.y=a.air?Math.max(fall,heightAt(a.air,r.time-a.air.start)):fall
    const deflection=pass(r,a,d,base,oldX,dt)
    a.lastBias=a.bias
    const travel=Math.hypot(a.s-before,a.x-oldX,(a.s-before)*Math.tan(slope))
    const heading=.56*deflection+Math.atan2((pathX(d,a.s+.65)-pathX(d,a.s-.65))*Math.cos(slope),1.3)
    a.distance+=travel
    a.pace=travel/dt
    const turn=(heading-a.yaw)/dt
    a.lean=mix(a.lean,Math.tanh(turn*.69+heading*.6),1-Math.exp(-7*dt))
    a.yaw=heading
    const prev=a.marks[a.marks.length-1]
    if(!prev||a.distance-prev.distance>.45||prev.air!==!!a.air){
      const board=d.slot==='board',width=board?.135:.18
      const tails=[-width,width].map(u=>({x:a.x+u*Math.cos(a.yaw)-.82*Math.sin(a.yaw),
        z:-a.s+u*Math.sin(a.yaw)+.82*Math.cos(a.yaw)}))
      a.marks.push({x:a.x,s:a.s,yaw:a.yaw,distance:a.distance,air:!!a.air,at:r.time,
        tails,cuts:[-width,width],vx:(a.x-oldX)/dt,vs:a.vs,speed:a.pace,lean:a.lean,brake:0,tint:0,
        impact:saturate(1-(r.time-a.landed)/.21)})
      if(a.marks.length>34)a.marks.shift()
    }
    // A slower player may reach a route end alongside a companion. Let the
    // companion coast into the runout until the camera has passed, too.
    if(a.s<r.s-13)a.retired=true
  }
}
export function presence(r,i){
  const d=routes[r.map.id][i],a=r.visitors[i]
  if(a.retired)return 0
  const lead=a.s-r.s
  // Animals are opaque. Only clip behind the camera or far inside the fog.
  if(!d.rider)return lead< -20||lead>260?0:1
  if(lead< -12||lead>86)return 0
  const range=smooth((86-lead)/29)*smooth((lead+12)/2)
  return range*(d.trigger?smooth(a.age/.54):1)
}
