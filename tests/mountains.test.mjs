import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,objectives,incline,ground} from '../src/maps.mjs'
import {start,tick,pilot,selectMap,active,finish,course,floorY} from '../src/race.mjs'
import {platform} from '../src/platform.mjs'

function ski(map,control=pilot,brake=false){
  const r=start(map)
  for(let n=0;n<20000&&!r.finished;n++){
    tick(r,control(r,n),brake)
    assert.ok(Number.isFinite(r.y)&&r.y>=ground(map,r.s)-.001)
  }
  assert.ok(r.finished)
  return r
}
for(const map of maps){
  test(map.name+' reaches all stars with digital inputs at 200ms intervals',()=>{
    let key=0
    const r=ski(map,(r,i)=>{
      if(i%12===0){
        const turn=pilot(r)
        key=Math.abs(turn)>.3?Math.sign(turn):0
      }
      return key
    })
    assert.equal(r.hits,map.gates.length)
    assert.equal(r.longest,r.hits)
    assert.ok(objectives(r).every(o=>o.ok))
    assert.equal(r.s,map.finish)
  })
  test(map.name+' finishes with penalties and no stuck edges, even under braking',()=>{
    const straight=ski(map,()=>0)
    assert.ok(straight.hits<map.goal)
    assert.equal(straight.penalty,2*(map.gates.length-straight.hits))
    assert.deepEqual(objectives(straight).map(o=>o.ok),[true,false,false])
    for(const d of [-1,1]){
      const r=ski(map,()=>d,true)
      assert.ok(Math.abs(r.x)<=22)
      assert.ok(r.track.length<2816)
      assert.ok(!r.air)
    }
  })
}
test('map switching updates scenery but leaves other simulations intact',()=>{
  const r=start(maps[1])
  for(const i of [0,2,0,1,2,0]){
    selectMap(i)
    assert.equal(active,maps[i]);assert.equal(finish,active.finish);assert.equal(course,active.gates)
    assert.equal(floorY(80),ground(maps[i],80))
    for(let k=0;k<300;k++)tick(r,pilot(r))
  }
  assert.equal(r.map,maps[1]);assert.equal(r.rings,2)
})
test('three distinct takeoffs, ballistic flight, ring hits and landing',()=>{
  const m=maps[1],r=ski(m),slow=ski(m,pilot,true)
  assert.equal(r.flights.length,3)
  assert.equal(r.rings,3)
  assert.equal(slow.rings,0)
  for(const [i,f] of r.flights.entries()){
    assert.ok(f.duration>1&&f.duration<3)
    assert.ok(f.peak>4&&f.peak<12)
    assert.ok(f.distance>slow.flights[i].distance+12)
    assert.ok(r.track.some(t=>t.s>f.lip.s&&t.air))
  }
  const a=start(m)
  while(!a.air)tick(a,pilot(a))
  const vy=a.vy,yaw=a.yaw
  tick(a,-1,true)
  assert.ok(Math.abs(a.vy-vy+9.81/60)<1e-8)
  assert.equal(a.yaw,yaw)
})
test('expert descent has steeper slopes and tighter gate spacing',()=>{
  function steep(m){return Math.max(...Array.from({length:m.finish},(_,s)=>-incline(m,s)*180/Math.PI))}
  assert.ok(steep(maps[0])<17)
  assert.ok(steep(maps[2])>37)
  assert.ok(maps[2].finish/maps[2].gates.length<maps[0].finish/maps[0].gates.length)
})
test('unavailable or old mini-tool storage is never replaced by browser storage',async()=>{
  let calls=0
  const host={get localStorage(){calls++;throw Error('blocked')}}
  for(const buildVersion of [undefined,9450001,9460001]){
    host.xhs={launchOptions:{miniToolEnv:{buildVersion}},miniTool:{getStorage:async()=>{throw Error('denied')},setStorage:async()=>{calls++}}}
    const api=await platform(host,true)
    await assert.rejects(api.load())
    assert.equal(await api.store([]),false)
  }
  assert.equal(calls,0)
})
test('native storage, menu clearance and corrupt data handling',async()=>{
  let data=''
  const miniTool={
    getLaunchOptions:async()=>({miniToolEnv:{buildVersion:9550001}}),
    getStorage:async()=>({data}),setStorage:async req=>{data=req.data},
    getWindowInfo:async()=>({safeArea:{top:35,bottom:830},windowHeight:844,menuButtons:{capsule:{bottom:71}}})
  }
  const host={xhs:{miniTool}}
  const api=await platform(host,true)
  assert.deepEqual(await api.insets(),{top:71,bottom:14,left:0,right:0})
  assert.deepEqual(await api.load(),[])
  assert.ok(await api.store([{best:44}]))
  assert.deepEqual(await api.load(),[{best:44}])
  data='not-json'
  const bad=await platform(host,true)
  await assert.rejects(bad.load())
  assert.equal(await bad.store([]),false)
  assert.equal(data,'not-json')
})

test('releasing the steering key at either edge rotates the tips back toward the course',()=>{
  for(const d of [-1,1]){
    const r=start(maps[2])
    while(Math.abs(r.x)<21)tick(r,d)
    for(let i=0;i<90;i++)tick(r,0)
    assert.ok(Math.abs(r.x)<20)
    assert.ok(Math.abs(r.yaw)<.12)
  }
})
