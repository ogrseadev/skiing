import {netted,netX,postFlex} from './contact.mjs'
import {year} from './festival.mjs'
import {details} from './details.mjs'
import {stormLeft} from './adventure.mjs'
import {flare,landmarks} from './landmarks.mjs'
import * as T from 'three'
import {active,course,finish,snow,floorY,edge,mix,pitch,ease} from './race.mjs'
import {box,rod,tube,group,plane,texture,mesh,tris,courseAsset} from './primitives.mjs'
import {combine} from './batch.mjs'
const navy=0x162f49, scarlet=0xf23530, azure=0x0064e1, ivory=0xfff8e5
function cabin(scene,x,s,angle=0,windows){
  const g=group(scene,x,snow(x,s)-(s>finish?.24:.45),-s)
  g.rotation.y=angle
  const scale=.86+.26*(.5+.5*Math.sin(s*.17))
  g.scale.set(scale*(s===889?1.52:1),scale*(s===872?1.27:1),scale)
  const timber=0x673f2c, trim=0x462d28
  box(g,0,.22,0,8.2,2.9,6.1,0x77726a)
  box(g,0,2.4,0,8,3.6,6,timber)
  for(let j=0;j<15;j++)box(g,0,.8+j*.22,0,8.1,.196,6.16,[0x905333,0x814529,0x995939][j%3])
  for(let i=-2;i<3;i++){
    box(g,i*1.76,2,3.09,.133,4,.18,trim)
    if(i===2)continue
    const x=i*1.76+.87
    box(g,x,2.6,3.19,1.14,1.42,.11,trim)
    box(g,x,2.6,3.26,.96,1.21,.08,windows||((s+i)%2?0xfcd797:0x405362))
    box(g,x,2.6,3.32,.074,1.25,.06,trim)
    box(g,x,2.7,3.33,.98,.07,.06,trim)
    box(g,x,1.9,3.33,1.29,.09,.4,ivory)
  }
  // Front rail, shutters and a deep sill just above the packed snow.
  box(g,0,1.01,3.46,8.68,.25,1.14,trim)
  box(g,0,1.82,3.91,8.64,.15,.16,timber)
  box(g,0,1.92,3.91,8.65,.058,.17,ivory)
  for(let j=-10;j<=10;j++)box(g,j*.41,1.41,3.91,.118,.83,.13,timber)
  for(let j=0;j<10;j++)box(g,0,4.03+j*.18,0,8,.2,6-.57*j,timber)
  for(const d of [-1,1]){
    box(g,0,4.72,d*1.88,9.25,.24,4.65,trim).rotation.x=d*.52
    box(g,0,5.02,d*1.88,9.4,.44,4.63,ivory).rotation.x=d*.52
    box(g,3.99*d,2.49,0,.19,1.42,1.37,trim)
    box(g,4.11*d,2.49,0,.15,1.11,1.07,0x536677)
  }
  box(g,2.4,5.38,.87,.74,3,.79,0x82584b)
  box(g,2.4,6.94,.87,.88,.19,.94,ivory)
  combine(g)
}
function lift(scene) {
  const cabs=[], posts=[]
  const top=-29,span=80,intervals=7,length=span*intervals
  const cableHeight=s=>floorY(s)+12-1.12*Math.sin((s-top)*Math.PI/span)**2
  for(let i=0;i<=intervals;i++) {
    const s=top+i*span, x=30
    const g=group(scene,x,floorY(s),-s)
    tube(g,0,6,0,.23,.42,13,navy)
    box(g,0,12,0,7.8,.42,.65,navy)
    tube(g,0,1.4,0,.66,.66,3.5,scarlet)
    for(const d of [-1,1])rod(g,[0,9,0],[d*3,11.9,0],.13,navy)
    for(const d of [-1,1]){
      box(g,d*3,11.72,0,.39,.39,3.2,0x495465)
      for(let j=-1;j<=1;j++)tube(g,d*3,11.84,j*1.16,.2,.2,.61,0x232f42).rotation.z=Math.PI/2
    }
    if(i===intervals){
      box(g,0,5.47,0,6.2,13.45,8,0x7a7575)
      box(g,0,11,0,10,4.1,10.1,0x344b59)
      box(g,0,13.2,0,10.6,.57,10.45,ivory)
      box(g,0,7.8,0,10,.79,10,scarlet)
    }
    if(i<intervals)for(let j=0;j<10;j++)for(const d of [-1,1]){
      const a=j*span/10,b=a+span/10
      rod(g,[d*3,cableHeight(s+a)-floorY(s),-a],[d*3,cableHeight(s+b)-floorY(s),-b],.042,navy)
    }
    combine(g);posts.push({s,g})
  }
  for(const d of [-1,1]) for(let k=0;k<7;k++){
    const g=group(scene)
    rod(g,[0,0,0],[0,-1.83,0],.059,navy)
    box(g,0,-2.9,0,2.29,2.31,2.19,scarlet)
    box(g,0,-2.63,0,2.32,1.31,2.21,navy)
    box(g,0,-1.79,0,2.52,.165,2.39,ivory)
    box(g,0,-3.96,0,2.35,.24,2.32,navy)
    for(const sign of [-1,1])box(g,0,-2.57,1.12*sign,.082,1.48,.05,scarlet)
    combine(g);cabs.push({g,d,k})
  }
  return (t,s)=>{
    posts.forEach(p=>p.g.visible=p.s>s-105 && p.s<s+225)
    cabs.forEach(({g,d,k})=>{
      const offset=(k+.175*d)*length/7+d*t*4.5
      const distance=top+((offset%length)+length)%length
      g.position.set(30+3*d,cableHeight(distance),-distance)
      g.rotation.z=Math.sin(t*1.3+k)*.024
      g.visible=distance>s-20 && distance<s+200
    })
  }
}
function ribbon(scene) {
  const {tri,bake}=tris(scene)
  const anchors=active.line
  for(let i=0;i<anchors.length-1;i++) {
    const [s,x]=anchors[i],[end,dest]=anchors[i+1]
    const count=Math.ceil((end-s)/2.7)
    if(active.jumps.some(j=>s===j.s))continue
    const point=(p,sign)=>{
      const a=mix(s,end,p),b=mix(x,dest,ease(p))
      return [b+.115*sign,floorY(a)+.046,-a]
    }
    for(let j=0;j<count;j++){
      const u=j/count,v=(j+.61)/count
      const a=point(u,-1),b=point(u,1),c=point(v,1),d=point(v,-1)
      tri(a,b,c,0x3884bd);tri(a,c,d,0x3884bd)
    }
  }
  const line=bake();line.material.transparent=true;line.material.opacity=.32;line.material.depthWrite=false
  // Low mesh fencing on the outside of the bends, open sight lines on the ridge.
  const net=texture(256,128,(c,w,h)=>{
    c.fillStyle='#dc3d21'
    for(let j=0;j<h;j+=12)c.fillRect(0,j,w,2)
    for(let i=0;i<w;i+=14)c.fillRect(i,0,2,h)
    c.fillRect(0,0,w,7)
    c.fillStyle="#ff5626"
    c.fillRect(0,h-7,w,7)
  })
  net.anisotropy=2
  const fence=new T.MeshBasicMaterial({map:net,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false})
  const nets=[]
  for(const sign of [-1,1]){
    const g=group(scene), panels=[]
    for(let i=0;i<finish/6+2;i++){
      const s=i*6-4,y=floorY(s)
      const panel=netted(sign,s,finish),endPost=netted(sign,s-6,finish)
      const x=sign*(panel||endPost?netX:edge(sign,s))
      if(panel||endPost||i%2===0){
        const marker=panel||endPost?scarlet:navy
        box(g,x,y+.65,-s,.068,1.78,.068,marker)
        box(g,x,y+1.41,-s,.078,.19,.078,ivory)
      }
      if(panel){
        const next=sign*netX,end=floorY(s+6)
        panels.push([x,y+.16,-s],[x,y+1.29,-s],[next,end+.16,-s-6],[next,end+1.29,-s-6])
      }
    }
    combine(g)
    const geom=new T.PlaneGeometry(1,1,1,panels.length/2-1)
    const indices=[]
    panels.forEach(([x,y,z],i)=>{
      geom.attributes.position.setXYZ(i,x,y,z)
      geom.attributes.uv.setXY(i,(i>>1)%2,i%2)
      if(i%4===0)indices.push(i,i+1,i+3,i,i+3,i+2)
    })
    geom.setIndex(indices)
    mesh(scene,geom,fence)
    nets.push({sign,points:geom.attributes.position,panels,flex:false})
  }
  return r=>{
    const hit=r.touches.find(e=>e.source==='net'&&r.time-e.at<.61)
    for(const net of nets){
      if(!hit&&!net.flex)continue
      const {points,sign,panels}=net
      const u=hit?(r.time-hit.at)/.61:1
      for(let i=1;i<panels.length;i+=2){
        const [x,,z]=panels[i]
        const energy=hit&&hit.side===-sign?Math.exp(-((z+hit.s)**2)/28):0
        points.setX(i,x+.59*sign*energy*Math.sin(u*10)*(1-u)**2)
      }
      points.needsUpdate=true
      net.flex=!!hit
    }
  }
}
function banner(label,color,side) {
  return texture(512,256,(c,w,h)=>{
    c.fillStyle=color;c.fillRect(0,0,w,h)
    c.fillStyle='#fffdf3';c.fillRect(0,0,w,12);c.fillRect(0,244,w,12)
    c.font='italic 1000 172px Arial Black,Arial,sans-serif'
    c.textBaseline='middle';c.textAlign='center';c.fillText(label,w/2,144)
    for(const x of [65,447]){
      c.beginPath();c.moveTo(x-side*30,128);c.lineTo(x+side*25,71);c.lineTo(x+side*25,185);c.fill()
    }
  })
}
function arch(scene,assets) {
  const s=finish
  const g=group(scene,0,floorY(s),-s)
  for(const d of [-1,1]){
    box(g,23.2*d,3.5,0,1.35,7.8,1.7,0x97162b)
    box(g,23.2*d,1.69,0,1.48,3.98,1.85,scarlet)
    for(let j=0;j<3;j++)box(g,23.2*d,3-j*.46,.96,1.47,.2,.1,ivory)
  }
  box(g,0,7.1,0,48,2.7,1.77,0xa50720)
  for(const y of [5.85,8.33])box(g,0,y,.893,48,.11,.08,0xffc259)
  box(g,0,8.6,0,48.2,.36,1.83,ivory)
  const flag=courseAsset(assets,'finish',()=>texture(2048,192,(c,w,h)=>{
    c.fillStyle='#b80820';c.fillRect(0,0,w,h)
    c.fillStyle='#ffdf80';c.font='900 119px Arial,"PingFang SC",sans-serif';c.textAlign='center';c.fillText(year+'  新春大吉',w/2,139)
    for(let i=0;i<9;i++)for(let j=0;j<4;j++) if((i+j)%2===0)for(const d of [-1,1])c.fillRect(w/2+d*(504+i*48),48*j,48,48)
  }))
  plane(g,0,7.1,.9,28,2.6,flag)
  combine(g)
  const deck=group(scene,0,floorY(s),-s)
  for(let j=0;j<3;j++)for(let i=-41;i<42;i++){
    const tile=box(deck,i*.55,.055+floorY(s-.55*j)-floorY(s),.55*j,.56,.03,.58,(i+j)%2===0?navy:ivory)
    tile.rotation.x=pitch(s)
  }
  combine(deck)
  return r=>{
    const d=finish-r.s
    deck.visible=d<190
    g.visible=d<220&&d>0
    if(active.id===2&&g.visible){
      for(const o of g.children){
        o.material.transparent=true
        o.material.opacity=Math.min(1,d/9)
      }
    }
  }
}
export function courseArt(scene,assets){
  const stations=[]
  const special=landmarks(scene),extra=details(scene)
  for(const [i,[s,x,w]] of course.entries()){
    const g=group(scene,x,floorY(s),-s)
    const color=i%2?azure:scarlet
    const lamps=[],arms=[]
    for(const d of [-1,1]){
      const flag=courseAsset(assets,'gate'+i+'/'+d,()=>banner(String(i+1).padStart(2,'0'),i%2?'#0666da':'#ee3929',d))
      const a=w*.5*d,b=a+1.95*d
      const arm=group(g)
      arms.push({arm,x:x+a})
      for(const u of [a,b]){
        tube(arm,u,1.5,0,.052,.062,3.25,color)
        tube(arm,u,.66,0,.064,.064,.289,ivory)
        tube(arm,u,3.14,0,.067,.067,.142,ivory)
      }
      plane(arm,(a+b)*.5,2.39,0,1.95,1.08,flag)
      if(active.id===2){
        const lamp=new T.MeshBasicMaterial({color:0xffb13d})
        lamps.push(lamp)
        mesh(arm,new T.SphereGeometry(.195,10,6),lamp,a,3.31,0)
        flare(arm,a,3.31,0,2.4,0xffa432)
      }
      combine(arm)
    }
    const strip=box(g,0,.026,0,w,.033,.39,color)
    strip.rotation.x=pitch(s)
    combine(g)
    const fade=[]
    g.traverse(o=>{
      if(o.material){
        o.material.transparent=true
        fade.push(o.material)
      }
    })
    stations.push({g,s,lamps,fade,arms})
  }
  const houses=active.id===0?[[-34,73,.45],[-31,246,.34],[33,580,-.5],[-28,625,.61]]:[]
  houses.push([34,finish-8,-.71],[-34,finish+11,.52],[-17,finish+32,.4],[17,finish+49,-.58],[1,finish+73,-.15])
  const windows=active.id===2?new T.MeshBasicMaterial({color:0x273b57}):null
  for(const [x,s,a] of houses)cabin(scene,x,s,a,windows)
  const animateNet=ribbon(scene)
  const arrive=arch(scene,assets)
  const animateLift=active.id===0?lift(scene):()=>{}
  return (t,r)=>{
    animateNet(r)
    stations.forEach(({g,s,lamps,fade,arms},i)=>{
      g.visible=s>r.s-8&&s<r.s+215
      if(!g.visible)return
      let knocked=false
      for(const {x,arm} of arms){
        const f=postFlex(r,s,x)
        arm.rotation.x=f?(pitch(s)-1.566)*f:0
        if(f)knocked=true
      }
      for(const m of fade)m.opacity=Math.min(1,Math.max(0,1-(r.s-s-(knocked?2:0))/4.3))
      if(g.visible)for(const lamp of lamps)lamp.color.set(r.checks[i]?.hit?0x31ffc4:0xffb13d)
    })
    if(windows)windows.color.set(r.finished&&stormLeft(r)>=0?0xffdc75:0x273b57)
    arrive(r);special(t,r);extra(t,r);animateLift(t,r.s)
  }
}
