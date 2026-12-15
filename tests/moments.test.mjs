import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,mastery} from '../src/maps.mjs'
import {start,tick,pilot} from '../src/race.mjs'
import {jump,demoJump} from '../src/jumps.mjs'
import {kitFor} from '../src/kit.mjs'
import {demoDash,stormLimit} from '../src/adventure.mjs'
import {takeMoment,recap,ringTip,scoreRing,forkX} from '../src/moments.mjs'
import {sample} from '../src/foley.mjs'

test('the opening camera captures both boards at the real animal location and does not change the run',()=>{
  for(const board of [0,1])for(const frame of [null,228,240,255]){
    const r=start(maps[0],kitFor({board})),other=start(maps[0],kitFor({board}))
    let shot
    for(let i=0;i<360;i++){
      for(const row of [r,other]){
        if(frame===i)jump(row)
        tick(row)
      }
      const next=takeMoment(r,shot)
      if(next!==shot){
        assert.ok(r.s>=66&&r.s<66.5)
        assert.equal(next.pair,true)
        assert.deepEqual(next.state.visitors[0],r.visitors[0])
        shot=next
      }
    }
    assert.equal(r.charges,frame===240?2:1)
    assert.equal(shot.state.attempts[0].perfect,frame===240)
    assert.notEqual(shot.state.visitors[0].s,r.visitors[0].s)
    assert.deepEqual(r,other)
    if(frame===228)assert.match(recap(r),/晚/)
    if(frame===255)assert.match(recap(r),/早/)
  }
  const r=start(maps[0])
  while(!r.attempts.length)tick(r,0,true)
  assert.equal(takeMoment(r).pair,false)
})

test('the best airborne frame stays frozen and clean centre landings credit at most two charges',()=>{
  const r=start(maps[1])
  let best,checked=false
  while(!r.finished){
    tick(r,pilot(r))
    const frame=takeMoment(r,best)
    if(frame!==best)assert.ok(r.air&&r.trick)
    best=frame
    if(r.flights[0]?.center&&r.air&&r.flights.length===1){
      assert.equal(r.charges,1)
      checked=true
    }
    assert.ok(r.charges<=2)
  }
  assert.ok(checked&&r.flights[0].refill)
  assert.equal(best.state.flights.at(-1).error,Math.min(...r.flights.map(f=>f.error)))
  assert.equal(best.state.flights.at(-1).duration,undefined)
  assert.equal(best.state.finished,false)
  assert.ok(best.state.track.length<=60)
  assert.match(recap(r),/三次正中/)
})

test('correction text distinguishes horizontal and vertical misses, and ring credit uses radial distance',()=>{
  for(const [dx,dy,tip] of [[-4,1,/往右/],[5,1,/往左/],[.2,-4,/保留速度/],[.4,4,/减速/],[.7,.7,/正中/],[1,1,/偏/]]){
    const r={x:dx,y:dy-.91,rings:0}
    const f={lip:{x:0,y:0}}
    scoreRing(r,f)
    assert.equal(f.hit,Math.hypot(dx,dy)<=3.4)
    assert.equal(f.center,Math.hypot(dx,dy)<=1.1)
    assert.match(ringTip(f),tip)
  }
})

test('the green and blue lines both clear gate 11 and the downstream log with either board',()=>{
  const map=maps[2]
  const line=[...map.line.filter(([s])=>s<556),...Array.from({length:65},(_,i)=>[556+i,forkX(map,556+i,true)]),...map.line.filter(([s])=>s>620)]
  for(const board of [0,1])for(const low of [true,false])for(const boost of [false,true]){
    const r=start(low?{...map,line}:map,kitFor({board}))
    while(!r.finished){
      if(boost)demoDash(r)
      if(!low||r.s<540||r.s>640)demoJump(r)
      tick(r,pilot(r))
    }
    assert.equal(r.hits,16)
    assert.equal(r.attempts[2].bypass,low)
    assert.equal(r.attempts[2].got,!low)
    assert.equal(r.attempts[2].drag,false)
    assert.equal(r.bonus,low?6:8)
    assert.ok(!r.events.some(e=>['crash','block'].includes(e.kind)&&[572,620].includes(map.objects[e.index].s)))
    if(!low&&boost)assert.equal(mastery(r),true)
    assert.equal(takeMoment(r).state.s,960)
  }
})

test('a crystal decides the finish only if the unextended time would have been too late',()=>{
  const r=start(maps[2]);r.finished=true;r.bonus=2
  for(const [excess,turn] of [[0,false],[.01,true],[2,true],[2.01,false]]){
    r.time=stormLimit+excess
    assert.equal(recap(r).includes('时晶多给'),turn)
    assert.equal(takeMoment(r).label==='逆转风暴',turn)
  }
  const cue=sample('shutter')
  assert.ok(cue.some(x=>Math.abs(x)>.1)&&cue.every(x=>Number.isFinite(x)&&Math.abs(x)<=1))
})
