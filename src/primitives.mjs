import * as T from 'three'
export const rad=Math.PI/180
export function rng(seed) { return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296) }
export function group(parent,x=0,y=0,z=0){
  const o=new T.Group()
  parent.add(o)
  o.position.set(x,y,z)
  return o
}
const palette=new Map()
function mat(color){
  if(color.isMaterial)return color
  if(!palette.has(color))palette.set(color,new T.MeshStandardMaterial({color,roughness:.78}))
  return palette.get(color)
}
export function mesh(p,geometry,color,x=0,y=0,z=0){
  const obj=new T.Mesh(geometry,mat(color))
  obj.position.set(x,y,z)
  p.add(obj)
  return obj
}
const cube=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,16,12)
export function box(p,x,y,z,w,h,d,color){
  const obj=mesh(p,cube,color,x,y,z);obj.scale.set(w,h,d);return obj
}
export function ball(p,x,y,z,w,h,d,color) {
  const obj=mesh(p,sphere,color,x,y,z);obj.scale.set(w,h,d);return obj
}
export function tube(p,x,y,z,r1,r2,h,color,n=12){
  return mesh(p,new T.CylinderGeometry(r1,r2,h,n),color,x,y,z)
}
const up=new T.Vector3(0,1,0)
export function rod(p,from,to,r,c,bottom=r){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),m=a.clone().lerp(b,.5)
  const o=tube(p,m.x,m.y,m.z,r,bottom,a.distanceTo(b),c)
  o.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
  return o
}
export function texture(w,h,fn){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  fn(canvas.getContext('2d'),w,h)
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
// Only share immutable assets within a view that owns all its courses.
export function courseAsset(cache,key,create){
  if(!cache)return create()
  if(!cache.has(key))cache.set(key,create())
  return cache.get(key)
}
export function plane(p,x,y,z,w,h,map) {
  return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide}),x,y,z)
}
export function tris(parent){
  const pos=[],col=[]
  function tri(a,b,c,color){
    pos.push(...a,...b,...c)
    const v=new T.Color(color)
    for(let i=0;i<3;i++)col.push(v.r,v.g,v.b)
  }
  function bake(material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    return mesh(parent,g,material)
  }
  return {tri,bake}
}
