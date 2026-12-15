import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,texture,rng,courseAsset} from './primitives.mjs'
import {active,finish,snow,edge,ease,clamp} from './race.mjs'

// Draw a branch once, then arrange the branches in three dimensions.
// Small twigs carry snow on top while needles and wood show underneath.
function bough(seed,cover){
  const rand=rng(seed)
  return texture(512,218,(c,w,h)=>{
    function twig(x,y,a,b,col,sz){
      c.lineWidth=sz;c.strokeStyle=col
      c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
    }
    function clump(x,y,sx,sy,angle,shade){
      c.fillStyle=shade
      c.beginPath();c.ellipse(x,y,sx,sy,angle,0,Math.PI*2);c.fill()
    }
    c.lineCap='round'
    const needle=['#1b353b','#213c3f','#253535','#365354','#426061']
    const flake=['#b8cede','#dfeaf2','#e2e9ed','#fffdf0']
    for(let i=0;i<62;i++){
      const t=i/62, x=6+t*471,y=46+52*Math.sin(t*2.26)-19*t
      const side=i%3===0?-1:1
      const dx=21+(1-t)*54*rand(),dy=side*(14+56*(1-t)*rand())
      const branches=[]
      twig(x-18,y-2,x+dx,y+dy,'#213b3f',5)
      for(let j=0;j<10;j++){
        const f=j/10
        const u=x+dx*f,v=y+dy*f
        const d=(12+22*rand())*(1-t*.66)
        const a=u+d*.85,b=v+d*(.45+rand())
        twig(u,v,a,b,needle[Math.floor(rand()*4)],5+7*rand())
        for(let q=0;q<9;q++){
          twig(a-6,b-6,a+rand()*13-7,b+rand()*17,needle[Math.floor(rand()*5)],1.6)
        }
        branches.push([u,v,d])
      }
      if(rand()>cover)continue
      for(const [u,v,d] of branches){
        clump(u+7,v+4,d*.74,d*.47,.17,'#7b97ac')
        clump(u+10,v-1,d*.62,d*.45,-.24,flake[Math.floor(rand()*3)])
        clump(u+9,v-5,d*.54,d*.33,-.22,flake[2+Math.floor(rand()*2)])
      }
    }
  })
}
function spruce(seed,sparse){
  const rnd=rng(seed)
  const geom=[]
  const bark=new T.CylinderGeometry(.002,.014,1.05,6).translate(0,.458,0)
  const color=new Float32Array(bark.attributes.position.count*3)
  for(let i=0;i<color.length;i+=3)color.set([.18,.15,.13],i)
  bark.setAttribute('color',new T.BufferAttribute(color,3))
  // Bark samples the opaque inner part of a branch.
  for(let i=0;i<bark.attributes.uv.count;i++)bark.attributes.uv.setXY(i,.5,.58)
  geom.push(bark)
  const n=sparse?38:84
  const bottom=.075+rnd()*.09
  for(let i=0;i<n;i++){
    const h=i/n,axis=2.4*i+rnd()*.36
    const len=(.024+.205*(1-h)**.78)*(.69+rnd()*.47)
    const rise=.022+h*.045
    const base=bottom+h*(.967-bottom)
    const a=new T.PlaneGeometry(1,1,2,1)
    const {position,uv}=a.attributes
    const tint=[]
    const sun=.5-.5*Math.sin(axis+.42)
    for(let j=0;j<position.count;j++){
      const f=uv.getX(j),v=uv.getY(j)-.5
      const distance=f*len-.008
      const broad=(.15+len*.22)*(.96-.53*f)*(sparse?1.47:1)
      const dh=broad*v
      const y=base+dh+rise*f-len*(.42*Math.sin(f*1.98)+.18*f)
      position.setXYZ(j,Math.sin(axis)*distance+dh*.69*Math.cos(axis),y,
        Math.cos(axis)*distance-dh*.69*Math.sin(axis))
      const light=(.29+.32*h+.21*f+.2*sun)*(.85+.25*rnd())
      tint.push(light*(.70+.29*sun),light*(.83+.16*sun),light*(1.01-.06*sun))
    }
    a.setAttribute('color',new T.Float32BufferAttribute(tint,3))
    geom.push(a)
  }
  const tree=mergeGeometries(geom)
  for(const g of geom)g.dispose()
  return tree
}
export function forest(scene,shadows,light,assets){
  const rnd=rng(1254+39*active.id)
  const count=(light?39:75)*[1,.47,.63][active.id]
  const dusk=active.id===2
  const models=courseAsset(assets,'spruce',()=>[spruce(447,false),spruce(142,false),spruce(333,true),spruce(892,true)])
  const mats=[.45,.7,.31,.58].map((v,i)=>{
    const tex=courseAsset(assets,'bough'+i,()=>bough(8182+i,v))
    const mat=new T.MeshBasicMaterial({map:tex,color:dusk?0x9db5de:active.id===1?0xffddba:0xffffff,vertexColors:true,alphaTest:.4,side:T.DoubleSide})
    // The dark mass of the forest stays distinct from the snow in the middle distance.
    mat.onBeforeCompile=program=>{
      program.fragmentShader=program.fragmentShader.replace('#include <fog_fragment>',`
        float mist = smoothstep(12., 235., vFogDepth);
        vec3 shade = mix(vec3(0.52,0.63,0.75),fogColor,smoothstep(136.,243.,vFogDepth));
        gl_FragColor.rgb = mix(gl_FragColor.rgb,shade,mist);
      `)
    }
    return mat
  })
  const cell=group(scene),dummy=new T.Object3D()
  for(let i=0;i<18;i++){
    const patch=group(cell)
    const bins=[[],[],[],[]]
    for(const sign of [-1,1])for(let k=0;k<count;k++){
      const s=i*64+64*rnd()-38
      const pocket=1.6+8*Math.sin(s*.022+sign*2)**4
      const meadow=16*(1-ease(clamp((s-25)/155,0,1)))+17*ease(clamp((s-finish+145)/88,0,1))
      const village=s>finish+32
      const x=sign*(village?rnd()*92:edge(sign,s)+pocket+rnd()**1.48*77+meadow)
      if((active.id===0 && sign>0 && s>5 && s<564 && x<38) || (s>finish-65 && !village && Math.abs(x)<43))continue
      if(village && ((s<finish+64&&Math.abs(x)<26)||(s<finish+82&&Math.abs(x)<10)))continue
      if(Math.abs(x)<34 && [73,246,580,625].some(z=>Math.abs(z-s)<8))continue
      const h=(4+rnd()**1.25*11.4)*(1+.125*Math.sin(s*.066+sign*6))
      if(dusk){
        if(Math.abs(x)<edge(sign,s)+.23*h+1.6)continue
        const gradient=Math.hypot(snow(x+1.6,s)-snow(x-1.6,s),snow(x,s+1.6)-snow(x,s-1.6))/3.2
        if(gradient>.89)continue
      }
      shadows.push({x,s,h})
      const type=Math.floor(2*rnd())+(Math.abs(x)>(light?31:47)?2:0)
      dummy.position.set(x,snow(x,s)-.48,-s)
      dummy.rotation.set((rnd()-.5)*.09,rnd()*Math.PI*2,(rnd()-.5)*.08)
      dummy.scale.set(h*(.7+rnd()*.39),h,h*(.77+rnd()*.34))
      dummy.updateMatrix()
      bins[type].push(dummy.matrix.clone())
    }
    bins.forEach((items,t)=>{
      if(!items.length)return
      const batch=new T.InstancedMesh(models[t],mats[t],items.length)
      items.forEach((item,index)=>batch.setMatrixAt(index,item))
      batch.castShadow=t<2
      patch.add(batch)
    })
  }
  return s=>cell.children.forEach((node,i)=>node.visible=i*64-38<s+(light?184:260) && i*64+26>s-23)
}
