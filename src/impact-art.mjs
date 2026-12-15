import * as T from 'three'
import {rng,group,rod,texture} from './primitives.mjs'
import {ground} from './surface.mjs'
import {combine} from './batch.mjs'
import {ballRadius} from './contact.mjs'

const clamp=x=>Math.max(0,Math.min(1,x))
const rand=rng(2738)
const scatter=Array.from({length:108},()=>Array.from({length:8},rand))
const surface=(r,s)=>ground(r.map,s)
const halfLog=(world,d)=>{
  const g=group(world)
  // Local X is the length fraction, the fractured face is at the origin.
  const band=(u,v,w,c)=>rod(g,[d*u,0,0],[d*v,0,0],w,c)
  band(0,1,.49,0x6d341c)
  band(-.003,.012,.461,0xe7ac69)
  band(-.006,.014,.299,0xbf7c48)
  band(-.008,.01,.23,0xe2a668)
  band(.62,.83,.509,0xeb541a)
  band(.69,.755,.515,0xfff6de)
  band(.99,1.01,.43,0xe39b55)
  rod(g,[d*.06,.26,0],[d*.94,.26,0],.28,0xeff8ff)
  combine(g)
  return g
}

// Fragments are sampled from contact time in world space. Camera, pause,
// refresh rate and heading changes never drag a burst along with the player.
export function impactArt(world,light){
  const halves=[-1,1].map(d=>halfLog(world,d))
  const snow=new T.MeshStandardMaterial({roughness:.8,flatShading:true})
  const crust=new T.IcosahedronGeometry(1,1)
  const p=crust.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const rough=1+.12*Math.cos(9*x+4*y)+.14*Math.sin(7*z-2*x)
    p.setXYZ(i,rough*x,rough*y,rough*z)
  }
  crust.computeVertexNormals()
  const solids=new T.InstancedMesh(crust,snow,light?100:200)
  const chips=new T.InstancedMesh(new T.BoxGeometry(),snow,light?36:70)
  const mist=texture(64,64,c=>{
    const gradient=c.createRadialGradient(32,32,0,32,32,32)
    gradient.addColorStop(0,'#ffffffed');gradient.addColorStop(.35,'#eff8ff87');gradient.addColorStop(1,'#cdf0ff00')
    c.fillStyle=gradient;c.fillRect(0,0,64,64)
  })
  const vapor=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:mist,transparent:true,depthWrite:false,opacity:.37,side:T.DoubleSide
  }),light?22:42)
  const parts=[solids,chips,vapor],object=new T.Object3D(),color=new T.Color()
  for(const m of parts){
    m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    world.add(m)
  }
  const write=(m,paint)=>{
    if(m.count===m.instanceMatrix.count)return
    object.updateMatrix()
    m.setMatrixAt(m.count,object.matrix)
    if(paint)m.setColorAt(m.count,color.set(paint))
    m.count++
  }
  function split(r,e,t){
    const half=r.map.objects[e.index].width/2
    const cut=Math.max(-half+.35,Math.min(half-.35,e.px-e.x))
    for(const [i,d] of [-1,1].entries()){
      const o=halves[i],length=half-d*cut
      const s=e.s+t*(2.45+i*.38)
      const lift=Math.max(0,t*(2.41+i*.55-4.905*t))
      o.visible=true
      o.position.set(e.x+cut+d*t*(4.9+i*.6),surface(r,s)+.5+lift,-s)
      o.scale.set(length,1,1)
      o.rotation.set(e.slope+t*3,d*.59*Math.sin(3.1*t),d*.3*lift)
    }
  }
  function burst(r,e,t){
    const ball=e.source==='ball',wood=e.source==='log',stone=e.source==='rock'
    const x=stone?e.px:e.x,at=stone?e.s-1.14:e.s
    const power=e.kind==='smash'?1.4:e.kind==='block'?1.18:1
    const amount=ball?104:wood?77:stone?51:e.source==='rider'?40:26
    const n=light?Math.ceil(amount*.63):amount
    if(wood&&t<.78)split(r,e,t)
    for(let j=0;j<n;j++){
      const [a,b,c,h,f,v,u,q]=scatter[j]
      const d=j%2?1:-1
      const splinter=wood&&j%3===0,large=ball&&j%4===0
      const life=.38+.47*f
      if(t>=life)continue
      const fade=clamp((life-t)*4)
      const radial=ball?Math.sqrt(1-(2*v-1)**2)*ballRadius:0
      const start=ball?radial*Math.cos(a*6.28):wood?(e.px-e.x)*.75+(a-.5)*1.58:(a-.5)*.32
      const sign=ball?Math.sign(start):d
      const spread=ball||wood?1:stone?.78:.5
      const vx=(sign*(1.85+5*c)*power+.7*e.side)*spread
      const skid=Math.min(6.8,e.velocity*.31)
      const vs=(skid*(.56+u)+(b-.5)*7)*spread
      const s=at+(ball?radial*Math.sin(a*6.28)*.74:0)+vs*t
      const z=surface(r,s)
      const y=(ball?2.73*v+.07:wood?.52:stone?.57:e.height)+
        (1.4+4.8*h)*spread*t-5.72*t*t
      const size=(large?.13+q*.213:stone&&j%5===0?.068+.08*q:.022+q*q*.066)*fade
      if(y<0&&!large)continue
      object.position.set(x+start+vx*t,z+Math.max(size,y),-s)
      object.rotation.set(q*5+7*t*d,a*6+t*(3+10*f),c*6-11*t)
      if(splinter){
        object.scale.set(size,4.9*size,1.37*size)
        write(chips,b>.52?0xb76c37:0xe8ac6a)
      }else{
        object.scale.set(size*(.79+a),size*.8,size)
        write(solids,stone&&j%5===0?0x798da6:e.kind==='block'&&b<.3?0x75edff:b<.42?0xc0ddf5:0xffffff)
      }
      if(j%5===1){
        const radius=(ball?1.65:wood?1.13:.72)*(.48+q+1.9*t)*fade
        object.rotation.set(0,0,q*6+t)
        object.position.set(x+start*.65+vx*t*.74,z+Math.max(.14,y*.61),-s)
        object.scale.set(radius*1.4,radius,1)
        write(vapor)
      }
    }
  }
  return r=>{
    for(const m of parts)m.count=0
    for(const o of halves)o.visible=false
    if(!r.portrait)for(const list of [r.events,r.touches]){
      for(let i=list.length-1;i>=0;i--){
        const e=list[i],age=r.time-e.at
        if(age>.86)break
        if(e.velocity!=null&&age>=0)burst(r,e,age)
      }
    }
    for(const m of parts){
      m.visible=m.count>0
      if(m.visible){
        m.instanceMatrix.needsUpdate=true
        if(m.instanceColor)m.instanceColor.needsUpdate=true
      }
    }
  }
}
