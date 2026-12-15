import * as T from 'three'
import {mesh} from './primitives.mjs'
const v=(...args)=>new T.Vector3(...args)
// Two-bone chain constrained to a bend plane. The two segment lengths need
// not be equal. A collinear pole still has a deterministic perpendicular.
export function joint(a,b,pole,upper,lower=upper){
  const axis=b.clone().sub(a),span=axis.length()
  if(span<1e-7)return a.clone().addScaledVector(pole.clone().normalize(),upper)
  axis.divideScalar(span)
  const bend=pole.clone().addScaledVector(axis,-pole.dot(axis))
  if(bend.lengthSq()<1e-8){
    bend.set(0,Math.abs(axis.y)>.95?0:1,Math.abs(axis.y)>.95?1:0)
    bend.addScaledVector(axis,-bend.dot(axis))
  }
  const along=Math.max(0,Math.min(span,(upper*upper-lower*lower+span*span)/(2*span)))
  return a.clone().addScaledVector(axis,along).addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,upper*upper-along*along)))
}
export function pelvisHeight(pose,height,anchors){
  let y=height
  for(const {ankle,offset} of anchors){
    const dx=pose.hipX+offset.x-ankle.x,dz=pose.hipZ+offset.z-ankle.z
    const reach=ankle.y-offset.y+Math.sqrt(Math.max(.01,.801**2-dx*dx-dz*dz))
    // Smooth minimum preserves a small knee bend through a change of edge.
    const k=Math.max(0,.04-Math.abs(reach-y))
    y=Math.min(y,reach)-k*k/.16
  }
  return y
}
// A continuous cuff-to-shoulder mesh. Rings at the bend bisect the joint;
// the longitudinal direction follows the composed pose each frame.
export function limb(parent,arm,hero){
  const sides=hero?32:16
  const rings=arm?[[-.17,.024],[-.12,.066],[0,.085],[.09,.091],[.19,.092],[.35,.084],[.6,.07],[.66,.069],[.76,.072],[.83,.074],[.92,.069],[1,.068],[1.12,.069],[1.19,.071],[1.32,.067],[1.56,.065],[1.66,.059],[1.68,.057],[1.74,.06],[1.85,.056],[1.88,.053],[2,.049]]:
    [[-.22,.012],[-.16,.071],[-.09,.095],[0,.106],[.18,.111],[.37,.108],[.56,.102],[.78,.095],[.89,.092],[1,.091],[1.13,.086],[1.2,.09],[1.27,.082],[1.48,.089],[1.65,.083],[1.72,.09],[1.76,.086],[1.84,.092],[1.95,.092],[2,.085]]
  // Extra intermediate loops let both sides of a bent joint crease at different heights.
  const profile=[]
  for(let i=0;i<rings.length-1;i++){
    const [u,a]=rings[i],[v,b]=rings[i+1]
    const n=hero?Math.ceil((v-u)*27):1
    for(let j=0;j<n;j++)profile.push([u+(v-u)*j/n,a+(b-a)*j/n])
  }
  profile.push(rings[rings.length-1])
  const pattern=profile.map(([k,radius])=>{
    const crease=Math.exp(-((k-1)**2)*14)+.78*Math.exp(-((k-1.67)**2)*29)
    return Array.from({length:sides},(_,j)=>{
      const theta=j*2*Math.PI/sides,c=Math.cos(theta),s=Math.sin(theta)
      const grain=hero?.019*Math.sin(8*theta+k*4)+crease*(.046*Math.cos(36*k+3*s)+.031*Math.sin(61*k+3*c)):0
      const width=radius*(1+.017*Math.sin(4*theta+7*k)+grain)
      const thigh=arm?0:Math.exp(-((k-.39)**2)*9)
      const pad=arm?0:Math.exp(-((k-.98)**2)*41)
      return [width*c*(arm?1.03:1.02+thigh*.2+pad*.08),width*s*(arm?1.065:1.01+.055*thigh),hero?crease*.006*Math.cos(3*theta+k*8):0]
    })
  })
  const geo=new T.BufferGeometry(),indices=[]
  const points=new T.BufferAttribute(new Float32Array(profile.length*sides*3),3).setUsage(T.DynamicDrawUsage)
  const colors=new T.BufferAttribute(new Float32Array(points.array.length),3)
  for(let i=1;i<profile.length;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides
    indices.push(a-sides,b-sides,b,a-sides,b,a)
  }
  geo.setIndex(indices);geo.setAttribute('position',points);geo.setAttribute('color',colors)
  const object=mesh(parent,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.79}))
  object.frustumCulled=false
  const axis=v(),cross=v(),center=v(),pt=v(),side=v(),base=v()
  function dye(primary,highlight,varsity){
    profile.forEach(([k],i)=>{
      const color=arm?(k>1.85?0x12253e:k>=.66&&k<=.76||k>=1.68&&k<=1.71?(varsity?primary:0xfffaee):k<.19||k>=1.74&&k<1.81?highlight:varsity?0xe7e9ef:primary):
        k>1.83?0x102033:k>.87&&k<1.25?0x1b304b:0x233a52
      for(let j=0;j<sides;j++){
        const col=new T.Color(color)
        const seam=j===sides/4||j===sides*.75
        const side=Math.abs(Math.sin(j*2*Math.PI/sides))
        if(!arm&&side>.75&&k>.33&&k<1.57)col.set(k<.8?0x344d63:0x15283e)
        if(!arm&&side>.8&&k>.41&&k<.5)col.set(0x0e2031)
        if(arm&&side>.82&&k>.25&&k<.55)col.multiplyScalar(.79)
        if(arm&&k>1.47&&k<1.57&&side>.68)col.multiplyScalar(.6)
        if(seam)col.multiplyScalar(.63)
        if(hero)col.multiplyScalar(1+.055*Math.cos(42*k+2*Math.sin(j*.4))+.032*Math.sin(j*9+k*26))
        if(!arm&&k>.82&&k<1.16&&Math.cos(j*2*Math.PI/sides)>.4)col.set(0x304762)
        if(!arm&&k>.47&&k<.72&&seam&&hero)col.set(0x899bb5)
        if(!arm&&k>1.68&&k<1.74)col.multiplyScalar(.48)
        if(Math.abs(k-1.66)<.014||Math.abs(k-.6)<.012)col.multiplyScalar(.71)
        colors.setXYZ(i*sides+j,col.r,col.g,col.b)
      }
    })
    colors.needsUpdate=true
  }
  function pose(a,m,b){
    const first=m.clone().sub(a).normalize(),last=b.clone().sub(m).normalize()
    base.crossVectors(first,last).normalize()
    if(base.lengthSq()<.1)base.set(1,0,0)
    for(const [i,[k]] of profile.entries()){
      const t=Math.max(0,Math.min(1,(k-.72)/.56))
      axis.copy(first).lerp(last,t).normalize()
      cross.crossVectors(base,axis).normalize()
      side.crossVectors(axis,cross)
      if(k<.79)center.copy(a).lerp(m,k)
      else if(k>1.21)center.copy(m).lerp(b,k-1)
      else{
        const f=(k-.79)/.42
        center.copy(m).addScaledVector(first,-.21*(1-f)**2*a.distanceTo(m)).addScaledVector(last,.21*f*f*b.distanceTo(m))
      }
      for(let j=0;j<sides;j++){
        const [x,y,z]=pattern[i][j]
        pt.copy(center).addScaledVector(cross,x).addScaledVector(side,y).addScaledVector(axis,z)
        points.setXYZ(i*sides+j,pt.x,pt.y,pt.z)
      }
    }
    points.needsUpdate=true;geo.computeVertexNormals()
  }
  return {dye,pose}
}
