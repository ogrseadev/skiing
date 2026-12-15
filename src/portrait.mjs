import * as T from 'three'
import {mesh} from './primitives.mjs'
import {interpolate} from './sculpt.mjs'

const bell=x=>Math.exp(-x*x)
// Full head under the lens. Profiles are chin to crown, with high sampling at
// the nose and lips so the smile stays flush in a three-quarter view.
export function portrait(head,hero){
  const profiles=interpolate([
    [-.194,.01,.018,-.08],[-.189,.053,.057,-.08],[-.172,.088,.099,-.06],
    [-.149,.114,.125,-.037],[-.131,.125,.14,-.026],[-.12,.13,.144,-.024],
    [-.112,.133,.147,-.021],[-.101,.138,.151,-.016],[-.089,.142,.155,-.012],
    [-.079,.145,.16,-.009],[-.068,.147,.164,-.007],[-.046,.15,.17,-.004],
    [-.017,.15,.172,-.002],[.046,.146,.168,.004],[.128,.099,.097,.016]
  ],hero?5:2)
  const n=hero?124:48,g=new T.BufferGeometry(),pos=[],colors=[],indices=[]
  const flush=new T.Color(0xff8c84),upper=new T.Color(0xad4950),lower=new T.Color(0xfa8e89)
  const c=new T.Color()
  for(const [j,[y,w,h,z]] of profiles.entries())for(let i=0;i<=n;i++){
    const a=(i/n-.5)*Math.PI*2,x=w*Math.sin(a),u=Math.abs(x),cos=Math.cos(a)
    const cheek=bell((u-.082)/.048)*bell((y+.085)/.035)
    const tip=bell((y+.073)/.014),nose=bell(x/.022)*bell((y+.048)/.046)
    const wing=bell((u-.021)/.012)*bell((y+.08)/.012)
    const mouth=y+.123-.009*(x/.043)**2
    const lips=bell((mouth+.001)/.011)*bell((x/.041)**2)
    const smile=bell(mouth/.0024)*bell((x/.043)**4)
    const shape=.039*nose+.02*tip*bell(x/.026)+.014*wing+.01*cheek+.009*lips-.002*smile
    pos.push(x,y,z-h*cos-shape*Math.max(0,cos))
    c.set(0xffffff)
    if(cos>0){
      const nostril=bell((u-.015)/.006)*bell((y+.0855)/.003)
      c.lerp(flush,.51*cheek+.27*nose+.22*wing).lerp(mouth>0?upper:lower,lips*.83)
      c.multiplyScalar((1-.73*smile)*(1-.77*nostril)*(1-.19*bell((y+.089)/.008)*bell(x/.032)))
    }
    c.multiplyScalar(.66+.34*Math.max(0,cos)-.26*bell((y+.039)/.022))
    if(cos<.08)c.set(0x273142)
    colors.push(c.r,c.g,c.b)
    if(j&&i){
      const k=j*(n+1)+i
      indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.71})
  mesh(head,g,skin)
  return id=>skin.color.set([0xdb9471,0xfbc09f,0xc97e59][id])
}

// A moulded recess follows the helmet shell rather than a tangent plane.
export function channel(parent,x,z,width,length){
  const g=new T.CircleGeometry(1,22),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const X=x+p.getX(i)*width*.5,Z=z-p.getY(i)*length*.5
    p.setXYZ(i,X,.059+.165*Math.sqrt(Math.max(0,1-(X/.185)**2-(Z/.206)**2)),Z)
  }
  g.computeVertexNormals()
  mesh(parent,g,0x183047)
}
export function plait(parent,d,accent){
  for(let i=0;i<3;i++){
    const line=[]
    for(let j=0;j<=42;j++){
      const t=j/42,a=t*16+2*i*Math.PI/3
      line.push(new T.Vector3(d*(.126+.019*Math.cos(a)+t*.028),-.031-t*.215,.1+.092*t+.015*Math.sin(a)))
    }
    mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(line),38,.019,8,false),[0x492e2a,0x693f2e,0x382428][i])
  }
  mesh(parent,new T.CylinderGeometry(.036,.033,.03,22),accent,.154*d,-.245,.192).rotation.x=-.39
}
