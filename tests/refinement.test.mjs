import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {joint} from '../src/rig.mjs'
import {maps,objectives} from '../src/maps.mjs'
import {dash,rushAmount,demoDash} from '../src/adventure.mjs'
import {tick,start,pilot,selectMap,edge,snow,floorY} from '../src/race.mjs'
import {kitFor} from '../src/kit.mjs'
import {ambience,sample,soundEvents,beds} from '../src/foley.mjs'
import {terrainLanes} from '../src/ridge.mjs'

test('a single dash changes ground speed and stays spent when the effect ends',()=>{
  const r=start(),control=start()
  assert.equal(r.charges,1);assert.equal(dash(r),true)
  for(let i=0;i<90;i++){
    assert.equal(dash(r),false)
    tick(r);tick(control)
  }
  assert.ok(r.speed>control.speed+3)
  assert.equal(rushAmount(r),1)
  for(let i=0;i<70;i++)tick(r)
  assert.equal(r.charges,0)
  assert.equal(dash(r),false)
  assert.equal(rushAmount(r),0)
  assert.equal(start().charges,1)
})
test('wings recharge up to two slots and never spend automatically',()=>{
  for(const m of maps){
    const r=start(m)
    while(!r.finished)tick(r,pilot(r))
    assert.equal(r.charges,2)
    assert.equal(r.events.filter(e=>e.kind==='wing').length,2)
    assert.equal(dash(r),false)
    assert.equal(r.charges,2)
  }
})
test('blocked and repeated input never spends another charge',()=>{
  const r=start(maps[1])
  for(let i=0;i<40;i++)tick(r,0,true)
  assert.equal(dash(r),false)
  while(!r.air)tick(r,pilot(r))
  assert.equal(dash(r),false);assert.equal(r.charges,1)
  while(r.charges<2&&!r.finished)tick(r,pilot(r))
  assert.equal(dash(r),true)
  for(let i=0;i<45;i++){tick(r,pilot(r));assert.equal(dash(r),false)}
  assert.equal(r.charges,1)
})
test('unshielded impact cuts off a dash and a shield preserves it',()=>{
  const m=maps[0]
  for(const shield of [false,true]){
    const r=start(m)
    while(r.s<217)tick(r)
    r.shield=shield
    assert.equal(dash(r),true)
    while(r.s<244)tick(r)
    assert.equal(r.shield,false)
    assert.equal(r.dashEnd>r.time,shield)
    assert.equal(r.events.at(-1).kind,shield?'block':'crash')
  }
})
test('both boards complete the demonstration without artificial movement or inventory',()=>{
  for(const m of maps)for(const board of [0,1]){
    const r=start(m,kitFor({board}))
    let n=0
    while(!r.finished&&n++<9000){
      demoDash(r)
      tick(r,pilot(r))
      assert.ok(r.charges>=0&&r.charges<=2)
    }
    assert.ok(objectives(r).every(o=>o.ok))
    assert.equal(r.events.filter(e=>e.kind==='dash').length,3)
  }
})
test('fabric joints preserve segment length while bending in the requested direction',()=>{
  for(const length of [.399,.297])for(const offset of [0,.14,-.16]){
    const a=new Vector3(0,.7,.03),b=new Vector3(offset,.21,0)
    const m=joint(a,b,new Vector3(0,0,-1),length)
    assert.ok(m.z<0)
    assert.ok(Math.abs(a.distanceTo(m)-length)<1e-7)
    assert.ok(Math.abs(b.distanceTo(m)-length)<1e-7)
  }
})
test('dusk terrain stays outside the playable strip, continuous under the side markers',()=>{
  selectMap(2)
  const lanes=terrainLanes(true)
  for(let i=1;i<lanes.length;i++)assert.ok(lanes[i]>lanes[i-1])
  for(let s=0;s<=960;s++)for(const d of [-1,1]){
    const bank=edge(d,s)
    assert.equal(snow(d*21.96,s),floorY(s))
    assert.ok(Math.abs(snow(d*(bank+.005),s)-floorY(s))<.01)
    assert.ok(bank+.85>21.96+1.4)
    for(const x of [bank+.85,bank+12,bank+17,bank+43]){
      assert.ok(Math.abs(snow(d*x,s)-snow(d*x,s+.01))<.72)
    }
  }
  selectMap(0)
})
test('stereo carving follows the skier, and snow contact is silent in flight',()=>{
  const r=start(maps[1])
  for(let i=0;i<40;i++)tick(r,1)
  const edge=ambience(r)[2]
  assert.ok(edge[0]>0&&edge[2]<0)
  while(!r.air)tick(r,pilot(r))
  const [wind,surface,blade]=ambience(r)
  assert.ok(wind[0]>0)
  assert.equal(surface[0],0);assert.equal(blade[0],0)
})
test('takeoff, landing, power-ups and completion each have a bounded sound source',()=>{
  const r=start(maps[1]),cues=[],read=soundEvents()
  while(!r.finished){
    demoDash(r);tick(r,pilot(r));read(r,name=>cues.push(name))
  }
  read(r,name=>cues.push(name))
  for(const name of ['takeoff','landing','ring','boost','dash'])assert.equal(cues.filter(x=>x===name).length,3)
  assert.equal(cues.filter(x=>x==='finish').length,1)
  for(const sound of new Set([...beds,...cues,'launch','miss','crash','block','magnet','shield','light','ember'])){
    const pcm=sample(sound)
    assert.ok(pcm.some(x=>Math.abs(x)>.02))
    assert.ok(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<=1))
  }
})
