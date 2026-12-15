import {impactArt} from './impact-art.mjs'
import {ballRadius,ballHeight,logRadius} from './contact.mjs'
import {packetArt} from './festival-art.mjs'
import {jumpLines} from './flight-art.mjs'
import * as T from 'three'
import {active,clamp,finish,floorY,pitch} from './race.mjs'
import {group,box,tube,mesh,texture,plane,rod,ball} from './primitives.mjs'
import {attraction,objectX,hazardNames,stormLeft} from './adventure.mjs'
import {flare} from './landmarks.mjs'

const ink=0x122844,safety=0xff4818,ice=0xeafaff
const colors={smash:'#adf8ff',feather:'#ff7529',wind:'#00ecc3',crystal:'#5be4ff',wing:'#bd8bff',dash:'#c599ff',magnet:'#fc3e36',boost:'#00efb6',shield:'#51ccff',ember:'#ffbc19'}
const unlit=color=>new T.MeshBasicMaterial({color})
function icon(kind){
  return texture(192,192,c=>{
    c.lineJoin='round'
    c.arc(96,96,89,0,7);c.fillStyle='#102844';c.fill()
    c.strokeStyle=colors[kind];c.lineWidth=11;c.stroke()
    c.translate(96,96)
    c.fillStyle=c.strokeStyle
    if(kind==='wing'){
      c.fillStyle='#ffffff'
      for(const d of [-1,1]){
        c.beginPath()
        for(const [x,y] of [[4,4],[14,-39],[65,-48],[53,-26],[26,-21],[46,-16],[34,1],[19,2],[27,10],[7,35]])c.lineTo(x*d,y)
        c.fill()
      }
    }else if(kind==='magnet'){
      c.rotate(.42)
      c.lineWidth=26;c.beginPath()
      c.moveTo(-38,-21);c.lineTo(-38,6);c.arc(0,6,38,Math.PI,0,true);c.lineTo(38,-21);c.stroke()
      c.fillStyle='#ffffff'
      for(const d of [-1,1])c.fillRect(d*38-13,-50,26,24)
    }else if(kind==='boost'){
      for(const y of [-18,25]){
        c.beginPath()
        for(const [x,z] of [[-48,-4],[0,-34],[48,-4],[48,25],[0,-3],[-48,25]])c.lineTo(x,y+z)
        c.fill()
      }
    }else{
      c.beginPath();c.moveTo(0,-55);c.lineTo(48,-35);c.quadraticCurveTo(49,37,0,59);c.quadraticCurveTo(-49,37,-48,-35);c.fill()
      c.fillStyle='#ffffff';c.beginPath();c.moveTo(0,-39);c.lineTo(32,-25);c.quadraticCurveTo(33,20,0,42);c.fill()
    }
  })
}
function hazard(p,o){
  if(o.kind==='ball'){
    const b=group(p,0,ballHeight,0)
    const shell=new T.IcosahedronGeometry(ballRadius,5)
    const ps=shell.attributes.position,colors=[]
    for(let j=0;j<ps.count;j++){
      const x=ps.getX(j),y=ps.getY(j),z=ps.getZ(j)
      const crust=.028*Math.sin(4*x+2*y)+.019*Math.sin(11*z-3*y)+.017*Math.cos(8*y-5*x)
      ps.setXYZ(j,x*(1+crust),y*(1+crust),z*(1+crust))
      const colour=new T.Color(0xcbe3fa).lerp(new T.Color(0x7799bf),clamp(.32+crust*9,0,1))
      colors.push(colour.r,colour.g,colour.b)
    }
    shell.computeVertexNormals();shell.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    mesh(b,shell,new T.MeshStandardMaterial({vertexColors:true,roughness:.86}))
    return b
  }
  if(o.kind==='log'){
    const d=o.width*.5
    rod(p,[-d,.46,0],[d,.46,0],.49,0x69351b,logRadius)
    rod(p,[-d+.05,.72,0],[d-.24,.72,0],.286,ice)
    for(const side of [-1,1]){
      const x=side*d
      rod(p,[x,.46,0],[x+.02*side,.46,0],.404,0xd8924c)
      rod(p,[x*.84,.46,0],[x*.59,.46,0],.555,safety)
      rod(p,[x*.777,.46,0],[x*.698,.46,0],.56,ice)
      rod(p,[x*.37,.61,0],[x*.26,1.16,-.087],.088,0x5b3829,.147)
    }
  }else{
    for(const d of [-1,0,1]){
      const h=d===0?1.29:.84
      const rock=mesh(p,new T.DodecahedronGeometry(1),0x3e648b,d*1.28,h*.51,0)
      rock.scale.set(d===0?1.35:.9,h,1.1)
      rock.rotation.set(.14,.76*d,.23*d)
      const cap=mesh(p,new T.DodecahedronGeometry(1),ice,d*1.28,h*1.16,0)
      cap.scale.set(rock.scale.x*.84,.34,.86);cap.rotation.z=d*.22
    }
    for(const d of [-1,1]){
      box(p,d*.7,.85,1.18,1.21,.26,.12,safety).rotation.z=.3*d
    }
  }
}
function beacon(world){
  const g=group(world,9,floorY(finish+28),-finish-28)
  tube(g,0,5.7,0,1.76,3.04,12,ice,16)
  for(let i=0;i<2;i++)tube(g,0,3+5*i,0,2.6-.53*i,2.86-.53*i,2.28,0xe03824,16)
  tube(g,0,11.7,0,2.66,2.12,.64,ink,16)
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7
    tube(g,2.49*Math.sin(a),12.39,2.49*Math.cos(a),.042,.042,1.1,ink,6)
  }
  for(const y of [12.43,12.93])mesh(g,new T.TorusGeometry(2.49,.047,6,42),ink,0,y,0).rotation.x=Math.PI/2
  for(let j=0;j<3;j++){
    const h=1.8+j*3.8,z=3.1-h*.106
    box(g,0,h,z,.81,1.32,.16,ink)
    box(g,0,h,z+.088,.56,1,.03,unlit(0xffd795))
    box(g,0,h,z+.12,.058,1,.05,ink)
  }
  const glass=unlit(0x385377)
  tube(g,0,13.55,0,1.67,1.67,3.1,glass)
  for(let i=0;i<8;i++)tube(g,1.64*Math.sin(i*Math.PI/4),13.55,1.64*Math.cos(i*Math.PI/4),.095,.095,3.1,ink)
  tube(g,0,15.76,0,.16,2.28,1.45,0xff471b,16)
  tube(g,0,16.82,0,.059,.11,1.6,ink)
  const light=group(g,0,13.52,0)
  flare(light,0,0,1.8,17,0xffad37)
  flare(light,0,0,1.8,8,0xfff8bd)
  const beam=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying float strength;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float rim=max(0., dot(normalMatrix*normal,normalize(-p.xyz)));
        strength=pow(rim,1.5)*pow(1.-uv.y,1.6);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying float strength;
      void main(){
        gl_FragColor=vec4(1.,.86,.59,.47*strength);
      }`
  })
  const sweep=group(light)
  for(const d of [-1,1])mesh(sweep,new T.CylinderGeometry(4.4,.71,48,48,14,true),beam,24*d,0,0).rotation.z=-d*Math.PI/2
  return (r,t)=>{
    g.visible=r.s>finish-210
    light.visible=r.finished&&stormLeft(r)>=0
    glass.color.set(light.visible?0xffed95:0x385377)
    sweep.rotation.y=Math.sin(t*2.8)*.84
  }
}
export function adventure(world,light){
  const impacts=impactArt(world,light)
  const markers=jumpLines(world),packet=active.id===0?packetArt():null
  const textures={}
  const shadow=texture(64,64,c=>{
    const gr=c.createRadialGradient(32,32,0,32,32,32)
    gr.addColorStop(0,'#143057a8');gr.addColorStop(1,'#14305700')
    c.fillStyle=gr;c.fillRect(0,0,64,64)
  })
  const nodes=active.objects.map(o=>{
    const base=group(world,o.x,floorY(o.s),-o.s),piece=group(base)
    const danger=!!hazardNames[o.kind]
    const shade=plane(base,0,.07,0,o.width*1.37,danger?3:1.45,shadow)
    shade.material.depthWrite=false;shade.rotation.x=pitch(o.s)-Math.PI/2
    let ball
    if(danger){
      piece.rotation.x=pitch(o.s)
      ball=hazard(piece,o)
      piece.traverse(a=>{if(a.isMesh)a.castShadow=true})
    }else if(o.kind==='ember')packet(piece)
    else{
      const mat=textures[o.kind]||(textures[o.kind]=icon(o.kind))
      plane(piece,0,0,.022,2.56,2.56,mat)
      mesh(piece,new T.TorusGeometry(1.16,.073,8,40),unlit(colors[o.kind]))
      flare(piece,0,0,-.08,3.75,colors[o.kind])
    }
    return {o,base,piece,ball,danger}
  })
  const tower=active.id===2?beacon(world):null
  const shield=group(world)
  // Edge light only, leaving the rider and the gate behind the shield clear.
  const guard=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{pulse:{value:0}},
    vertexShader:`
      varying vec3 N,V;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal;V=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 N,V;
      uniform float pulse;
      void main(){
        vec3 n=normalize(N);
        float edge=1.-clamp(dot(n,normalize(V)),0.,1.);
        float arc=pow(max(0.,sin(atan(n.y,n.x)*3.+pulse)),8.);
        float opacity=.012+pow(edge,2.4)*(.66+arc*.3);
        gl_FragColor=vec4(mix(vec3(.13,.71,1.),vec3(.84,1.,1.),arc),opacity);
      }`
  })
  mesh(shield,new T.SphereGeometry(1.31,52,32),guard)
  const halo=new T.MeshBasicMaterial({color:0xa5e6ff,transparent:true,side:T.DoubleSide,depthWrite:false})
  const wave=mesh(world,new T.RingGeometry(.925,1,64),halo)
  const burst=group(world)
  const sparkMat=unlit(0xffcd22)
  for(let i=0;i<18;i++)mesh(burst,new T.OctahedronGeometry(.072),sparkMat)
  return (t,r)=>{
    markers(r,t)
    impacts(r)
    for(const [i,{o,base,piece,ball,danger}] of nodes.entries()){
      const dz=o.s-r.s
      base.visible=!r.portrait&&dz<138&&(danger?dz> -12:i>=r.cursor)
      if(!base.visible)continue
      if(ball){
        base.position.x=objectX(o,r.time)
        ball.rotation.z=-(base.position.x-o.x)/ballRadius
      }
      if(danger){
        // Keep missed obstacles solid until they are behind the camera.
        // Only the two breakable materials transfer to a debris mesh.
        if(o.kind!=='rock'&&i<r.cursor&&r.events.some(e=>e.index===i))base.visible=false
        continue
      }
      const star=o.kind==='ember'
      const pull=star&&Math.abs(o.x-r.x)<attraction(r,r.time)?clamp(1-dz/12,0,1)**2:0
      piece.position.set((r.x-o.x)*pull,(star?1.12:1.64)+.16*Math.sin(3*t+i)+pull*.37,0)
      // Collapse to the skier at pickup. A missed pickup stays in its lane.
      const near=Math.abs(r.x-o.x)<o.width*.5+.24||pull>0
      piece.scale.setScalar((star?1:.82)*(near?clamp(.18+dz/7,.18,1):1))
      piece.rotation.y=(star?.43:.26)*Math.sin(t*3+i)
      piece.rotation.z=.09*Math.cos(t*3+i)
    }
    shield.visible=r.shield&&!r.portrait
    guard.uniforms.pulse.value=t*1.7
    shield.position.set(r.x,r.y+.94,-r.s)
    shield.rotation.x=pitch(r.s)
    const e=r.events[r.events.length-1]
    const age=e?r.time-e.at:1
    const landing=r.time-r.landed,activation=e&&['block','dash','boost','shield','smash'].includes(e.kind)?age:1
    const phase=Math.min(landing,activation)/.49
    wave.visible=!r.portrait&&phase<1
    if(wave.visible){
      const ground=landing<activation
      wave.position.set(r.x,r.y+(ground?.16:.95),-r.s)
      wave.rotation.x=pitch(r.s)-(ground?Math.PI/2:0)
      wave.scale.setScalar(.55+2.92*Math.sqrt(phase))
      halo.opacity=.7*(1-phase)
      halo.color.set(ground?0xffffff:e.kind==='block'?0x66faff:colors[e.kind])
    }
    burst.visible=!r.portrait&&age<.53&&e?.velocity==null
    if(burst.visible){
      const d=age/.53
      burst.position.set(r.x,r.y+1,-r.s+.4)
      sparkMat.color.set(e.kind==='crash'?0xff571c:e.kind==='block'?0x58dbff:colors[e.kind])
      burst.children.forEach((p,i)=>{
        const a=2.4*i,u=(.46+2.09*d)*(i%3?.87:1.19)
        p.position.set(Math.sin(a)*u,.72*Math.cos(a)*u+.42*d,-d*(i%4))
        p.scale.set(1-d,2.51*(1-d),1-d);p.rotation.z=-a
      })
    }
    if(tower)tower(r,t)
  }
}
