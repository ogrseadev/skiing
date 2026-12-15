import {postFlex} from './contact.mjs'
import * as T from 'three'
import {active,clamp,floorY,pitch} from './race.mjs'
import {group,mesh,box,plane,texture,ball} from './primitives.mjs'
import {objectX} from './adventure.mjs'
import {flare} from './landmarks.mjs'

function emblem(kind){
  return texture(160,160,c=>{
    c.translate(80,80)
    c.fillStyle='#fff';c.strokeStyle='#fff';c.lineCap='round';c.lineJoin='round'
    if(kind==='feather'){
      c.rotate(.55)
      c.beginPath();c.moveTo(0,-57);c.quadraticCurveTo(39,-46,26,0)
      for(const [x,y] of [[7,11],[22,10],[15,25],[0,40],[-16,29],[-24,9],[-9,15],[-29,-5]])c.lineTo(x,y)
      c.quadraticCurveTo(-32,-38,0,-57);c.fill()
      c.fillRect(-3,34,6,24);c.clearRect(-3,-28,6,62)
    }else if(kind==='wind'){
      c.lineWidth=12
      for(const [x,y,d] of [[17,-17,-1],[41,3,-1],[9,25,1]]){
        c.beginPath();c.moveTo(-50+Math.abs(y),y);c.lineTo(x,y)
        c.arc(x,y+d*12,12,-d*Math.PI/2,d*Math.PI,d<0);c.stroke()
      }
    }else{
      c.lineWidth=9
      for(const d of [-1,1]){
        c.beginPath();c.moveTo(-34,d*45);c.lineTo(34,d*45);c.stroke()
        c.beginPath();c.moveTo(-27,d*33);c.lineTo(27,d*33);c.lineTo(3,0);c.lineTo(-3,0);c.fill()
      }
    }
  })
}
// These soft snow ridges share the visible footprint and height of the drag zone.
export function jumpLines(world){
  const decal=emblem(active.trials[0].kind)
  const markers=active.trials.map(o=>{
    const base=group(world,o.x,floorY(o.s),-o.s)
    const bank=group(base)
    bank.rotation.x=pitch(o.s)
    const poles=[],powder=group(bank)
    ball(powder,0,-.06,0,3.26,.64,1.05,0xc2e2f5)
    for(const d of [-1,1]){
      const p=group(bank,3*d,0,0)
      poles.push(p)
      box(p,0,.38,0,.13,.89,.13,0x193448)
      box(p,0,.83,0,.16,.42,.16,0xff5318)
      for(let i=-1;i<2;i++){
        box(powder,1.78*i+.27*d,.42,.72,.63,.115,.08,0xff5f18).rotation.z=-d*.48
      }
    }
    const prize=group(base)
    const outer=new T.MeshBasicMaterial({color:o.color})
    const badge=group(prize)
    // A bevelled diamond and a white pictogram stay readable from either side of a turn.
    mesh(badge,new T.CylinderGeometry(1.26,1.38,.18,4),outer).rotation.x=Math.PI/2
    mesh(badge,new T.CylinderGeometry(1.15,1.15,.12,4),new T.MeshBasicMaterial({color:0x0b2544}),0,0,.1).rotation.x=Math.PI/2
    plane(badge,0,0,.171,1.73,1.73,decal)
    flare(prize,0,0,-.19,5.6,o.color)
    for(const d of [-1,1]){
      const shard=mesh(prize,new T.OctahedronGeometry(.185),outer,d*1.49,0,0)
      shard.scale.set(.7,1.7,.7)
    }
    return {base,prize,o,poles,powder}
  })
  return (r,t)=>{
    markers.forEach(({base,prize,o,poles,powder},i)=>{
      for(const p of poles)p.rotation.x=-1.5*postFlex(r,o.s,o.x+p.position.x)
      const plough=Math.abs(r.x-o.x)<3.5&&r.lift<.61
      powder.scale.y=plough?clamp((o.s-r.s-.6)/1.28,.075,1):1
      const dist=o.s-r.s
      base.visible=!r.portrait&&dist<104&&dist> -5
      if(!base.visible)return
      prize.visible=i>=r.attempts.length
      prize.position.set(objectX(o,r.time)-o.x,2.86+Math.sin(t*3.9)*.12,0)
      prize.rotation.y=.3*Math.sin(3*t)
      const near=Math.abs(r.x-objectX(o,r.time))<o.radius+.25&&r.lift>.7
      prize.scale.setScalar(near?clamp(dist/5+.12,.12,1):1)
    })
  }
}

// Translucent, tapered ribbons follow the recent 3D flight path. No screen-space streaks.
export function flightTrails(world){
  const data=new T.BufferAttribute(new Float32Array(36*48),3).setUsage(T.DynamicDrawUsage)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',data)
  const tint=new T.BufferAttribute(new Float32Array(data.count*4),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('color',tint)
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false})
  const tails=mesh(world,geo,mat)
  tails.frustumCulled=false
  const halo=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false})
  const ring=mesh(world,new T.RingGeometry(.9,1,56),halo)
  return r=>{
    const rows=r.track,tip=rows[rows.length-1]
    const color=r.map.trials[0].color
    mat.color.set(color)
    const launch=r.hop||r.flights[r.flights.length-1]
    const phase=launch?(r.time-launch.start)/.44:1
    ring.visible=phase<1
    if(ring.visible){
      const s=launch.lip?.s??launch.s
      ring.position.set(launch.x??launch.arc.x,floorY(s)+.15,-s)
      ring.rotation.x=pitch(s)-Math.PI/2
      ring.scale.setScalar(.42+phase*3.32)
      halo.opacity=.92*(1-phase);halo.color.set(color)
    }
    let n=0
    if(tip&&(r.air||r.time-r.landed<.4)){
      const vertex=(a,d,side)=>{
        const age=(r.time-a.at)/.38
        const point=a.tails[d===1?1:0]
        const w=d*.21*age+side*(1-age)*.059
        const alpha=(1-age)**2*(side===d?.19:.9)
        tint.setXYZW(n,1,1,1,alpha)
        data.setXYZ(n++,point.x+w,point.y+age*.08,point.z)
      }
      for(let i=rows.length-1;i>Math.max(0,rows.length-49);i--){
        const a=rows[i],b=rows[i-1]
        if(r.time-b.at>.38)break
        if(!a.air||!b.air)continue
        for(const d of [-1,1]){
          vertex(a,d,-1);vertex(a,d,1);vertex(b,d,1)
          vertex(a,d,-1);vertex(b,d,1);vertex(b,d,-1)
        }
      }
    }
    tails.visible=n>0
    geo.setDrawRange(0,n)
    if(n){data.needsUpdate=true;tint.needsUpdate=true}
  }
}
