import {ground,incline} from './surface.mjs'

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const mix=(a,b,u)=>a+(b-a)*u
const smooth=n=>clamp(n,0,1)**2*(3-2*clamp(n,0,1))
export const netX=21.96
export function netted(side,s,finish){
  return s>finish-72||(side<0?(s>192&&s<295)||(s>442&&s<543)||(s>668&&s<734):(s>303&&s<423)||(s>557&&s<661))
}
export const ballRadius=1.58
export const ballHeight=1.48
export const logRadius=.55

// Sweep a point against a box with rounded corners. On each interval the
// squared distance to the box is quadratic, including oblique grazing hits.
function sweep(from,to,half,radius){
  const d=to.map((n,i)=>n-from[i]),cuts=[0,1]
  for(let j=0;j<3;j++)if(d[j])for(const edge of [-half[j],half[j]]){
    const t=(edge-from[j])/d[j]
    if(t>0&&t<1)cuts.push(t)
  }
  cuts.sort((a,b)=>a-b)
  for(let k=1;k<cuts.length;k++){
    const lo=cuts[k-1],hi=cuts[k]
    if(hi===lo)continue
    let A=0,B=0,C=-radius*radius
    for(let i=0;i<3;i++){
      const test=from[i]+(lo+hi)*.5*d[i]
      if(Math.abs(test)<=half[i])continue
      const x=from[i]-Math.sign(test)*half[i]
      A+=d[i]**2;B+=x*d[i];C+=x*x
    }
    if((A*lo+2*B)*lo+C<=1e-8)return lo
    const disc=B*B-A*C
    if(!A||disc<0)continue
    const t=(-B-Math.sqrt(disc))/A
    if(t>=lo-1e-8&&t<=hi+1e-8)return clamp(t,lo,hi)
  }
  return null
}

// The torso capsule, boots and moving hazard are all in the local slope
// frame. The ball only moves a fraction of a millimetre off its chord at 60 Hz.
export function firstContact(r,o,x0,s0,lift0,xStart,xEnd){
  const angle=incline(r.map,o.s),sin=Math.sin(angle),cos=Math.cos(angle)
  const ball=o.kind==='ball',log=o.kind==='log'
  const h=ball?ballHeight:log?.46:o.height*.5
  const half=[ball?0:o.width/2,ball||log?0:h,ball||log?0:1.25]
  const radius=ball?ballRadius:log?logRadius:0
  // A narrow lower capsule covers ski tips ahead of the boots. It clears
  // the top of a log on a well-timed jump, even if the torso is still nearby.
  let fraction=null
  for(const [y,rx,ry,rz] of [[.94,.46,.47,.13],[.23,.23,0,.79]]){
    const point=(x,s,lift,bx)=>[x-bx,lift*cos+y-h,(s-o.s)/cos+lift*sin]
    const f=sweep(point(x0,s0,lift0,xStart),point(r.x,r.s,r.lift,xEnd),
      [half[0]+(ry?0:.14),half[1]+ry,half[2]+rz],radius+rx)
    if(f!==null&&(fraction===null||f<fraction))fraction=f
  }
  if(fraction===null)return null
  const x=mix(xStart,xEnd,fraction),px=mix(x0,r.x,fraction)
  const side=Math.sign(px-x)||Math.sign(r.vx)||Math.sign(-x)||1
  return {fraction,x,s:o.s,px,side,height:h,slope:angle,velocity:r.speed}
}

// A solid outcrop arrests the inward component. Carry the skier to the
// nearest shoulder along its face, then prevent steering back into it.
export function startDeflection(r,o,e,s0,lift0){
  const depth=2.28*Math.cos(e.slope),front=o.s-depth
  r.loadAt=null
  const fromAbove=s0>front+.05&&lift0*Math.cos(e.slope)>=1.88
  r.deflection={x:o.x,side:e.side,front,end:o.s+depth,width:o.width*.5+.68,
    s:o.s,top:fromAbove?2.06/Math.cos(e.slope):0,at:e.at,
    slide:!fromAbove}
  if(r.air&&!fromAbove){
    // Stop a low failed jump at the face, not in the middle of the rock.
    r.deflection.drop=r.lift
    r.speed=Math.max(5,Math.min(31,r.speed))
    r.air=false;r.hop=null;r.landed=e.at;r.vy=0
    r.lift=0
  }
}

export function deflect(r,prevS,dt){
  const wall=r.deflection
  if(!wall)return
  const {x,side,width,front,end,top,at}=wall
  const age=Math.max(0,r.time+dt-at)
  if(top){
    // A glancing landing on the snowy cap rides over the crown and settles
    // down the back. Preserve any clearance already provided by the jump.
    const floor=top*(1-smooth((r.s-end)/6))
    r.lift=Math.max(r.lift,floor)
    r.y=ground(r.map,r.s)+r.lift
    if(r.s>end+6)r.deflection=null
    return
  }
  if(wall.slide){
    const travel=clamp(.73*r.speed,7.6,14)*Math.min(dt,age)
    const u=(r.x-x)*side
    if(u<width){
      r.x=x+side*Math.min(width,u+travel)
      r.s=Math.max(prevS,front)
      r.yaw=side*Math.max(.46,side*r.yaw)
      r.lean=mix(r.lean,side*.78,.28)
    }
    if((r.x-x)*side>=width-1e-6)wall.slide=false
  }else if((r.x-x)*side<width){
    r.x=x+width*side
    r.yaw=side*Math.max(.07,side*r.yaw)
  }
  if(wall.drop)r.lift=wall.drop*(1-smooth(age/.31))
  r.y=ground(r.map,r.s)+r.lift
  if(r.s>end&&(!wall.drop||age>.31))r.deflection=null
}

// Contacts without a score penalty have their own channel. They do not
// overwrite pickup messages, trigger damage or spend a shield.
export function touch(r,event){
  r.touches.push(event)
  if(r.touches.length>16)r.touches.shift()
}
export function postKey(s,x){return s+'/'+x}
export function postFlex(r,s,x){
  const key=postKey(s,x),e=r.touches.find(v=>v.key===key)
  if(!e)return 0
  const u=clamp((r.s-s+1.16)/1.14,0,1),age=Math.max(0,r.time-e.at)
  return smooth(Math.max(u,Math.min(.63,age*6)))*(1-smooth((r.s-s-4.4)/2.45))
}
export function flagContact(r,x0,s0,lift0,dt){
  const post=(s,x,outer,height)=>{
    if(s<s0-1.05||s>r.s+1.16)return
    const key=postKey(s,x)
    if(r.touches.some(v=>v.key===key))return
    const mid=(x+outer)/2,half=Math.abs(outer-x)/2
    // The fabric and its two supporting poles fold as a unit.
    const f=sweep([x0-mid,s0-s,lift0],[r.x-mid,r.s-s,r.lift],[half+.07,.69,height-.47],.47)
    if(f===null)return
    const px=mix(x0,r.x,f)
    touch(r,{source:'post',at:r.time+f*dt,x:Math.abs(px-x)<Math.abs(px-outer)?x:outer,
      side:Math.sign(px-mid)||1,s,key,height:.26,velocity:r.speed})
  }
  for(const [s,x,width] of r.map.gates){
    if(s>r.s+1.16)break
    if(s<s0-1.05)continue
    for(const d of [-1,1])post(s,x+d*width/2,x+d*(width/2+1.95),3.27)
  }
  for(const lip of r.map.jumps)for(const d of [-1,1])for(const ds of [-19,-1]){
    post(lip.s+ds,lip.x+d*4.42,lip.x+d*5.35,2.75)
  }
  for(const o of r.map.trials)for(const d of [-1,1])post(o.s,o.x+d*3,o.x+d*3,1.06)
}

export function guardNet(r,dt){
  const side=Math.sign(r.x),limit=netX-.71
  if(Math.abs(r.x)<=limit)return
  // The outside bank narrows to the same safe clearance as the net.
  r.x=side*limit
  if(r.lift>1.41)return
  const section=Math.floor((r.s+4)/6)*6-4
  const next=section+6
  if(!netted(side,section,r.map.finish)&&!(next-r.s<1.1&&netted(side,next,r.map.finish)))return
  r.yaw=-side*.27;r.vx=-side*Math.abs(r.vx)*.4
  r.edge=-side*.39
  if(r.touches.some(v=>v.source==='net'&&r.time-v.at<.65))return
  r.speed=Math.max(5,r.speed*.91)
  touch(r,{source:'net',at:r.time+dt,x:side*netX,s:r.s,side:-side,height:.48,velocity:r.speed})
}
