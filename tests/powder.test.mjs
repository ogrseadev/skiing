import test from 'node:test'
import assert from 'node:assert/strict'
import {scatter} from '../src/powder.mjs'
import {maps,ground} from '../src/maps.mjs'
import {start,tick} from '../src/race.mjs'
import {kitFor} from '../src/kit.mjs'

function evaluate(r,time,lite=false){
  const particles=[]
  scatter(r,time,lite,(...p)=>particles.push(p))
  return particles
}
function sample(board,overrides={}){
  const r=start(maps[0],kitFor({board}))
  tick(r)
  Object.assign(r.track[0],{lean:0,brake:0,speed:19,cuts:[-.18,.18],...overrides})
  return r
}
test('only planted edges shed powder, while crystals from the previous turn keep falling',()=>{
  const r=sample(0)
  const all=evaluate(r,.07)
  assert.ok(all.some(p=>p[6])&&all.some(p=>!p[6]))
  r.track[0].cuts[0]=null
  const single=evaluate(r,.07)
  assert.ok(single.length>0&&single.length<all.length)
  r.track.push({...r.track[0],at:.06,air:true})
  r.brake=1;r.lean=1
  assert.deepEqual(evaluate(r,.07),single)
  assert.equal(evaluate(r,1).length,0)
  r.track[0].cuts[1]=null
  assert.equal(evaluate(r,.07).length,0)
})
test('braking and landing increase the plume on both boards without spawning snow below the surface',()=>{
  for(const board of [0,1])for(const lite of [false,true]){
    const baseline=evaluate(sample(board),.085,lite)
    for(const impulse of [{impact:1},{brake:1}]){
      const burst=evaluate(sample(board,impulse),.085,lite)
      assert.ok(burst.length>baseline.length)
      for(const [x,y,z,diameter,angle,opacity] of burst){
        assert.ok(Number.isFinite(x+y+z+diameter+angle+opacity))
        assert.ok(diameter>0&&opacity>0&&opacity<=1)
        assert.ok(y>ground(maps[0],-z))
      }
    }
  }
})
