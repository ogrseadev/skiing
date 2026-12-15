import test from 'node:test'
import assert from 'node:assert/strict'
import {steeringAxis} from '../src/steering.mjs'
import {tick,start} from '../src/race.mjs'

const bounds={left:10,top:35,width:100,height:100}
const axis=(offset,turned=false)=>steeringAxis(turned?60:60+offset,turned?85+offset:85,bounds,turned)
test('small thumb wobble is ignored, larger offsets provide continuous steering',()=>{
  assert.equal(axis(3).steer,0)
  assert.ok(axis(10).steer>0&&axis(10).steer<axis(17).steer)
  assert.equal(axis(-17).steer,-axis(17).steer)
  assert.deepEqual(axis(130),{displacement:31,steer:1})
  assert.deepEqual(axis(-90),{displacement:-31,steer:-1})
})
test('clockwise stage maps physical vertical movement to the same steering',()=>{
  for(const d of [-60,-21,0,7,30,70])assert.deepEqual(axis(d),axis(d,true))
  assert.equal(steeringAxis(10,85,bounds,true).steer,0)
  assert.equal(steeringAxis(60,0,bounds,false).steer,0)
})
test('the skier takes a wider turn with stronger input and recenters on release',()=>{
  const run=d=>{
    const r=start()
    for(let i=0;i<50;i++)tick(r,axis(d).steer)
    return r
  }
  const left=run(-28),gentle=run(12),right=run(28)
  assert.ok(left.x<0&&gentle.x>0&&right.x>gentle.x)
  for(let i=0;i<50;i++)tick(right,0)
  assert.ok(Math.abs(right.edge)<.001)
})
