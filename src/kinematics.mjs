import {Vector3,Quaternion,Euler} from 'three'
import {incline} from './surface.mjs'
import {boot} from './stride.mjs'

const rotation=(x,y,z,order='XYZ')=>new Quaternion().setFromEuler(new Euler(x,y,z,order))
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))

// Rotate around the rider's centre, never the tips or a point on the snow.
// The outer frame aligns with the slope. Board, boots, limbs and poles all
// inherit a single orientation and the same offset from the pivot.
export function riderFrame(r,p){
  const {action:a}=p,arc=r.trick?.arc
  const slope=incline(r.map,r.s)
  let tilt=slope
  if(arc){
    const landing=arc.pitchIn+(arc.pitchOut-arc.pitchIn)*ease(a.progress)
    tilt=slope+(landing*(1-.65*a.air)-slope)*ease(r.lift/.68)
    if(!r.hop){
      const launch=Math.atan2(arc.vy-5.6*(r.time-arc.start),arc.vs)
      if(arc.landS-arc.s<7){
        const aligned=ease((a.progress-.26)/.74)
        tilt=launch+(arc.pitchOut-launch)*aligned
      }else tilt=launch+(tilt-launch)*ease((r.s-arc.s-.94)/1.35)
    }
  }
  const base=rotation(tilt,-r.yaw,0)
  const pos=new Vector3(r.x,r.y+.014,-r.s)
  if(!arc)return {pos,q:base}
  const q=base.clone().multiply(rotation(a.flip,a.spin+p.spread*(p.board?1.28:.19),a.bank,'YXZ'))
  const pivot=new Vector3(0,.91-.055*p.tuck,0)
  pos.add(pivot.clone().applyQuaternion(base)).sub(pivot.applyQuaternion(q))
  return {pos,q}
}

export function equipmentFrame(p,side,brake){
  const f=boot(p,side,brake)
  const pos=new Vector3(f.x,f.y,f.z)
  const q=rotation(f.pitch,f.yaw,f.roll,'YXZ')
  if(p.board){
    const deck=boardFrame(p)
    pos.applyQuaternion(deck.q).add(deck.pos)
    q.premultiply(deck.q)
  }
  return {pos,q}
}

export function boardFrame(p){
  const roll=-.51*p.lean+.38*p.spread
  const pos=new Vector3(0,.166*Math.abs(Math.sin(roll)),0)
  return {pos,q:rotation(.17*p.spread+.06*p.tuck,0,roll)}
}

// Sample the actual moving tail anchors for the two airborne ribbons.
export function tailPoints(r,p){
  const root=riderFrame(r,p)
  return [-1,1].map(d=>{
    const f=p.board?boardFrame(p):equipmentFrame(p,d,r.brake)
    return new Vector3(p.board?.15*d:0,.075,.82).applyQuaternion(f.q).add(f.pos)
      .applyQuaternion(root.q).add(root.pos)
  })
}
