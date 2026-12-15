import * as T from 'three'
import {rng} from './primitives.mjs'
import {ground} from './surface.mjs'

const rnd=rng(7238)
const seeds=Array.from({length:1024},()=>Array.from({length:7},rnd))
const tints=[0xffffff,0xffbe47,0x47f8ea,0xc999ff].map(x=>new T.Color(x))
const sat=x=>Math.max(0,Math.min(1,x))

// Evaluate from immutable contacts. Particles keep their own velocity through a
// turn. Dust loses momentum sooner than ice grains, which fall under gravity.
export function scatter(r,time,lite,emit){
  const max=lite?9:21
  for(let i=r.track.length-1;i>=0;i--){
    const m=r.track[i],age=time-m.at
    if(age>.62)break
    if(m.air||age<0)continue
    const pace=sat(m.speed/24),turn=m.lean,push=Math.abs(turn)
    const force=.24+.43*pace+.89*push+.92*m.brake+1.26*m.impact
    const count=Math.floor(max*Math.min(1.72,.35+force))
    const sin=Math.sin(m.yaw),cos=Math.cos(m.yaw)
    for(let j=0;j<2;j++){
      const d=j?1:-1,anchor=m.tails[j]
      if(r.kit.board?turn*d>.22:m.cuts[j]==null)continue
      for(let k=0;k<count;k++){
        const mist=k<(lite?2:5)
        const [a,b,c,h,q,u,f]=seeds[(i*131+j*71+k*11)&1023]
        const t=age+.018*q
        const lift=(.59+2.12*h*h)*force+.47*pace
        const curl=t*(1.65+1.17*force),swirl=6.28*u+curl*3
        const y=mist?.047+t*(.32+c*.86+.21*Math.sin(swirl))*force:.046+t*(lift-4.905*t)
        const life=mist?.23+.24*u+.084*m.impact:Math.min(.59,.24+.25*u+.12*m.impact)
        if(t>life||y<.004)continue
        const lateral=d*(.16+a*a*(1.23*force+1.36*m.impact))-turn*(1.35+3.6*b)+(.5-f)*.72
        const drift=mist?(1-Math.exp(-3.7*t))*.334:t
        const offset=lateral*drift+.087*(u-.5)+(mist?.112*curl*Math.cos(swirl):0)
        const carry=(.26+.39*f)*drift+.012*(q-.5)
        const x=anchor.x+cos*offset+m.vx*carry
        const s=-anchor.z-sin*offset+m.vs*carry
        const height=ground(r.map,s)+y
        const fade=1-t/life
        const opacity=mist?sat((.57+.27*force)*fade**1.31):(.67+.32*u)*Math.min(1,fade*3)
        const scale=mist?(.24+.21*a+t*(2.31+force*1.18)):(.009+.025*a**3)*(1+.35*force)
        const angle=mist?q*6.28+t*(f-.5)*4:Math.atan2(lift-9.81*t,lateral)
        const tone=!mist&&c<.086?m.tint:0
        emit(x,height,-s,scale,angle,opacity,mist,tone,Math.min(1,.065+u*.81+y*.73))
      }
    }
  }
}

// Several octaves of continuous noise break up the edges of a drifting sheet.
function turbulence(){
  const random=rng(712),size=128,values=new Uint8Array(size*size)
  const grid=Array.from({length:4096},random)
  function noise(x,y){
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
    const row=j=>grid[(j*64+a)&4095]*(1-u)+grid[(j*64+a+1)&4095]*u
    return row(b)*(1-v)+row(b+1)*v
  }
  for(let i=0;i<values.length;i++){
    const x=i%size/size,y=Math.floor(i/size)/size
    const f=.46*noise(x*6,y*6)+.31*noise(x*15,y*15)+.16*noise(x*32,y*32)+.07*random()
    values[i]=255*sat(2*f-.47)
  }
  // RGBA samples consistently on WebGL 1 and 2, including the Douyin renderer.
  const pixels=new Uint8Array(values.length*4)
  for(let i=0;i<values.length;i++)pixels[i*4]=values[i]
  const map=new T.DataTexture(pixels,size,size,T.RGBAFormat)
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
let dust
export function powder(scene,lite){
  if(!dust)dust=turbulence()
  const limit=lite?1100:2700
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  function field(name,n){
    const attr=new T.InstancedBufferAttribute(new Float32Array(limit*n),n).setUsage(T.DynamicDrawUsage)
    g.setAttribute(name,attr)
    return attr
  }
  const origin=field('origin',3),shape=field('shape',4),dye=field('dye',4)
  const shade={value:new T.Color()}
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{dust:{value:dust},shade},
    vertexShader:`
      attribute vec3 origin;
      attribute vec4 shape, dye;
      varying vec2 coord;
      varying vec4 tint;
      varying float cloud, illumination;
      void main(){
        vec4 p=modelViewMatrix*vec4(origin,1.);
        cloud=shape.w;
        float a=shape.y;
        vec2 extent=cloud>.5 ? vec2(1.15,.81) : vec2(1.54,.7);
        p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*shape.x*extent);
        gl_Position=projectionMatrix*p;
        coord=uv; tint=vec4(dye.rgb,shape.z); illumination=dye.a;
      }`,
    fragmentShader:`
      uniform sampler2D dust;
      uniform vec3 shade;
      varying vec2 coord;
      varying vec4 tint;
      varying float cloud, illumination;
      void main(){
        vec2 d=coord*2.-1.;
        float r=dot(d,d);
        float grain=texture2D(dust,coord).r;
        float alpha=cloud>.5 ? pow(max(0.,1.-r),1.49)*smoothstep(.16,.87,grain) : 1.-smoothstep(.15,1.,r);
        float lit=cloud>.5 ? clamp(-.32+grain*.94+illumination*.29-r*.36+(coord.y-.5)*.58,0.,1.) : illumination;
        vec3 color=mix(shade,vec3(1.18),lit)*tint.rgb;
        if(cloud<.5)color=mix(shade*.61,color,1.-smoothstep(.56,1.,r));
        gl_FragColor=vec4(color,alpha*tint.a);
        #include <colorspace_fragment>
      }`
  })
  const snow=new T.Mesh(g,material)
  snow.frustumCulled=false
  snow.renderOrder=2
  scene.add(snow)
  let n,opacity
  function emit(x,y,z,size,angle,alpha,mist,tone,light){
    if(n>=limit)return
    origin.setXYZ(n,x,y,z)
    shape.setXYZW(n,size,angle,alpha*opacity,mist?1:0)
    const c=tints[tone]
    dye.setXYZW(n,c.r,c.g,c.b,light)
    n++
  }
  return (r,time,fade=1)=>{
    n=0;opacity=fade
    shade.value.set([0x5279aa,0x968496,0x506799][r.map.id])
    scatter(r,time,lite,emit)
    g.instanceCount=n
    for(const field of [origin,shape,dye]){
      field.clearUpdateRanges()
      if(n){field.addUpdateRange(0,n*field.itemSize);field.needsUpdate=true}
    }
  }
}
