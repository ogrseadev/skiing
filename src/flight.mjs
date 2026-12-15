// A single world-space trajectory feeds the collision checks and the pose timeline.
import {ground,incline} from './surface.mjs'

const gravity=9.81
export const nominal=2*5.55/gravity
export const heightAt=(arc,t)=>arc.y+arc.vy*t-.5*gravity*t*t
export const clearance=(map,arc,t)=>heightAt(arc,t)-ground(map,arc.s+arc.vs*t)

// Aim for a consistent clearance at mid-jump. Only the takeoff impulse can adapt
// to the slope. Gravity and horizontal velocity are fixed after leaving the snow.
function jumpVelocity(r){
  const {map,s,vs,y}=r
  const through=(t,h)=>(ground(map,s+vs*t)+h-y)/t+.5*gravity*t
  const tangent=vs*Math.tan(incline(map,s))
  const impulse=Math.min(7.25,Math.max(4,through(nominal*.5,1.57)-tangent))
  const lip=map.jumps[r.flights.length]
  const boundary=(lip?lip.s-21:map.finish)-s
  return Math.min(tangent+impulse,through(Math.min(1.95,(boundary-.35)/vs),0))
}

export function launchArc(r,lip=null,start=r.time){
  const s=lip?lip.s:r.s
  const arc={start,s,x:r.x-r.vx*(r.s-s)/r.vs,y:ground(r.map,s),
    vs:r.vs,vy:lip?r.vs*Math.tan(incline(r.map,s)):jumpVelocity(r)}
  // Find the first intersection, including landings on the back of a slow ramp.
  let hi=1/60
  while(hi<8&&clearance(r.map,arc,hi)>0)hi+=1/60
  let lo=hi-1/60
  for(let i=0;i<18;i++){
    const t=(lo+hi)/2
    if(clearance(r.map,arc,t)>0)lo=t
    else hi=t
  }
  arc.duration=hi
  arc.landS=s+arc.vs*hi
  arc.pitchIn=incline(r.map,s)
  arc.pitchOut=incline(r.map,arc.landS)
  return arc
}

export function advanceArc(r,arc,dt,floor){
  const age=r.time+dt-arc.start
  r.vy=arc.vy-gravity*age
  r.y=heightAt(arc,age)
  r.lift=Math.max(0,r.y-floor)
  if(age+1e-7<arc.duration)return
  // Shed velocity normal to the slope on contact, keeping tangential momentum.
  const vDown=arc.vs*Math.cos(arc.pitchOut)+r.vy*Math.sin(arc.pitchOut)
  const loss=r.crash>=arc.start?.51:r.drift>=arc.start?.82:1
  r.speed=Math.max(5,Math.min(31,Math.hypot(r.vx,vDown)*loss))
  r.vy=0
  r.air=false
  r.landed=r.time+dt
  r.distance=r.s-arc.s
  r.hop=null
}
