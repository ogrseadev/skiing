import * as T from 'three'
import {mesh} from './primitives.mjs'

// Independently lit spurs bridge the photographed skyline and the fog at
// the end of the playable mesh. Geometry is built once, outside the race loop.
export function foothills(scene,light,map){
  const group=new T.Group()
  scene.add(group)
  const {sin,cos,abs}=Math
  const smooth=T.MathUtils.smoothstep
  const palettes=[
    [0x6185a5,0xe0edfc,0xc3d4e5],
    [0x986d6b,0xffedc3,0xfcdac3],
    [0x3b4d7b,0xb4bada,0x8499c7]
  ].map(p=>p.map(c=>new T.Color(c)))
  const layers=[0,1].map(k=>{
    const width=light?320:580,rows=light?18:34
    const geo=new T.PlaneGeometry(1,1,width,rows),p=geo.attributes.position
    const radius=k?1550:2740,seed=k*4.15
    const colors=palettes.map(()=>new T.BufferAttribute(new Float32Array(p.count*3),3))
    for(let i=0;i<=width;i++){
      const u=2*i/width-1
      // Concentrate mesh density in the playable field of view.
      const a=u*(1.39+u*u*.82),shoulder=smooth(abs(a),.06,.79)
      const step=(.086+.015*k)*sin(4*a+seed)
      const peak=-.175-.079*k+shoulder*.073+.024*sin(6*a+seed)+.022*cos(12*a+seed)
      for(let j=0;j<=rows;j++){
        const t=j/rows,b=a+t*(step+.029*sin(25*a+seed))+.007*sin(49*a+11*t)
        let ridge=0
        for(let l=0;l<5;l++){
          const freq=2**l
          ridge+=(.57-abs(sin(19*freq*b+seed+t*freq)*.78+.25*sin(33*freq*b+17*t)))/freq
        }
        const elev=peak+.016*ridge-.43*t
        const d=radius*(1-.25*t+.015*sin(17*a+seed)-.016*ridge)
        const x=.386+(k?-1:1)*.21*sin(a*1.68+.14*k)
        geo.attributes.uv.setXY(j*(width+1)+i,x,.448-(peak-elev)*.79)
        p.setXYZ(j*(width+1)+i,d*sin(a),elev*radius,-d*cos(a))
      }
    }
    geo.computeVertexNormals()
    const n=geo.attributes.normal
    const c=new T.Color()
    for(let i=0;i<p.count;i++){
      const x=n.getX(i),y=n.getY(i),z=n.getZ(i),height=p.getY(i)/radius
      const snow=smooth(y,.28,.84)
      const valley=1-smooth(height,-.36,-.17)
      for(let id=0;id<3;id++){
        const [shadow,sun,fog]=palettes[id]
        const shade=smooth((id===1?x:-x)*.69+y*.56+z*.23,-.24,.91)
        const air=(k?.39:.56)+(id===2?.03:.074)
        c.copy(shadow).lerp(sun,(.25+.62*snow)*(.18+.57*shade))
        c.lerp(fog,air+(1-air)*valley)
        colors[id].setXYZ(i,c.r,c.g,c.b)
      }
    }
    geo.setAttribute('color',colors[0])
    // Pick up fine rock and snow variation from the middle slopes of the same
    // CC0 panorama. Fade that detail, too, where the valley disappears in mist.
    const mat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide})
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        float relief = texture2D(map,vMapUv).g;
        diffuseColor.rgb *= 1.+(relief-.47)*.58*smoothstep(.313,.445,vMapUv.y);
      `)
    }
    const m=mesh(group,geo,mat)
    return {colors,m}
  })
  let previous
  return (lens,id,yaw)=>{
    group.rotation.y=-yaw
    group.position.copy(lens.position).multiplyScalar(.81).applyAxisAngle(group.up,-yaw)
    if(previous===id)return
    for(const {m,colors} of layers)m.geometry.setAttribute('color',colors[id])
    previous=id
  }
}
