import {graphicsOptions} from './quality.mjs'
import {edgeFilter} from './antialias.mjs'
import {festivalArt} from './festival-art.mjs'
import {mountainLife} from './mountain-life.mjs'
import {flightTrails} from './flight-art.mjs'
import * as T from 'three'
import {alpine} from './alpine.mjs'
import {panorama} from './vista.mjs'
import {courseArt} from './course.mjs'
import {skier} from './skier.mjs'
import {baseY} from './maps.mjs'
import {active,edge,selectMap,floorY,clamp,mix,course,finish,ease} from './race.mjs'
import {powder} from './powder.mjs'
import {adventure} from './props.mjs'
import {rushAmount,stormLeft} from './adventure.mjs'
import {paint} from './ui.mjs'
import {celebration} from './festival-fx.mjs'

function trails(scene,partialUploads) {
  const data=new Float32Array(2816*2*6*3)
  const geo=new T.BufferGeometry()
  const attr=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',attr)
  // Feathered grooves with a shaded channel and narrow raised lips.
  const uv=new Float32Array(data.length/3*2)
  for(let i=0;i<uv.length;i+=12)uv.set([0,0,1,0,1,1,0,0,1,1,0,1],i)
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  const mat=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false})
  mat.forceSinglePass=true
  mat.onBeforeCompile=program=>{
    program.fragmentShader=program.fragmentShader.replace('#include <color_fragment>',`
      float f=abs(vUv.x*2.-1.);
      float ridge=smoothstep(.38,.71,f);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),ridge);
      diffuseColor.a*=(1.-smoothstep(.7,1.,f))*(.72+.28*ridge);
    `)
  }
  mat.defines={USE_UV:''}
  const obj=new T.Mesh(geo,mat)
  obj.frustumCulled=false;scene.add(obj)
  let track, written,used
  return r=>{
    if(track!==r.track){track=r.track;written=0;used=0}
    const board=r.kit.board, width=board?.211:.098
    mat.color.set([0x6284a7,0xff981c,0x00999c,0x8547f1][r.kit.trail])
    mat.opacity=r.kit.trail?.74:.55
    const offset=used*18
    let k=offset
    function point(t,w){
      const x=t.x+w*Math.cos(t.yaw), s=t.s-w*Math.sin(t.yaw)
      data[k++]=x;data[k++]=floorY(s)+.035;data[k++]=-s
    }
    while(written+1<track.length && written<2816) {
      const a=track[written], b=track[++written]
      if(a.air||b.air)continue
      for(let i=0;i<(board?1:2);i++){
        const x=board?0:a.cuts[i],y=board?0:b.cuts[i]
        if(x==null||y==null)continue
        used++
        point(a,x-width);point(a,x+width);point(b,y+width)
        point(a,x-width);point(b,y+width);point(b,y-width)
      }
    }
    if(!partialUploads||k>offset){
      if(partialUploads)attr.addUpdateRange?.(offset,k-offset)
      attr.needsUpdate=true
    }
    geo.setDrawRange(0,used*6)
  }
}
function previous(scene) {
  const saved=new T.Group()
  scene.add(saved)
  let last=null
  return (record,r)=>{
    if(record!==last) {
      last=record
      for(const o of saved.children){o.geometry.dispose();o.material.dispose()}
      saved.clear()
      if(!record)return
      const rows=record.track
      for(const d of [-1,1]) {
        const geo=new T.BufferGeometry(),pts=[]
        for(let i=1;i<rows.length;i++){
          const [s,x,air]=rows[i], [s0,x0,prevAir]=rows[i-1]
          if(air||prevAir)continue
          if(!record.checks.some((hit,j)=>!hit && course[j][0]-s<54 && course[j][0]-s>0))continue
          for(const [a,b] of [[s,x],[s0,x0]])pts.push(b+d*.21,floorY(a)+.066,-a)
        }
        if(!pts.length) continue
        geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
        const trace=new T.LineSegments(geo,new T.LineBasicMaterial({color:0x604eab,transparent:true,opacity:.56}))
        saved.add(trace)
      }
    }
  }
}
export async function makeView(canvas,overlay,light=false,host={}) {
  const renderer=host.renderer||new T.WebGLRenderer({canvas,...graphicsOptions(light)})
  const resolveEdges=edgeFilter(renderer)
  renderer.autoClear=false
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const sky=await panorama(light,host.sky)
  const world=new T.Scene()
  world.fog=new T.FogExp2(0xc3d4e5,.0067)
  const lens=new T.PerspectiveCamera(54,1,.075,420)
  const fill=new T.HemisphereLight(0xccdefd,0xc8d9e9,1.85)
  const sun=new T.DirectionalLight(0xfff1dd,4.1)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-38,right:38,top:39,bottom:-39,near:.5,far:180})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(light?1024:2048)
  sun.shadow.bias=-.00014;sun.shadow.normalBias=.018
  world.add(fill,sun,sun.target)
  const {pose,root}=skier(world,sky.map),visitors=mountainLife(world,light)
  host.prepareRider?.(root)
  const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  // The card has three fixed chapters. Keep only visited chapters, detached
  // from the scene when inactive. Other hosts still replace a single course.
  const courses=host.cacheCourses?new Map():null
  const assets=courses?new Map():null
  let trees,scenery,terrain,props,festival
  function setMap(index){
    if(terrain)world.remove(terrain)
    if(terrain&&!courses){
      const resources=new Set()
      terrain.traverse(o=>{
        if(o.isInstancedMesh)resources.add(o)
        if(o.geometry&&!o.isSprite)resources.add(o.geometry)
        if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map)}
      })
      for(const res of resources)res.dispose()
    }
    selectMap(index)
    const cached=courses?.get(index)
    if(cached){
      ({terrain,trees,scenery,props,festival}=cached)
    }else{
      terrain=new T.Group()
      trees=alpine(terrain,light,assets)
      scenery=courseArt(terrain,assets)
      props=adventure(terrain,light)
      festival=festivalArt(terrain,light,calm,assets)
      courses?.set(index,{terrain,trees,scenery,props,festival})
    }
    world.add(terrain)
    const dusk=index===2, dawn=index===1
    world.fog.color.set([0xc3d4e5,0xfcdac3,0x8499c7][index])
    world.fog.density=light?.0085:dusk?.009:.0067
    fill.color.set([0xccdefd,0xffefd9,0xafccff][index])
    fill.intensity=dusk?1.63:dawn?1.65:1.85
    sun.color.set([0xfff1dd,0xffc283,0xb3ceff][index])
    sun.intensity=dusk?1.96:dawn?4.35:4.1
  }
  setMap(active.id)
  const samples=new T.Group()
  world.add(samples)
  const paintSnow=new T.MeshBasicMaterial()
  for(const side of [-1,1]){
    const sample=new T.Mesh(new T.BoxGeometry(.09,.015,2.93),paintSnow)
    sample.position.set(.2*side,0,1.53);samples.add(sample)
  }
  const ribbons=flightTrails(world), prints=trails(world,host.partialUploads), spray=powder(world,light), ghost=previous(world)
  const ctx=overlay.getContext('2d')
  function resize(w,h,hudWidth=w,hudHeight=h) {
    renderer.setSize(w,h,false);lens.aspect=w/h
    if(overlay.width!==hudWidth)overlay.width=hudWidth
    if(overlay.height!==hudHeight)overlay.height=hudHeight
  }
  function draw(r,ui){
    const gear=ui.mode==='gear',idle=ui.mode==='ready'||gear
    const t=ui.t
    const narrow=lens.aspect<1.1
    const intro=idle?1:1-ease(clamp((r.time-.55)/2.53,0,1))
    const finalView=active.id===2?ease(clamp((r.s-finish+55)/55,0,1)):0
    // Briefly favour a three-quarter view in flips, while keeping the
    // horizon independent of the rider's roll and the approach to the next gate.
    const arc=r.trick?.arc
    const focus=arc&&!calm?Math.sin(Math.PI*clamp((r.time-arc.start)/arc.duration,0,1))**2:0
    const orbit=r.trick?.flip?focus*r.trick.flip*(narrow?.17:r.hop?.28:.49):0
    // Give the opening companions room at the sides on portrait screens.
    const portrait=clamp((.72-lens.aspect)/.25,0,1)
    const space=portrait*intro
    const back=mix(5.38,4.08,intro)+(narrow?1.75+.38*intro:0)+space*(active.id===2?4.09:active.id===0?1.86:1.38)+3.75*finalView-focus*(narrow?.41:.83)
    const height=mix(2.37,1.72,intro)+(narrow?.92:0)
    const angle=r.yaw*(narrow?.55:.38)+orbit
    const side=intro*(narrow?0:-1.46)+space*(active.id===2?-1.03:active.id===0?.19:0)
    const z=Math.min(finish-12,r.s+2)
    const slope=Math.atan((baseY(active,z+12)-baseY(active,z-12))/24)
    const cameraS=r.s-back*Math.cos(angle)
    const focusY=r.y-(calm?0:r.hop?.49*r.lift:.64*focus)
    const follow=focusY-Math.tan(slope)*(r.s-cameraS)+height
    const camY=Math.max(follow,floorY(cameraS)+1.4)
    const cameraX=r.x-Math.sin(angle)*back+side
    // Keep the lens inside the net during a rebound. Aim back towards
    // the rider so the closer wall never runs between them and the camera.
    const rail=ease(clamp((Math.abs(r.x)-17.8)/3.4,0,1))
    const limit=mix(edge(Math.sign(cameraX),cameraS)-1.4,19.9,rail)
    lens.position.set(clamp(cameraX,-limit,limit),camY,-cameraS)
    const lean=calm?0:r.lean*.032
    lens.fov=(narrow?65:52)+(calm?2:r.speed*.152)-3*intro
    const tilt=Math.atan2(focusY+height-camY,back)
    lens.rotation.set(tilt-(narrow?.149:.068)-intro*.012,-angle+intro*(narrow?0:.03),lean,'YXZ')
    if(rail>0)lens.rotation.y-=Math.atan2(cameraX-lens.position.x,back)
    if(narrow)lens.rotation.x+=Math.min(.099,(ui.safe||0)*1.35)*intro+(active.id===2?.074:.022)*space
    samples.visible=gear&&!ui.demo&&r.kit.trail>0
    let spin=r.kit.board&&narrow?-.43*intro:0
    if(gear){
      const offset=narrow?0:Math.min(1.26,lens.aspect*.62)
      const back=narrow?4.99:3.26
      lens.position.set(-offset,r.y+(narrow?2.38:1.94),back)
      lens.fov=narrow?59:51
      lens.rotation.set(narrow?-.533:-.31,0,0)
      paintSnow.color.set([0xddeeff,0xff981c,0x00999c,0x8547f1][r.kit.trail])
      samples.position.y=r.y+.033
      samples.rotation.x=Math.atan((r.y-floorY(-2))/2)
      samples.children.forEach((o,i)=>{
        o.position.x=(i?1:-1)*(r.kit.board?.061:.2)
        o.scale.x=r.kit.board?1.4:1
      })
      spin=(ui.spin||0)+(r.kit.board?-1.09:.16)+(calm?0:.1*Math.sin(t))
      if(ui.inspect){
        const boots=ui.inspect===2
        // Keep the subject clear of the controls, including the portrait bottom sheet.
        const distance=boots?(narrow?2.62:1.86):(narrow?1.58:1.14)
        const dip=boots?.43:.101
        lens.fov=boots?51:46
        const f=Math.tan(lens.fov*Math.PI/360)
        const off=narrow?0:.51*f*distance*lens.aspect
        const target=boots?.32:r.kit.board?1.34:1.39
        lens.position.set(-off,r.y+target+distance*Math.tan(dip),distance)
        lens.rotation.set(-dip-(narrow?Math.atan(.48*f):0),0,0)
        // Start close on the front even if the whole-body view shows the race bib.
        spin=ui.spin+Math.PI+(boots?(r.kit.board?-.44:.15):-.26)
        samples.visible=false
      }
    }else if(!idle){
      const rush=rushAmount(r)
      if(!calm)lens.fov+=rush*5.8
      if(!narrow){
        const footAngle=Math.atan2(r.y-camY,back)
        const cap=footAngle+Math.atan(.58*Math.tan(lens.fov*Math.PI/360))
        lens.rotation.x=Math.min(lens.rotation.x,cap)
      }
      if(narrow&&!ui.demo){
        const bottom=Math.max(.53,1-125*Math.min(lens.aspect/390,1/575)-(ui.bottom||0)-.085)
        const footAngle=Math.atan2(r.y-camY,back)
        const limit=footAngle+Math.atan((bottom-.5)*2*Math.tan(lens.fov*Math.PI/360))
        lens.rotation.x=Math.min(lens.rotation.x,limit)
      }
      if(active.id===2){
        const look=finalView
        // Keep feet above the progress strip while reframing towards the beacon.
        const footAngle=Math.atan2(r.y-camY,back)
        const margin=(narrow?.17:.268)*2*Math.tan(lens.fov*Math.PI/360)
        lens.rotation.x=mix(lens.rotation.x,Math.min(-.045,footAngle+Math.atan(margin)),look)
        lens.rotation.y=mix(lens.rotation.y,clamp(-Math.atan2(9-r.x,35)*(narrow?.69:.4),-.17,.17),look)
        world.fog.density=.009+.004*clamp((14-stormLeft(r))/14,0,1)
      }
    }else if(active.id===2)world.fog.density=.009
    if(r.finished&&!calm){
      // Leave room above the finish for the show. Timing is already stopped.
      const rise=ease(clamp((t-r.time)/.73,0,1))
      lens.rotation.x+=rise*(narrow?.131:active.id===2?.159:.086)
    }
    lens.updateProjectionMatrix()
    sun.position.set(r.x+(active.id===1?61:-67),floorY(r.s)+(active.id===1?29:38),-r.s-32)
    sun.target.position.set(r.x,floorY(r.s),-r.s-9)
    if(ui.still)poseCamera(lens,ui.still)
    trees(r.s,lens);scenery(t,r);props(t,r);pose(r,t,idle,spin);prints(r);spray(r,r.finished?Math.max(r.time,t):r.time);ribbons(r)
    visitors(r,t,gear);festival(r,t,gear,idle&&narrow)
    ghost(ui.previous,r)
    resolveEdges?.begin()
    renderer.clear()
    sky.draw(renderer,lens)
    renderer.render(world,lens)
    resolveEdges?.finish()
    if(ui.still)return
    // Lead by one gate in the final metres. Flag a blind crest before the skier reaches it.
    let index=r.checks.length
    if(course[index]&&course[index][0]-r.s<8)index++
    const gate=course[index]||[finish,0,36]
    let blind=false
    for(let s=r.s+2;s<gate[0];s+=2){
      const ray=mix(camY,floorY(gate[0])+2.8,(s-cameraS)/(gate[0]-cameraS))
      if(floorY(s)>ray){blind=true;break}
    }
    const pos=new T.Vector3(gate[1],floorY(gate[0])+3.55,-gate[0]).project(lens)
    paint(ctx,r,{...ui,calm},{index,blind,offset:gate[1]-r.x,x:pos.x*.5+.5,y:.5-pos.y*.5,dist:gate[0]-r.s,behind:pos.z>1})
  }
  // Render one clean frame after the finish, never read WebGL pixels during a turn.
  function photograph(moment){
    const r=moment.state
    const w=canvas.width,h=canvas.height
    const card=document.createElement('canvas')
    card.width=light?1080:1536
    card.height=card.width*7/12
    const c=card.getContext('2d',{alpha:false})
    const ui={mode:'running',t:r.time+(r.finished?.81:0),still:moment}
    try{
      renderer.setSize(card.width,card.height,false)
      lens.aspect=card.width/card.height
      draw(r,ui)
      c.drawImage(canvas,0,0)
      if(r.finished&&stormLeft(r)>=0)celebration(c,r,ui,card.width,card.height,false)
      return card.toDataURL('image/jpeg',light?.86:.91)
    }finally{
      renderer.setSize(w,h,false)
      lens.aspect=w/h
    }
  }
  function dispose(){
    const resources=new Set()
    const roots=[world,sky.scene]
    courses?.forEach(course=>{if(course.terrain!==terrain)roots.push(course.terrain)})
    courses?.clear()
    assets?.clear()
    for(const scene of roots)scene.traverse(o=>{
      if(o.isInstancedMesh)resources.add(o)
      if(o.geometry)resources.add(o.geometry)
      if(o.shadow)resources.add(o.shadow)
      if(!o.material)return
      for(const material of [o.material].flat()){
        resources.add(material)
        for(const v of Object.values(material))if(v?.isTexture)resources.add(v)
        for(const u of Object.values(material.uniforms||{}))if(u.value?.isTexture)resources.add(u.value)
      }
    })
    for(const res of resources)res.dispose()
    resolveEdges?.dispose()
    if(!host.renderer)renderer.dispose()
  }
  return {draw,resize,setMap,photograph,dispose}
}


function poseCamera(lens,{state:r,pair}){
  const y=floorY(r.s)
  if(r.map.id===0&&pair){
    const floor=floorY(66)
    lens.position.set(r.x+8.8,floor+1.49,-61.4)
    lens.fov=37
    lens.lookAt(r.x+3.45,floor+1.49,-66)
  }else if(r.map.id===1){
    const f=r.flights[r.flights.length-1]
    // A miss stays a miss. Follow a wide miss instead of losing the skier.
    const delta=Math.max(-3.4,Math.min(3.4,f.dx))
    lens.position.set(r.x+(delta>0?-3:3),r.y+1.75,-r.s+8.45)
    lens.fov=54
    lens.lookAt(r.x-.67*delta,r.y+.93-Math.max(-1,Math.min(1,f.dy))*.7,-r.s)
  }else if(r.map.id===2){
    const sign=r.x<9?1:-1
    lens.position.set(r.x+sign*1.55,y+2.28,-r.s+4.85)
    lens.fov=49
    lens.lookAt(r.x+sign*.52,y+1.94,-r.s)
  }else{
    lens.position.set(r.x+(r.x>12?-5.4:5.4),r.y+1.58,-r.s+4.3)
    lens.fov=34
    lens.lookAt(r.x,r.y+.83,-r.s)
  }
  lens.updateProjectionMatrix()
}
