import * as T from 'three'
import {group,tube,box,rod,texture,mesh,rng,plane} from './primitives.mjs'
import {active,edge,snow,clamp} from './race.mjs'
import {stormLeft} from './adventure.mjs'

function forestTrail(world){
  const signs=[[93,-1],[233,1],[393,-1],[537,1],[684,-1]].map(([s,d],i)=>{
    const x=d*(edge(d,s)+1.4)
    const p=group(world,x,snow(x,s),-s)
    p.rotation.y=-d*.41
    for(const a of [-1,1])box(p,a*.91,1.08,0,.17,3.12,.16,0x63432e)
    box(p,0,2.29,0,3.82,1.24,.24,0x57351d)
    box(p,0,2.98,0,3.98,.19,.38,0xf7fbff)
    const board=texture(512,160,(c,w,h)=>{
      c.fillStyle='#155047';c.fillRect(0,0,w,h)
      c.lineWidth=6;c.strokeStyle='#fff3d3';c.strokeRect(6,6,w-12,h-12)
      c.font='900 68px Arial';c.fillStyle='#fff3d3';c.textAlign='center'
      c.fillText(['松岭','杉林','中站','雪谷','山脚'][i]+'   '+(840-s)+' m',256,105)
    })
    plane(p,0,2.29,.124,3.78,1.19,board)
    return {s,p}
  })
  const birds=[]
  for(let j=0;j<7;j++){
    const p=group(world)
    const wings=[-1,1].map(d=>{
      const wing=group(p)
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,d*.55,.05,-.08,d*1.09,-.09,.22,d*.57,.03,.19,0,0,.14],3))
      geo.setIndex([0,1,3,3,1,2,3,4,0])
      mesh(wing,geo,new T.MeshBasicMaterial({color:0x263646,side:T.DoubleSide}))
      return wing
    })
    birds.push({p,wings})
  }
  return (t,r)=>{
    for(const {s,p} of signs)p.visible=s>r.s-4&&s<r.s+160
    birds.forEach(({p,wings},i)=>{
      const ds=r.s<347?213:648,dt=t-(r.s<347?7:26)
      p.visible=Math.abs(ds-r.s)<173&&ds>r.s+10
      p.position.set(dt*8-8-(i%2?1:-1)*i*2.6,snow(0,ds)+26+Math.sin(t*.72+i)*1.6,-ds+i*3.25)
      p.rotation.y=-1.34
      wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.16+.38*Math.cos(5.8*t+1.1*i)*Math.max(0,Math.sin(t*.8+i))))
    })
  }
}
function pennants(world){
  const flags=active.jumps.flatMap(({s},i)=>[-1,1].map(d=>{
    const z=s-8,x=d*(edge(d,z)+.76)
    const mast=group(world,x,snow(x,z),-z)
    tube(mast,0,2.89,0,.041,.085,6.47,0x303e53)
    const sock=group(mast,0,5.85,0)
    for(const side of [-1,1])rod(sock,[0,0,0],[.6,.41*side,0],.014,0x53575e)
    for(let j=0;j<6;j++){
      const seg=tube(sock,.86+j*.51,0,0,.43-j*.037,.394-j*.037,.54,j%2?0xfff3d2:0xff5619,18)
      seg.rotation.z=Math.PI/2
    }
    return {s,mast,sock,i}
  }))
  return (t,r)=>{
    for(const {s,mast,sock,i} of flags){
      mast.visible=s-r.s<165&&s-r.s> -10
      sock.rotation.y=.37*Math.cos(t*2+i)-.1
      sock.rotation.z=-.19+.087*Math.sin(t*3+i)
    }
  }
}
function spindrift(world){
  const seed=rng(113),points=new Float32Array(360*3),values=Float32Array.from(points,seed)
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(points,3)
  geo.setAttribute('position',pos)
  const cloud=texture(64,64,c=>{
    const gr=c.createRadialGradient(32,32,0,32,32,32)
    gr.addColorStop(0,'#ffffff98');gr.addColorStop(1,'#ffffff00')
    c.fillStyle=gr;c.fillRect(0,0,64,64)
  })
  const mist=new T.Points(geo,new T.PointsMaterial({map:cloud,size:3.6,transparent:true,opacity:.24,depthWrite:false}))
  mist.frustumCulled=false;world.add(mist)
  return (t,r)=>{
    const danger=clamp(1-stormLeft(r)/24,0,1)
    mist.material.opacity=.18+danger*.18
    for(let i=0;i<points.length;i+=3){
      const s=values[i]*144-Math.floor((values[i]*144-r.s+9)/144)*144
      const d=i%2?-1:1,age=(t*.295+values[i+2])%1
      const x=d*(edge(d,s)+5-age*age*19)
      points.set([x,snow(x,s)+.26+values[i+1]*1.48,-s],i)
    }
    pos.needsUpdate=true
  }
}
export const details=world=>[forestTrail,pennants,spindrift][active.id](world)
