import {fastenings,laminate} from './hardware.mjs'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {joint,limb,pelvisHeight} from './rig.mjs'
import {outerwear} from './tailor.mjs'
import {stride} from './stride.mjs'
import {riderFrame,equipmentFrame,boardFrame} from './kinematics.mjs'
import * as T from 'three'
import {group,box,ball,tube,rod,texture,mesh,plane} from './primitives.mjs'
import {pitch,floorY,clamp} from './race.mjs'
import {palette} from './kit.mjs'
const black=0x10203a, white=0xfff6e3, boot=0x32445a
const up=new T.Vector3(0,1,0)
function snowboard(parent,primary,accent,hero) {
  const deck=group(parent)
  // Rounded nose and tail rise continuously out of the running surface.
  const profile=[[-.94,.024],[-.92,.104],[-.865,.167],[-.78,.19],[-.59,.178],[0,.16],[.59,.178],[.78,.19],[.865,.167],[.92,.104],[.94,.024]]
  const height=z=>.06+Math.max(0,Math.abs(z)-.68)**2*1.8
  for(const [offset,shrink,mat] of [[.018,0,black],[.031,.012,primary]]){
    const vertices=[],indices=[]
    for(const [i,[z,w]] of profile.entries()){
      for(const h of [-offset,offset])for(const side of [-1,1])vertices.push((w-shrink)*side,height(z)+h,-z)
      if(!i)continue
      for(const [a,b] of [[0,1],[1,3],[3,2],[2,0]]){
        const j=i*4
        indices.push(j+a,j+b,j+b-4,j+a,j+b-4,j+a-4)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setIndex(indices);geo.computeVertexNormals()
    mesh(deck,geo,mat)
  }
  if(hero)laminate(deck,profile.map(([z,w])=>[z,w,height(z)+.033]),true,accent)
  for(const d of [-1,1]){
    if(!hero)box(deck,0,.096,d*.563,.326,.009,.192,black)
    if(!hero)for(let n=0;n<2;n++)box(deck,0,.103,d*(.529+n*.067),.30,.007,.035,n?accent:white).rotation.y=.15*d
    box(deck,0,.116,d*.272,.316,.045,.196,black)
  }
  return deck
}
function skis(ski,accent,hero) {
  const p=group(ski),vertices=[],idx=[]
  const rows=[[-1.055,.016,.127],[-1.03,.049,.099],[-.975,.063,.047],[-.88,.064,.024],[-.27,.045,.023],[.14,.045,.024],[.69,.056,.025],[.87,.055,.03],[.92,.036,.039]]
  for(const [i,[z,w,y]] of rows.entries()){
    vertices.push(-w,y,z,w,y,z,-w,y+.035,z,w,y+.035,z)
    if(i)for(const [a,b] of [[1,0],[3,1],[2,3],[0,2]]){
      const n=i*4
      idx.push(n+a,n+b,n+b-4,n+a,n+b-4,n+a-4)
    }
  }
  const end=rows.length*4-4
  idx.push(0,2,3,0,3,1,end,end+3,end+2,end,end+1,end+3)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(idx);g.computeVertexNormals()
  mesh(p,g,new T.MeshStandardMaterial({color:black,side:T.DoubleSide}))
  if(hero)laminate(p,rows.map(([z,w,y])=>[z,w,y+.037]),false,accent)
  else for(const d of [-1,1]){
    box(p,0,.062,.658*d,.099,.006,.34,accent)
    for(let i=0;i<3;i++)box(p,0,.067,d*(.76-.055*i),.096,.005,i===0?.033:.016,i===2?black:white).rotation.y=.18*d
  }
  return p
}
function equipment(facing,d,accent,hero){
  const ski=group(facing),blade=skis(ski,accent,hero)
  const binding=group(ski)
  function pad(p,x,y,z,w,h,l,r,color){
    return mesh(p,new RoundedBoxGeometry(w,h,l,hero?3:1,r),color,x,y,z)
  }
  pad(binding,0,.086,-.012,.127,.042,.367,.014,0x121d32)
  pad(binding,0,.116,-.042,.137,.035,.294,.012,0x617488)
  pad(binding,0,.152,-.058,.136,.091,.273,.036,0x17283a)
  pad(binding,0,.183,-.02,.131,.112,.162,.034,boot).rotation.x=.31
  const heel=group(binding)
  pad(heel,0,.133,.129,.106,.076,.079,.018,boot).rotation.x=.24
  pad(heel,0,.164,.148,.097,.029,.067,.009,accent).rotation.x=-.27
  tube(binding,0,.218,0,.082,.07,.141,boot,24)
  for(const y of [.2,.263]){
    tube(binding,0,y,0,.082,.081,.028,black,24)
    pad(binding,.068*d,y,-.032,.028,.021,.055,.007,0xc7d7e2)
    pad(binding,.081*d,y,-.042,.009,.016,.026,.004,accent)
  }
  const hand=group(facing)
  pad(hand,0,0,.003,.106,.132,.129,.042,black)
  pad(hand,-.035*d,.012,-.049,.056,.07,.088,.022,boot).rotation.z=-.56*d
  if(hero){
    for(const z of [-.12,-.08])pad(binding,0,.197,z,.119,.016,.021,.007,0x607389).rotation.x=.16
    pad(binding,0,.223,.081,.038,.108,.017,.006,0x8a99a9)
    pad(binding,0,.225,.092,.019,.07,.007,.003,black)
    pad(binding,0,.126,-.184,.114,.039,.045,.012,accent)
    for(let i=0;i<4;i++){
      const f=pad(hand,.012*d,.043-i*.029,-.059,.079,.032,.05,.015,i===0?boot:0x203451)
      f.rotation.z=d*.1
    }
    pad(hand,.052*d,.004,.003,.015,.077,.078,.007,boot)
    for(const y of [.008,.029])pad(hand,.061*d,y,.003,.007,.008,.057,.003,accent).rotation.x=-.31
  }
  const pole=group(hand)
  rod(pole,[0,.071,-.031],[0,-.087,.036],.016,boot)
  rod(pole,[0,0,0],[d*.153,-.97,.72],.009,black)
  rod(pole,[d*.01,-.094,.068],[d*.064,-.40,.296],.01,accent)
  const basket=group(pole,d*.134,-.858,.637)
  basket.rotation.x=-.64
  mesh(basket,new T.TorusGeometry(.043,.0065,8,22),black).rotation.x=Math.PI/2
  for(let j=0;j<3;j++)box(basket,0,0,0,.008,.009,.087,black).rotation.y=Math.PI*j/3
  rod(pole,[d*.128,-.826,.614],[d*.135,-.862,.64],.012,accent)
  const fit=hero?fastenings(binding,hand,pole,d,accent):null
  const mount=board=>{heel.visible=!board;fit?.(board)}
  return {ski,blade,hand,pole,d,mount,leg:limb(facing,false,hero),arm:limb(facing,true,hero)}
}
export function skier(world,sky) {
  const hero=!!sky
  const [shell,accent,trim]=Array.from({length:3},()=>new T.MeshStandardMaterial({roughness:.68}))
  const root=group(world),facing=group(root),body=group(facing),suit=group(body)
  const single=snowboard(facing,shell,accent,hero)
  const hips=ball(body,0,-.012,0,.187,.124,.136,0x233a52)
  const coat=outerwear(suit,shell,accent,trim,hero,sky)
  const legs=[-1,1].map(d=>equipment(facing,d,accent,hero))
  root.traverse(o=>{if(o.isMesh)o.castShadow=true})
  const shade=texture(64,64,c=>{
    const gradient=c.createRadialGradient(32,32,0,32,32,32)
    gradient.addColorStop(0,'#152962b0');gradient.addColorStop(1,'#15296200')
    c.fillStyle=gradient;c.fillRect(0,0,64,64)
  })
  const contact=plane(world,0,.016,.03,1.25,2.14,shade)
  contact.material.depthWrite=false
  let lastKit
  const v=(...xyz)=>new T.Vector3(...xyz)
  function poseRider(r,t,idle,spin=0){
    const {kit,s,x,brake}=r,board=kit.board===1
    if(kit!==lastKit){
      lastKit=kit
      const [,main,bright,shade]=palette[kit.color]
      shell.color.set(main);accent.color.set(bright);trim.color.set(shade)
      coat.update(kit);single.visible=board
      for(const {blade,pole,arm,leg,mount} of legs){
        mount(board)
        blade.visible=pole.visible=!board
        arm.dye(main,bright,kit.jacket===2);leg.dye()
      }
    }
    const stumble=clamp(1-(r.time-r.crash)/.54,0,1)
    const latest=r.touches?.[r.touches.length-1]??r.contactHit
    const age=latest?r.time-latest.at:1
    const bump=age>=0&&age<.49?Math.sin(Math.PI*age/.49)*(1-age/.49):0
    const recoil=bump*(latest?.side||0)*(latest?.source==='post'?.46:1)
    const pose=stride(r,idle)
    const {lean,drive,shift,swing,pump,load,crouch,rush,stroke,tuck:style,lift:air,impact,compression,action,spread}=pose
    const frame=riderFrame(r,pose)
    root.position.copy(frame.pos);root.quaternion.copy(frame.q)
    contact.position.set(x,floorY(s)+.043,-s)
    contact.rotation.x=pitch(s)-Math.PI/2
    contact.material.opacity=1-clamp(r.lift/1.4,0,1)*.81
    facing.rotation.y=spin+.12*stumble*Math.sin(23*t)
    const deck=boardFrame(pose)
    single.position.copy(deck.pos);single.quaternion.copy(deck.q)
    const height=pose.hipY-.05*stumble+.005*Math.sin(t*3.12)
    hips.rotation.set(.055*pump,board?1.32+.12*drive*Math.cos(pose.phase):.17*lean-.21*swing,
      (board?.042:-.078)*lean+.048*shift,'YXZ')
    // Both boots are constraints. Lower the pelvis as needed instead of stretching the far leg.
    const anchors=legs.map(({d,ski})=>{
      const binding=equipmentFrame(pose,d,brake)
      ski.position.copy(binding.pos);ski.quaternion.copy(binding.q)
      const ankle=v(0,.225,0).applyQuaternion(ski.quaternion).add(ski.position)
      const offset=v(.099*d,0,0).applyQuaternion(hips.quaternion)
      return {ankle,offset}
    })
    body.position.set(pose.hipX,pelvisHeight(pose,height,anchors),pose.hipZ)
    const twist=.12*style+.69*spread-action.lead
    suit.position.y=.008+.007*drive+.007*Math.sin(3.12*t)
    suit.rotation.set(-.18-.33*crouch+.19*brake-.31*style-.28*rush-.145*pump-.18*compression-.26*stroke+.25*spread,
      .26*lean-twist+.29*swing,-.37*lean+.13*style-.15*shift,'ZXY')
    if(board)suit.rotation.set(-.11-.24*crouch-.27*rush-.16*pump-.39*style-.22*stroke-.21*spread,1.13-twist+.18*lean,-.31*lean+.13*style+.26*stroke,'ZXY')
    suit.rotation.z-=recoil*.41
    suit.rotation.x-=bump*.12
    coat.head.rotation.set(board?.165+.105*crouch:.15+.32*crouch+.21*rush+.12*pump+.13*stroke-.17*style,
      (board?-.98:idle?.25:0)-lean*.29+twist*.54-.22*swing,.119*lean)
    coat.scarf.rotation.set(-.22-.62*crouch-.35*rush,-.08,.14*Math.sin(t*6)-.3)
    for(const [i,{d,hand,pole,arm,leg}] of legs.entries()){
      const {ankle,offset}=anchors[i]
      const hip=offset.add(body.position)
      const knee=joint(hip,ankle,v(board?-1:.45*lean+.22*shift+d*(.13+.17*drive+.18*style+.44*spread),0,board?-.44*d+.23*lean:-1),.414,.395)
      leg.pose(hip,knee,ankle)
      const shoulder=v(d*.193,.42+.021*d*swing+.016*d*lean+.026*stroke,-.027*d*swing).applyQuaternion(suit.quaternion).add(body.position).add(suit.position)
      const reach=board?v(d*(.31+.11*air+.09*brake)-.17*style,-.33+.21*d*lean+.23*d*style+.08*load,-.15-.1*d*drive):
        v(d*(.136+.235*air+.1*brake-.072*rush+.076*drive+.067*Math.abs(lean)),
          -.392+.125*d*lean+.086*crouch+.163*air+.112*d*swing+.063*pump-.083*impact,
          -.175-.117*crouch-.133*rush-.32*d*swing+.124*d*lean+.13*style+.16*compression+.079*load)
      // The shoulders lead, hands draw in for rotation, then extend to spot the landing.
      if(board){
        reach.x+=d*(.14*spread-.28*style-.16*rush)
        reach.y+=.14*stroke*d+.19*spread*d-.22*style
        reach.z+=.2*stroke-.19*style
      }else{
        reach.z+=.54*stroke-.053*rush+.11*spread
        reach.x+=d*(.22*spread-.29*style)
        reach.y+=.18*spread+.06*rush-.1*stroke-.18*style
      }
      reach.applyAxisAngle(up,suit.rotation.y)
      if(board)reach.z-=d*.133*air
      reach.y+=.062*stumble+.14*bump
      reach.x+=.09*recoil
      hand.position.copy(shoulder).add(reach.clampLength(.284,.576))
      const elbow=joint(shoulder,hand.position,v(.48*d,-.86,.9).applyAxisAngle(up,suit.rotation.y),.306,.283)
      arm.pose(shoulder,elbow,hand.position)
      const wrist=hand.position.clone().sub(elbow).normalize()
      hand.rotation.set(-.16+.27*wrist.y-.1*load,-.15*d+.37*suit.rotation.y,-.27*d+.26*wrist.x)
      pole.quaternion.copy(hand.quaternion).invert()
      // In a push the pole plants alongside the leading hand and swings back on release.
      const planted=.638-Math.acos(clamp((hand.position.y-.018)/1.208,0,1))
      const plant=drive*Math.max(0,.5+.62*d*swing)
      const back=-.22-.25*crouch-.22*rush+.17*d*lean+.38*d*swing-.24*style-.36*stroke
      const tilt=Math.min(back,planted)*(1-plant)+planted*plant
      pole.quaternion.multiply(new T.Quaternion().setFromAxisAngle(v(1,0,0),tilt))
    }
  }
  return {pose:poseRider,root,contact}
}
