import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Batch only rigid siblings. Every joint, outfit and board keeps its own
// transform and visibility. Dyeable materials stay live when changing kits.
export function batchRider(root){
  const paint=new T.MeshStandardMaterial({roughness:.78,vertexColors:true})
  const groups=[]
  root.traverse(o=>{if(o.isGroup)groups.push(o)})
  for(const group of groups){
    const batches=new Map()
    for(const o of group.children){
      const m=o.material
      if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.morphTargetInfluences||
          !o.visible||!o.castShadow||o.children.length||!m.isMeshStandardMaterial||
          m.vertexColors||m.transparent||m.map||m.side!==T.FrontSide||
          o.geometry.attributes.position.usage!==T.StaticDrawUsage)continue
      // Only plain colours from the game's fixed palette can be baked.
      const key=m.roughness===.78&&!m.metalness?paint:m
      if(!batches.has(key))batches.set(key,[])
      batches.get(key).push(o)
    }
    for(const [material,parts] of batches){
      if(parts.length<2)continue
      const shapes=parts.map(o=>{
        o.updateMatrix()
        const g=new T.BufferGeometry().copy(o.geometry).applyMatrix4(o.matrix)
        g.deleteAttribute('uv')
        const n=g.attributes.position.count
        if(!g.index)g.setIndex(Array.from({length:n},(_,i)=>i))
        if(material===paint){
          const color=new Float32Array(3*n)
          for(let i=0;i<n;i++)o.material.color.toArray(color,i*3)
          g.setAttribute('color',new T.BufferAttribute(color,3))
        }
        return g
      })
      const geometry=mergeGeometries(shapes)
      for(const shape of shapes)shape.dispose()
      if(!geometry)continue
      const mesh=new T.Mesh(geometry,material)
      mesh.castShadow=true
      group.remove(...parts)
      group.add(mesh)
    }
  }
}
