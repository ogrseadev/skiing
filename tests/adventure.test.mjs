import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,objectives} from '../src/maps.mjs'
import {crossObjects,objectX,stormLeft,stormLimit} from '../src/adventure.mjs'
import {start,tick,pilot,step} from '../src/race.mjs'
import {kitFor,options} from '../src/kit.mjs'
import {platform} from '../src/platform.mjs'

function ride(map,board=0,brake=false,keys=false){
  const r=start(map,kitFor({board}))
  let key=0
  for(let i=0;i<20000&&!r.finished;i++){
    const u=pilot(r)
    if(i%12===0)key=Math.abs(u)>.3?Math.sign(u):0
    tick(r,keys?key:u,brake)
  }
  assert.ok(r.finished)
  return r
}
for(const [board,name] of options.board.entries()){
  test(name+' can earn all nine stars with 200 ms digital steering',()=>{
    for(const m of maps){
      const r=ride(m,board,false,true)
      assert.ok(objectives(r).every(g=>g.ok),m.name)
      assert.equal(r.hits,m.gates.length)
      assert.ok(r.events.every((e,i)=>!i||e.index>r.events[i-1].index))
    }
  })
}
test('snowboard steering differs, colour and clothing leave the run unchanged',()=>{
  const a=start(),b=start(maps[0],kitFor({board:1})),c=start(maps[0],kitFor({rider:1,color:4,jacket:2,trail:1},[true]))
  for(let k=0;k<17;k++)for(const r of [a,b,c])tick(r,1)
  assert.ok(a.x>b.x)
  assert.equal(a.x,c.x)
  assert.equal(a.yaw,c.yaw)
})
test('magnet attracts nearby embers, expires, and never picks up obstacles or distant embers',()=>{
  const r=start(maps[0])
  const items=r.map.objects
  function cross(i,dx,t){
    const o=items[i]
    r.cursor=i;r.s=o.s+.1;r.x=o.x+dx;r.time=t
    crossObjects(r,r.x,o.s-.1,0,step)
  }
  cross(0,0,1)
  assert.ok(r.magnet>7&&r.magnet<7.02)
  cross(1,8,4);cross(2,10,5);cross(3,8,8);cross(4,1,10)
  assert.equal(r.embers,2)
  assert.equal(ride(maps[0]).embers,15)
})
test('a shield blocks exactly one impact and the next crash costs speed only once',()=>{
  const r=start(maps[2])
  const obstacles=r.map.objects
  function hit(i){
    const o=obstacles[i]
    r.cursor=i;r.s=o.s+.01;r.x=objectX(o,r.time+step*.5)
    crossObjects(r,r.x,o.s-.01,0,step)
  }
  r.speed=22
  hit(0);assert.equal(r.shield,true)
  hit(1);assert.equal(r.speed,22);assert.equal(r.shield,false)
  hit(2);assert.ok(r.speed<13)
  crossObjects(r,r.x,r.s-.02,0,step)
  assert.deepEqual(r.events.map(e=>e.kind),['shield','block','crash'])
  assert.equal(r.bumps,1)
  assert.equal(start(r.map).bumps,0)
  assert.equal(ride(maps[2]).shield,true)
})
test('a moving ball resolves at the crossing time instead of its static origin',()=>{
  const r=start(maps[2]),ball=r.map.objects[1]
  r.s=ball.s+.01;r.x=ball.x;r.cursor=1
  r.time=(Math.PI*20*2+Math.PI/2-ball.s)/1.26-step/2
  assert.ok(objectX(ball,r.time)-r.x>4.9)
  crossObjects(r,r.x,ball.s-.01,0,step)
  assert.equal(r.bumps,0)
})
test('boost extends flight and a clean jump clears the ice, braking early can hit it',()=>{
  const m=maps[1]
  const fast=ride(m),normal=ride({...m,objects:m.objects.filter(o=>o.kind!=='boost')}),slow=ride(m,0,true)
  assert.equal(fast.events.filter(e=>e.kind==='boost').length,3)
  assert.equal(fast.bumps,0)
  assert.ok(fast.flights.every((f,i)=>f.distance>normal.flights[i].distance))
  assert.equal(slow.bumps,3)
  assert.ok(slow.events.filter(e=>e.kind==='crash').every(e=>e.source==='rock'))
})
test('storm uses the displayed time including missed gates and still allows a late finish',()=>{
  const r=ride(maps[2])
  r.time=stormLimit-2+.004;r.penalty=2
  assert.equal(stormLeft(r),0)
  assert.ok(objectives(r)[2].ok)
  r.time+=.002
  assert.equal(stormLeft(r),-.01)
  assert.deepEqual(objectives(r).map(g=>g.ok),[true,true,false])
})
test('saved looks round trip and only earned trails survive validation',async()=>{
  const store=new Map(),api=await platform({localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}},false)
  assert.deepEqual(await api.load(),[])
  const look={board:1,rider:2,jacket:1,color:4,trail:3}
  await api.store([{}, {}, {stars:[true,true,true]},look])
  const data=await api.load()
  assert.deepEqual(kitFor(data[3],data.slice(0,3).map(entry=>entry.stars?.[2])),look)
  assert.equal(kitFor(look,[true,true,false]).trail,0)
  assert.deepEqual(kitFor({board:-1,rider:7,jacket:'2',color:27,trail:9}),kitFor())
})
