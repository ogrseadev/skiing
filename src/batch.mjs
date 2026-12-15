import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {mesh} from './primitives.mjs'
// Bake the rigid parts of a single node. Keep animated children and textures intact.
export function combine(g,material){
  g.updateWorldMatrix(true,true)
  const parts=[]
  for(const o of [...g.children]){
    if(o.isMesh && o.material===material && material.vertexColors){
      const geo=o.geometry.clone().applyMatrix4(o.matrix)
      if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
      geo.deleteAttribute('uv')
      parts.push(geo)
      g.remove(o)
      continue
    }
    if(!o.isMesh || o.material.isMeshBasicMaterial || o.material.map || o.material.vertexColors || o.material.transparent)continue
    const geometry=o.geometry.clone()
    if(!geometry.index)geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i))
    geometry.applyMatrix4(o.matrix)
    geometry.deleteAttribute("uv")
    const c=o.material.color, colors=[]
    for(let i=0;i<geometry.attributes.position.count;i++)colors.push(c.r,c.g,c.b)
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    parts.push(geometry)
    g.remove(o)
  }
  if(!parts.length)return
  const obj=mesh(g,mergeGeometries(parts),material||new T.MeshLambertMaterial({vertexColors:true}))
  obj.castShadow=true
  for(const p of parts)p.dispose()
}
