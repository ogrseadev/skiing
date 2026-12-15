import {terrainLanes} from './ridge.mjs'
import * as T from 'three'
import {mesh,texture,rng,courseAsset} from './primitives.mjs'
import {active,mix,clamp,ease,snow,edge} from './race.mjs'
import {forest} from './forest.mjs'

function snowMap() {
  const rnd=rng(551)
  const t=texture(1024,1024,(c,w,h)=>{
    const pixels=c.createImageData(w,h)
    // Periodic fields in snow coordinates. Break up the grooves where skis have scuffed them.
    function grain(nx,ny){
      const a=Float32Array.from({length:nx*ny},()=>2*rnd()-1)
      return (u,v)=>{
        const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y)
        const f=ease(x-i),g=ease(y-j)
        const row=k=>mix(a[k*nx+i],a[k*nx+(i+1)%nx],f)
        return mix(row(j),row((j+1)%ny),g)
      }
    }
    const drifts=grain(7,6), bumps=grain(95,64), streaks=grain(360,39)
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=i/w,v=j/h,k=4*(i+j*w)
      const crust=drifts(u,v)
      const grooves=(1+crust)*3*Math.cos(i*Math.PI*.5+1.4*crust)
      const n=243+4*crust+bumps(u,v)*4.5+streaks(u,v)*5+grooves+(rnd()-.5)*17
      pixels.data[k]=n-1;pixels.data[k+1]=n;pixels.data[k+2]=n+2;pixels.data[k+3]=255
    }
    c.putImageData(pixels,0,0)
    for(let k=0;k<22;k++){
      const x=rnd()*w,cy=rnd()*h,amp=90+260*rnd()
      const turn=rnd()<.5?-1:1, base=rnd()*2-1
      const length=150+390*rnd()
      for(const ox of [-w,0,w])for(const oy of [-h,0,h])for(const pair of [0,17]){
        const gradient=c.createLinearGradient(0,cy+oy-length*.5,0,cy+oy+length*.5)
        for(const [t,v] of [[0,'#6985a200'],[.42,'#6389a82b'],[.7,'#7692ad18'],[1,'#6985a200']])gradient.addColorStop(t,v)
        c.beginPath()
        for(let i=0;i<=24;i++){
          const p=i/24-.5
          c.lineTo(ox+x+amp*turn*p*p+base*p*length*.6+pair,oy+cy+p*length)
        }
        c.strokeStyle=gradient;c.lineWidth=3.5;c.stroke()
        c.save();c.translate(2,0);c.lineWidth=1.5;c.strokeStyle='#ffffff7d';c.stroke();c.restore()
      }
    }
  })
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}

function piste(scene,trees,light,assets){
  // Soft, static ambient shading at the foot of each tree, including outside the shadow camera.
  const dusk=active.id===2, lanes=terrainLanes(dusk)
  const step=dusk?1:2,nz=1196/step
  const rows=Array.from({length:nz+1},()=>[])
  for(const tree of trees){
    const j=(1130-tree.s)/step
    for(let y=Math.max(0,Math.floor(j-8/step));y<=Math.min(nz,j+8/step);y++)rows[y].push(tree)
  }
  const map=courseAsset(assets,'snow',snowMap)
  const material=new T.MeshStandardMaterial({map,bumpMap:light?null:map,bumpScale:.017,roughness:.81,vertexColors:true})
  if(dusk)canyonMaterial(material)
  // Prevent the far edge of the carved terrain from becoming a horizontal
  // seam against the foothills, especially on the steep third descent.
  material.transparent=true
  material.forceSinglePass=true
  const shadeRock=material.onBeforeCompile
  material.onBeforeCompile=shader=>{
    shadeRock(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
      #include <fog_fragment>
      gl_FragColor.a=1.-smoothstep(132., 267., vFogDepth);
    `)
  }
  material.customProgramCacheKey=()=>dusk?'granite-fade':'snow-fade'
  function section(first,last){
    // One extra row on each side supplies the same vertex normals as the
    // uncut grid. Do not draw the overlap, even under translucent snow.
    const begin=Math.max(0,first-1),end=Math.min(nz,last+1)
    const g=pisteGeometry(lanes,rows,step,begin,end)
    if(dusk)rockCoordinates(g)
    const stride=6*(lanes.length-1)
    g.setDrawRange((first-begin)*stride,(last-first)*stride)
    const obj=mesh(scene,g,material)
    obj.receiveShadow=true
    obj.renderOrder=-100
    return obj
  }
  if(!assets){
    section(0,nz)
    return
  }
  // The card retains visited chapters. Generate only the portions of the
  // mesh a camera can see, reusing the same material and exact snow grid.
  const strips=[]
  for(let last=nz;last>0;last-=64/step){
    const first=Math.max(0,last-64/step)
    strips.push({first,last,min:1130-last*step,max:1130-first*step})
  }
  return lens=>{
    // Project the near and fog planes onto the downhill axis. Include the
    // card's off-centre start camera and a margin for motion between frames.
    lens.updateMatrix()
    const m=lens.matrix.elements,near=-lens.position.z,far=near+267*m[10]
    const radius=267*Math.tan(lens.fov*Math.PI/360)*((lens.aspect+.56)*Math.abs(m[2])+Math.abs(m[6]))
    const min=Math.min(near,far-radius)-16,max=Math.max(near,far+radius)+32
    for(const strip of strips){
      const visible=strip.max>min&&strip.min<max
      if(visible&&!strip.mesh)strip.mesh=section(strip.first,strip.last)
      if(strip.mesh)strip.mesh.visible=visible
    }
  }
}
function pisteGeometry(lanes,rows,step,begin,end){
  const g=new T.PlaneGeometry(1,1,lanes.length-1,end-begin)
  const ps=g.attributes.position, uv=g.attributes.uv
  const colors=new T.BufferAttribute(new Float32Array(ps.count*3),3)
  const fresh=new T.Color(0xfffefa), cool=new T.Color(0x92b2d4), col=new T.Color()
  for(let j=begin;j<=end;j++) for(let i=0;i<lanes.length;i++){
    const k=(j-begin)*lanes.length+i,x=lanes[i],s=1130-j*step
    const d=Math.abs(x)-edge(Math.sign(x),s)
    const height=snow(x,s)
    ps.setXYZ(k,x,height,-s)
    uv.setXY(k,x/19+Math.sin(.038*s)*.07,s/19+.13*Math.sin(x*.26+s*.008))
    const bankLight=Math.cos(.093*s+.22*x+Math.cos(.136*s))+.47*Math.sin(s*.21-x*.55)
    const shift=.052+.035*Math.sin(s*.23+x*.43)+.026*Math.cos(s*.087+x*.61)
      +.16*ease(clamp((bankLight-.18)/1.27,0,1))
    const shade=ease(clamp((d+6)/11,0,1))*(.39+.12*Math.sin(x*.38+s*.22)+.13*Math.sin(x*.21-s*.056))
    col.copy(fresh).lerp(cool,clamp(shift+shade,0,.79))
    if(d>0){
      let depth=0
      for(const tree of rows[j]){
        const rr=(tree.x-x)**2+(tree.s-s)**2
        depth+=Math.max(0,1-rr/(tree.h*.4)**2)**2
      }
      col.multiplyScalar(1-.38*(1-Math.exp(-depth*1.3)))
    }
    colors.setXYZ(k,col.r,col.g,col.b)
  }
  g.setAttribute('color',colors)
  g.computeVertexNormals()
  return g
}
export function alpine(scene,light,assets){
  const trees=[]
  const cull=forest(scene,trees,light,assets)
  const showSnow=piste(scene,trees,light,assets)
  return (s,lens)=>{cull(s);showSnow?.(lens)}
}
function rockCoordinates(geometry){
  const p=geometry.attributes.position,n=geometry.attributes.normal,stone=new T.BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
    const slope=1-n.getY(i)
    const face=ease(clamp((Math.abs(x)-25)/6,0,1))
    stone.setXYZ(i,(z+x*.29)/14,(y-.19*z+x*.16)/14,face*clamp((slope-.095)*3.65,0,1))
  }
  geometry.setAttribute('rock',stone)
}
// The same vertex grid carries both snow and rock. A continuous stratum
// coordinate avoids seams at changes of slope and seams between old blocks.
function canyonMaterial(material) {
  const random=rng(3755)
  const granite=texture(512,512,(c,w,h)=>{
    const noise=[4,9,18,36,72,144].map(n=>{
      const values=Float32Array.from({length:n*n},()=>random()-.5)
      const at=(i,j)=>values[(i+n*4)%n+n*((j+n*4)%n)]
      return (x,y)=>{
        x*=n;y*=n
        const i=Math.floor(x),j=Math.floor(y)
        const row=k=>mix(at(i,k),at(i+1,k),ease(x-i))
        return mix(row(j),row(j+1),ease(y-j))
      }
    })
    const pixels=c.createImageData(w,h)
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i/w,y=j/h
      const z=y+.085*noise[0](x,y)+.03*noise[2](x,y)
      const bedding=Math.cos(50.26548*z+noise[1](x,y)*2.1)
      const grain=noise[4](x,y), cracks=Math.abs(noise[2](x,z)+.23*grain)
      const tone=133+bedding*16+noise[1](x,z)*72+noise[3](x,z*2)*63+grain*53+noise[5](x,z)*46+36*(random()-.5)-Math.max(0,1-29*cracks)*67
      const k=4*(i+j*w)
      pixels.data[k]=tone*.86;pixels.data[k+1]=tone*.935;pixels.data[k+2]=tone+5;pixels.data[k+3]=255
    }
    c.putImageData(pixels,0,0)
  })
  granite.wrapS=granite.wrapT=T.RepeatWrapping
  material.onBeforeCompile=shader=>{
    shader.uniforms.granite={value:granite}
    shader.vertexShader='attribute vec3 rock; varying vec3 vRock;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRock=rock;')
    shader.fragmentShader='uniform sampler2D granite; varying vec3 vRock;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 g = texture2D(granite,vRock.xy).rgb;
      vec3 grain = texture2D(granite,vRock.xy*3.87).rgb;
      float f=smoothstep(.03,.21,vRock.z)*smoothstep(.16,.6,vRock.z+.5*(.55-g.r)+.29*(.5-grain.r));
      vec3 cliff=vec3(.24,.285,.34)*pow(g*.74+grain*.26,vec3(1.65));
      diffuseColor.rgb=mix(diffuseColor.rgb,cliff,f);
    `)
  }
  material.addEventListener('dispose',()=>granite.dispose())
}
