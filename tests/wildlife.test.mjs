import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {routes,animalAt} from '../src/encounters.mjs'
import {maps} from '../src/maps.mjs'
import {wildlife} from '../src/wildlife.mjs'

test('both quality levels keep solid animal meshes and finite joints throughout a stride',()=>{
  for(const lite of [true,false])for(const slot of ['husky','shepherd','stag','fawn']){
    const map=maps.find(m=>routes[m.id].some(d=>d.slot===slot))
    const d=routes[map.id].find(d=>d.slot===slot)
    const root=new Group(),draw=wildlife(root,slot,lite)
    for(let i=0;i<=16;i++){
      const t=i/16
      draw({map},{...animalAt(map,d,t),moving:i?1:0,phase:t},d,t)
      root.updateMatrixWorld(true)
      root.traverse(o=>{
        assert.ok(o.matrixWorld.elements.every(Number.isFinite))
        if(!o.isMesh)return
        assert.equal(o.material.transparent,false)
        assert.equal(o.material.opacity,1)
        if(!i||!o.frustumCulled){
          for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
        }
      })
    }
  }
})
