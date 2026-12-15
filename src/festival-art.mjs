import * as T from 'three'
import {box,group,mesh,plane,rod,texture,tube,rng,courseAsset} from './primitives.mjs'
import {active,floorY,snow,edge,finish} from './race.mjs'
import {year,lightGates} from './festival.mjs'
import {combine} from './batch.mjs'
import {flare} from './landmarks.mjs'

const brass=0xffb335,red=0xb81220,wood=0x552431
const ink='"Kaiti SC","STKaiti","KaiTi","Songti SC","SimSun",serif'

// The ribs and the gilded lettering follow the curved paper along the entire lathe.
function paper(label){
  return texture(1024,320,(c,w,h)=>{
    const cloth=c.createLinearGradient(0,0,0,h)
    for(const [at,color] of [[0,'#850718'],[.2,'#dd1725'],[.54,'#ff4129'],[.79,'#eb1924'],[1,'#86071b']])cloth.addColorStop(at,color)
    c.fillStyle=cloth;c.fillRect(0,0,w,h)
    for(let i=0;i<24;i++){
      const x=i*w/24,pleat=c.createLinearGradient(x,0,x+w/24,0)
      pleat.addColorStop(0,'#6a000882');pleat.addColorStop(.14,'#e4501812')
      pleat.addColorStop(.6,'#ffbd4e32');pleat.addColorStop(1,'#6104156b')
      c.fillStyle=pleat;c.fillRect(x,0,w/24+1,h)
    }
    for(const y of [17,27,290,300]){
      c.fillStyle='#ffd15b';c.fillRect(0,y,w,4)
    }
    for(const x of [256,768]){
      c.save();c.translate(x,161)
      c.strokeStyle='#ffb84d';c.lineWidth=3
      for(const r of [72,81]){
        c.beginPath();c.moveTo(0,-r);c.lineTo(r,0);c.lineTo(0,r);c.lineTo(-r,0);c.closePath();c.stroke()
      }
      c.restore()
    }
    c.textAlign='center';c.textBaseline='middle'
    c.font=label==='福'?'bold 162px '+ink:'900 208px Arial'
    c.shadowColor='#941119';c.shadowBlur=5;c.shadowOffsetY=6
    c.fillStyle='#fff0a1';c.fillText(label,512,label==='福'?167:176)
  })
}

export function packetArt(){
  const seal=texture(256,320,(c,w,h)=>{
    const color=c.createLinearGradient(0,0,w,h)
    color.addColorStop(0,'#ff5236');color.addColorStop(.45,'#e31623');color.addColorStop(1,'#a00416')
    c.fillStyle=color;c.fillRect(0,0,w,h)
    c.lineWidth=6;c.strokeStyle='#ffcd58';c.strokeRect(9,9,w-18,h-18)
    c.fillStyle='#ff4632';c.beginPath();c.moveTo(12,12);c.lineTo(w-12,12)
    c.lineTo(w-12,44);c.quadraticCurveTo(w/2,167,12,44);c.fill();c.stroke()
    c.beginPath();c.arc(128,170,91,0,Math.PI*2);c.fillStyle='#ffce5e';c.fill()
    c.textBaseline='middle';c.textAlign='center';c.fillStyle='#a5081d';c.font='bold 146px '+ink
    c.fillText('福',128,178)
    for(const d of [-1,1])for(let i=0;i<3;i++){
      c.beginPath();c.arc(128+d*92,311,i*13+15,Math.PI,Math.PI*2);c.stroke()
    }
  })
  return p=>{
    box(p,0,0,0,1.19,1.48,.13,brass)
    plane(p,0,0,.07,1.19,1.48,seal)
    flare(p,0,0,-.18,3.86,0xff9e2f)
  }
}
function ornament(parent,x,y,z,scale){
  const knot=group(parent,x,y,z)
  knot.scale.setScalar(scale)
  for(const side of [-1,1]){
    box(knot,.17*side,0,0,.5,.5,.15,red).rotation.z=Math.PI/4
    box(knot,0,.18*side,.04,.46,.46,.13,red).rotation.z=Math.PI/4
    box(knot,.105*side,-.86,0,.115,.85,.13,red)
    box(knot,.105*side,-.54,0,.135,.12,.14,brass)
  }
  box(knot,0,0,.13,.39,.39,.1,brass).rotation.z=Math.PI/4
  box(knot,0,0,.185,.25,.25,.03,red).rotation.z=Math.PI/4
  combine(knot)
}
function skyLanterns(world,light){
  const rand=rng(Number(year))
  const geo=new T.CylinderGeometry(.59,.41,1.48,8,3,true)
  const map=texture(64,96,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#cf1d08');g.addColorStop(.49,'#ff6720');g.addColorStop(.91,'#fff293');g.addColorStop(1,'#f56f0f')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.fillStyle='#9f1914';c.fillRect(0,h-4,w,4)
  })
  const count=light?40:76
  const lanterns=new T.InstancedMesh(geo,new T.MeshBasicMaterial({map,side:T.DoubleSide}),count)
  lanterns.frustumCulled=false
  world.add(lanterns)
  const positions=Array.from({length:count},(_,i)=>{
    const s=43+rand()*(finish+48)
    return {x:(i%2?1:-1)*(13+rand()*53),y:floorY(s)+9+rand()*28,z:-s,k:.82+rand()*.86}
  })
  const dummy=new T.Object3D()
  return (s,t)=>{
    let n=0
    for(const p of positions){
      if(-p.z<s||-p.z>s+185)continue
      dummy.position.set(p.x+2*Math.sin(.32*t+p.z),p.y+.23*t,p.z)
      dummy.scale.setScalar(p.k)
      dummy.rotation.z=.108*Math.cos(p.z+.68*t)
      dummy.updateMatrix();lanterns.setMatrixAt(n++,dummy.matrix)
    }
    lanterns.count=n;lanterns.instanceMatrix.needsUpdate=true
  }
}
export function festivalArt(world,light,calm,assets){
  const mats=new Map(),rows=[]
  const shade=new T.LatheGeometry([[-.84,.51],[-.76,.71],[-.54,.9],[-.28,.98],[0,1],[.28,.98],[.54,.9],[.76,.71],[.84,.51]].map(([y,x])=>new T.Vector2(x,y)),light?24:40)
  const details=group(world)
  for(const side of [-1,1]){
    tube(details,0,.846*side,0,.53,.53,.104,brass,20)
    tube(details,0,.93*side,0,.425,.425,.09,wood,20)
    tube(details,0,1*side,0,.26,.26,.06,brass,16)
  }
  tube(details,0,-1.19,0,.057,.067,.35,brass)
  tube(details,0,-1.58,0,.124,.168,.57,red)
  tube(details,0,-1.35,0,.138,.145,.095,brass)
  for(let i=-1;i<=1;i++)box(details,i*.071,-1.63,.135,.018,.44,.019,brass)
  combine(details)
  const trim=details.children[0]
  world.remove(details)
  function hang(row,x,y,size,mark='福',height=1.68){
    if(!mats.has(mark))mats.set(mark,new T.MeshBasicMaterial({map:courseAsset(assets,'paper'+mark,()=>paper(mark))}))
    const top=y+height*size
    const pivot=group(row.g,x,top,0)
    pivot.scale.setScalar(size)
    const lantern=group(pivot,0,-height,0)
    mesh(lantern,shade,mats.get(mark)).rotation.y=Math.PI
    lantern.add(trim.clone())
    tube(lantern,0,(height+1)/2,0,.023,.023,height-1,wood,6)
    const glow=flare(lantern,0,0,-.28,4.35,0xff8e18)
    glow.material.opacity=active.id===2?.66:.35
    row.lamps.push(pivot)
  }
  function rowAt(s,x=0){
    const row={s,g:group(world,x,floorY(s),-s),lamps:[]}
    rows.push(row);return row
  }
  // A catenary above the opening run frames the skyline. Supports sit off piste.
  const start=rowAt(16)
  const cord=group(start.g)
  const sag=x=>8.03+.009*x*x
  for(const side of [-1,1])tube(cord,side*24,6.4,0,.166,.219,14.26,wood)
  for(let i=-24;i<24;i++)rod(cord,[i,sag(i),0],[i+1,sag(i+1),0],.034,wood)
  combine(cord)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*3.24
    hang(start,x,sag(x)-2.04,1.24,year[i],2.04/1.24)
  }
  for(const x of [-19,-15.6,-12.1,8.52,11.81,15.6,19]){
    const drop=x>0?2.41:.99
    hang(start,x,sag(x)-drop,.78,'福',drop/.78)
  }
  for(const [n,index] of lightGates(active).entries()){
    const [s,x,w]=active.gates[index]
    const row=rowAt(s,x)
    const frame=group(row.g)
    for(const d of [-1,1]){
      const offset=d*(w*.5+.98)
      tube(frame,offset+d*.97,4.54,0,.06,.08,3.5,wood)
      box(frame,offset+d*.38,6.21,0,1.95,.116,.151,brass)
      hang(row,offset,4.83,.88,year[n],1.56)
    }
    combine(frame)
  }
  // The side lamps have no supports or tassels within the playable strip.
  for(let s=31;s<finish-20;s+=active.id===2?29:44){
    const row=rowAt(s)
    const beam=group(row.g)
    for(const d of [-1,1]){
      const x=d*(edge(d,s)+.65),base=snow(x,s)-floorY(s)
      tube(beam,x,base+2.89,0,.104,.15,6.5,wood,9)
      box(beam,x-d*.62,base+5.83,0,1.83,.116,.17,wood)
      rod(beam,[x,base+5.11,0],[x-d*.76,base+5.83,0],.052,brass)
      hang(row,x-d*1.19,base+4.58,.81,'福',1.54)
    }
    combine(beam)
  }
  const goal=rowAt(finish)
  for(const side of [-1,1])for(const x of [13,16.6,20])hang(goal,x*side,4.22,.96,'福',1.64)
  const sky=active.id?skyLanterns(world,light):null
  if(active.id===1)for(const j of active.jumps){
    const row=rowAt(j.target,j.x)
    for(const d of [-1,1])ornament(row.g,d*3.91,j.y-floorY(j.target),0,1.22)
  }
  return (r,t,gear,menu)=>{
    const time=calm?0:t
    for(const row of rows){
      const dist=row.s-r.s
      row.g.visible=!gear&&!(menu&&row===start)&&dist>0&&dist<(light?145:193)
      if(!row.g.visible)continue
      for(const lamp of row.lamps)lamp.rotation.z=.066*Math.sin(1.93*time+lamp.position.x*.36+row.s)
    }
    if(sky)sky(r.s,time)
  }
}
