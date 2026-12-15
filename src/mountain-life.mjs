import * as T from 'three'
import {group,texture,plane,rng} from './primitives.mjs'
import {combine} from './batch.mjs'
import {routes,presence,isDeer} from './encounters.mjs'
import {ground,incline} from './surface.mjs'
import {powder} from './powder.mjs'
import {wildlife} from './wildlife.mjs'
import {skier} from './skier.mjs'
import {kitFor} from './kit.mjs'

function passingRider(root,board){
  const {pose,root:body,contact}=skier(root)
  const kit=kitFor(board?{rider:1,board:1,color:3,jacket:2}:{rider:2,color:2,jacket:1})
  const shell=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const materials=new Map()
  // Fixed outfits let us merge each rigid attachment once. The animated hip
  // and the deforming limbs remain independent, as do the player's materials.
  function fit(){
    const groups=[]
    body.traverseVisible(o=>{if(o.isGroup&&o.children.filter(m=>m.isMesh).length>1)groups.push(o)})
    for(const g of groups)combine(g,shell)
    body.traverseVisible(o=>{
      if(!o.isMesh)return
      if(!materials.has(o.material))materials.set(o.material,o.material===shell?shell:o.material.clone())
      o.material=materials.get(o.material)
    })
  }
  return (r,a,d,t,alpha)=>{
    const arc=a.air
    const skater={kit,map:r.map,time:r.time,x:a.x,y:a.y,s:a.s,yaw:a.yaw,lean:a.lean,
      speed:a.pace,vs:a.vs,brake:0,crash:-10,drift:-10,dashEnd:0,boost:0,landed:a.landed,
      lift:a.y-ground(r.map,a.s),flights:r.map.jumps.filter(j=>j.s<=a.s),
      trick:arc?{arc,kind:arc.duration>1.5?'spread':'straight',turns:0,flip:0}:null}
    if(a.bumpAt!=null)skater.contactHit={at:a.bumpAt,side:a.passSide||1}
    pose(skater,t,a.age===0)
    if(!materials.size)fit()
    contact.material.opacity*=alpha
    for(const m of materials.values()){
      m.opacity=alpha
      m.transparent=alpha<.999
    }
  }
}
function dynamic(size){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage))
  return g
}
function sprayAndTracks(parent,board){
  const tracks=dynamic(34*4)
  const line=new T.LineSegments(tracks,new T.LineBasicMaterial({color:0x4a6e93,transparent:true,depthWrite:false}))
  const snow=powder(parent,true)
  line.frustumCulled=false
  parent.add(line)
  return (r,a,d,t,alpha)=>{
    const stops=a.marks
    let n=0
    const attr=tracks.attributes.position
    for(let i=1;i<stops.length;i++){
      const x=stops[i-1],y=stops[i]
      if(x.air||y.air)continue
      for(const sign of [-1,1])for(const mark of [x,y]){
        const u=(board?.112:.18)*sign
        const s=mark.s-u*Math.sin(mark.yaw)
        attr.setXYZ(n++,mark.x+u*Math.cos(mark.yaw),ground(r.map,s)+.032,-s)
      }
    }
    tracks.setDrawRange(0,n);attr.needsUpdate=true
    line.material.opacity=.38*alpha
    snow({map:r.map,kit:{board},track:stops},r.time,.68*alpha)
  }
}
function footprints(parent,light,puff){
  function cloud(n,color,size){
    const points=new T.Points(dynamic(n),new T.PointsMaterial({map:puff,size,color,transparent:true,depthWrite:false}))
    points.frustumCulled=false;parent.add(points)
    return points
  }
  const count=light?3:8
  const prints=cloud(18,0x446891,.195),flakes=cloud(18*count,0xffffff,.064)
  const rnd=rng(710)
  const seeds=Array.from({length:count},()=>[rnd(),rnd(),rnd()])
  function update(o,n,opacity){
    o.geometry.setDrawRange(0,n)
    o.geometry.attributes.position.needsUpdate=true
    o.material.opacity=opacity
  }
  return (r,a,d,alpha)=>{
    let i=0,j=0
    for(const mark of a.marks){
      const age=r.time-mark.time
      prints.geometry.attributes.position.setXYZ(i++,mark.x,ground(r.map,mark.s)+.023,-mark.s)
      if(age>.44)continue
      for(const [x,y,z] of seeds){
        const s=mark.s-age*(1.6+z)
        const h=age*(1.19+y-4.905*age)
        if(h<0)continue
        flakes.geometry.attributes.position.setXYZ(j++,mark.x+mark.side*age*(x+.12),ground(r.map,s)+.041+h,-s)
      }
    }
    update(prints,i,.48*alpha);update(flakes,j,.84*alpha)
  }
}
function softSpot(c,base){
  const gr=c.createRadialGradient(32,32,0,32,32,32)
  gr.addColorStop(0,base);gr.addColorStop(1,base+'00')
  c.fillStyle=gr;c.fillRect(0,0,64,64)
}
export function mountainLife(world,light){
  const shade=texture(64,64,c=>softSpot(c,'#193863'))
  const puff=texture(64,64,c=>softSpot(c,'#ffffff'))
  const rigs=new Map()
  for(const {slot,rider,rig=slot} of routes.flat()){
    if(rigs.has(rig))continue
    const root=group(world),model=group(root)
    let draw,fx
    if(rider){
      draw=passingRider(model,slot==='board')
      fx=sprayAndTracks(root,slot==='board')
    }else{
      draw=wildlife(model,slot,light)
      const shadow=plane(root,0,0,0,1.19,1.92,shade)
      const steps=footprints(root,light,puff)
      shadow.material.depthWrite=false
      fx=(r,a,d,t,alpha)=>{
        shadow.scale.setScalar((isDeer(slot)?1.56:1)*d.scale)
        shadow.rotation.set(incline(r.map,a.s)-Math.PI/2,0,-a.yaw)
        shadow.position.set(a.x,a.y+.03,-a.s)
        shadow.material.opacity=.54*alpha
        steps(r,a,d,alpha)
      }
    }
    rigs.set(rig,{root,draw,fx})
  }
  return (r,t,gear)=>{
    for(const rig of rigs.values()){rig.root.visible=false;rig.alpha=0}
    if(gear)return
    const defs=routes[r.map.id]
    for(let i=0;i<defs.length;i++){
      const d=defs[i],a=r.visitors[i],alpha=presence(r,i)
      const rig=rigs.get(d.rig||d.slot)
      if(alpha<=rig.alpha)continue
      Object.assign(rig,{alpha,d,a})
    }
    for(const {root,draw,fx,alpha,a,d} of rigs.values())if(alpha>.012){
      root.visible=true
      draw(r,a,d,t,alpha)
      fx(r,a,d,t,alpha)
    }
  }
}
