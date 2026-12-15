import test from 'node:test'
import assert from 'node:assert/strict'
import {start, tick, pilot, course, finish, clock, compareTime, edge, floorY, snow} from '../src/race.mjs'

function full(steering) {
  const r=start()
  while(!r.finished && r.time<250)tick(r,steering(r))
  assert.equal(r.s,finish)
  assert.equal(r.checks.length,course.length)
  assert.equal(r.hits+r.penalty/2,course.length)
  return r
}

test('preview clears every gate and stops exactly at finish',()=>{
  const r=full(pilot), time=r.time
  assert.equal(r.hits,12)
  assert.ok(time>37 && time<50)
  tick(r,1)
  assert.equal(r.time,time)
  assert.equal(r.track.at(-1).s,finish)
})
test('going straight loses time for each missed gate',()=>{
  const r=full(()=>0)
  assert.deepEqual(r.checks.flatMap((c,i)=>c.hit?[]:[i+1]),[3,4,6,7,8,9,10,11])
  assert.equal(r.penalty,16)
  assert.ok(r.time+r.penalty>full(pilot).time)
})
test('mirrored steering, braking and route boundaries',()=>{
  const l=start(),r=start(),b=start()
  for(let i=0;i<130;i++){tick(l,-1);tick(r,1);tick(b,0,true)}
  assert.equal(l.x,-r.x)
  assert.ok(b.speed<r.speed)
  assert.ok(full(()=>-1).x>=-22)
  assert.ok(full(()=>1).x<=22)
})
test('timing and replay are deterministic',()=>{
  assert.equal(clock(61.12),'01:01.12')
  assert.deepEqual(full(pilot).checks,full(pilot).checks)
})

test('the playable strip stays level sideways and gates fit between the banks',()=>{
  for(let s=0;s<=finish;s++)for(const side of [-1,1]){
    const bank=edge(side,s)
    assert.ok(bank>=22 && bank<34)
    assert.equal(snow(side*22,s),floorY(s))
    assert.equal(snow(side*bank,s),floorY(s))
    assert.ok(Number.isFinite(snow(side*107,s)))
  }
  for(const [s,x,w] of course)assert.ok(Math.abs(x)+w/2+1.95<edge(Math.sign(x),s))
})
test('one result per run, including the same hundredths as the finish clock',()=>{
  const r=full(pilot)
  assert.equal(clock(r.time),'00:'+r.time.toFixed(2))
  const snapshot={...structuredClone({...r,map:null}),map:r.map}
  for(let k=0;k<600;k++)tick(r,-1,true)
  assert.deepEqual(r,snapshot)
  assert.deepEqual(start().checks,[])
})

test('personal best comparisons use the hundredths shown to the player',()=>{
  assert.equal(compareTime(55.5004,null),'')
  assert.equal(compareTime(55.5004,55.5004),'追平个人最佳')
  assert.equal(compareTime(55.5004,55.5038),'追平个人最佳')
  assert.equal(compareTime(55.506,55.5038),'比个人最佳慢 0.01 秒')
  assert.equal(compareTime(41.456,55.5004),'比个人最佳快 14.04 秒')
})
