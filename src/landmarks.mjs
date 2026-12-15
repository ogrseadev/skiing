import {postFlex} from './contact.mjs'
import * as T from 'three'
import {forkX} from './moments.mjs'
import {active,finish,floorY,pitch,edge,snow} from './race.mjs'
import {box,group,mesh,rod,texture,rng,tube,tris} from './primitives.mjs'

let glow
export function flare(parent,x,y,z,size,color){
  if(!glow)glow=texture(64,64,c=>{
    const gr=c.createRadialGradient(32,32,0,32,32,32)
    gr.addColorStop(0,'#fff');gr.addColorStop(.21,'#ffffff85');gr.addColorStop(1,'#ffffff00')
    c.fillStyle=gr;c.fillRect(0,0,64,64)
  })
  const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,depthWrite:false}))
  sprite.position.set(x,y,z);sprite.scale.setScalar(size);parent.add(sprite)
  return sprite
}
function balloons(world){
  const all=[]
  const colors=[0xc84923,0x157e89,0x932c45]
  for(let k=0;k<10;k++){
    const s=90+k*92,x=(k%2?1:-1)*(35+31*Math.sin(3*k)**2)
    const base=floorY(s)+33+Math.sin(3.8*k)*9
    const a=group(world,x,base,-s)
    const nodes=[[.85,0],[1.35,1],[3,2.9],[4.5,5],[5,7],[4.7,8.65],[3.5,10.2],[1.8,11],[0,11.3]]
    const shape=nodes.map(([x,y])=>new T.Vector2(x,y))
    const geo=new T.LatheGeometry(shape,48)
    const pos=geo.attributes.position,colorsV=[]
    for(let i=0;i<pos.count;i++){
      const band=Math.floor(i/shape.length),j=i%shape.length
      const sun=new T.Color(Math.floor((band+2)/4)%2===0||j===1?0xffefc9:colors[k%3])
      const shrink=band%4===0?.956:1
      pos.setXYZ(i,pos.getX(i)*shrink,pos.getY(i),pos.getZ(i)*shrink)
      colorsV.push(sun.r,sun.g,sun.b)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colorsV,3))
    geo.computeVertexNormals()
    mesh(a,geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
    box(a,0,-1.48,0,1.63,1.09,1.4,0x985934)
    for(const d of [-1,1])rod(a,[d*.72,-1,0],[d*1.3,1.2,0],.052,0x34212a)
    flare(a,0,-.25,0,2.4,0xffae37)
    a.scale.setScalar(.82+.42*Math.sin(k*4)**2)
    all.push({a,s,x,base})
  }
  return (t,r)=>all.forEach(({a,s,x,base})=>{
    a.visible=s>r.s-10&&s<r.s+220
    a.position.y=base+1.5*Math.cos(s+t*.28)
    a.position.x=x+3*Math.cos(t*.17+s)
    a.rotation.y=t*.041
  })
}
function jumps(world){
  const list=active.jumps.map(j=>{
    const ring=group(world,j.x,j.y,-j.target)
    const rim=new T.MeshStandardMaterial({color:0xffad19,emissive:0xd34e00,roughness:.24,metalness:.18})
    mesh(ring,new T.TorusGeometry(3.6,.215,12,64),rim)
    mesh(ring,new T.TorusGeometry(3.31,.054,6,64),new T.MeshBasicMaterial({color:0xfff6b3}))
    const sparks=group(ring)
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6
      const star=mesh(sparks,new T.OctahedronGeometry(k%3===0?.3:.144),new T.MeshBasicMaterial({color:0xffea82}),3.61*Math.cos(a),3.61*Math.sin(a),.23)
      star.rotation.z=a
      if(k%3===0)flare(star,0,0,0,2.1,0xffcc31)
    }
    // Takeoff markings conform to the curved ramp.
    const paint=tris(world)
    const vertex=(dx,ds)=>[j.x+dx,floorY(j.s+ds)+.066,-j.s-ds]
    const poles=[]
    for(const side of [-1,1]){
      for(let i=0;i<20;i++){
        const u=side*4.1, v=side*4.42, a=i-20
        const c=0xf27b14
        paint.tri(vertex(u,a),vertex(u,a+1),vertex(v,a),c)
        paint.tri(vertex(u,a+1),vertex(v,a+1),vertex(v,a),c)
      }
      for(const z of [-14,-9,-4]){
        const a=vertex(side*2.75,z-1.24),b=vertex(0,z+1),c=vertex(0,z-.25),d=vertex(side*2.75,z-2.49)
        paint.tri(a,b,c,0xff9020);paint.tri(a,c,d,0xff9020)
      }
      for(const d of [-19,-1]){
        const p=group(world,j.x+side*4.42,floorY(j.s+d),-j.s-d)
        poles.push(p)
        tube(p,0,1.34,0,.052,.08,2.94,0xf57220)
        box(p,side*.45,2.07,0,.93,1.26,.06,0xf68613)
        box(p,side*.45,2.08,.04,.93,.21,.05,0xfff1cc)
      }
    }
    paint.bake()
    return {j,ring,sparks,rim,poles}
  })
  const drift=balloons(world)
  return (t,r)=>{
    drift(t,r)
    list.forEach(({j,ring,sparks,rim,poles},k)=>{
      for(const p of poles){
        const s=-p.position.z
        p.rotation.x=(pitch(s)-1.5)*postFlex(r,s,p.position.x)
      }
      const f=r.flights[k], age=f?.hit?t-f.cross:0
      ring.visible=r.s<j.target+7&&r.s>j.s-160
      ring.scale.setScalar(1+Math.min(1,age*3.2))
      sparks.rotation.z=t*.66
      rim.emissive.set(f?.hit?0xffd21a:0xb94b00)
    })
  }
}
function canyon(world){
  // Painted double chevrons and line edges follow the actual snow surface.
  const fork=tris(world)
  for(const low of [true,false]){
    const color=low?0x21d9a5:0x2d94fc
    const pt=(s,x)=>[forkX(active,s,low)+x,floorY(s)+.083,-s]
    for(let s=565;s<615;s++){
      if(s%5===0)continue
      const x=low?-.8:.8, b=x+.19
      fork.tri(pt(s,x),pt(s,b),pt(s+1,b),color)
      fork.tri(pt(s,x),pt(s+1,b),pt(s+1,x),color)
    }
    for(const s of [572,578,584,590,604,609])for(const d of [-1,1]){
      fork.tri(pt(s,d*.65),pt(s+.86,0),pt(s+.4,0),color)
      fork.tri(pt(s,d*.65),pt(s+.4,0),pt(s-.46,d*.65),color)
    }
  }
  fork.bake()
  const rand=rng(195)
  const lamp=new T.MeshBasicMaterial({color:0xffe09e})
  for(const d of [-1,1]){
    for(let s=12;s<finish;s+=28){
      const x=d*(edge(d,s)+.85), y=snow(x,s)
      tube(world,x,y+.8,-s,.052,.094,2.46,0x233751)
      tube(world,x,y+1.72,-s,.14,.14,.49,lamp)
      tube(world,x,y+2.04,-s,.08,.22,.18,0x17223b)
      flare(world,x,y+1.8,-s,2.37,0xffb44e)
    }
  }
  const field=new T.BufferGeometry(), pos=new Float32Array(840*3),seed=Float32Array.from(pos,rand)
  field.setAttribute('position',new T.BufferAttribute(pos,3))
  const flakes=new T.Points(field,new T.PointsMaterial({size:.089,transparent:true,opacity:.68,depthWrite:false,map:glow}))
  flakes.frustumCulled=false;world.add(flakes)
  return (t,r)=>{
    for(let i=0;i<pos.length;i+=3){
      const z=(seed[i+2]*44-r.s%44+44)%44-4
      pos[i]=((seed[i]*62+2*t)%62)-31
      pos[i+1]=floorY(r.s+z)+(seed[i+1]*19+190-t*1.8%19)%19
      pos[i+2]=-r.s-z
    }
    field.attributes.position.needsUpdate=true
  }
}
export function landmarks(world){
  return active.id===1?jumps(world):active.id===2?canyon(world):()=>{}
}
