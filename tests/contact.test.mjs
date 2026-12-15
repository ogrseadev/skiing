import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,ground} from '../src/maps.mjs'
import {start,tick,step,pilot} from '../src/race.mjs'
import {dash,crossObjects,objectX} from '../src/adventure.mjs'
import {firstContact,netX,postFlex} from '../src/contact.mjs'
import {presence} from '../src/encounters.mjs'
import {soundEvents,sample} from '../src/foley.mjs'
import {kitFor} from '../src/kit.mjs'
import {drawingSize,graphicsOptions,frameBudget} from '../src/quality.mjs'

const aim=(r,x)=>Math.max(-1,Math.min(1,Math.atan2(x-r.x,4+r.speed*.42)*1.6-r.yaw*.66))
const next=(r,s,fn)=>{
  for(let n=0;r.s<s&&n<4000;n++)fn()
  assert.ok(r.s>=s,'failed to advance to '+s)
}

test('swept contacts catch approach and lateral crossings, including the trailing edge',()=>{
  const r=start(maps[0]),log=r.map.objects.find(o=>o.kind==='log')
  r.x=log.x;r.s=log.s+4
  const hit=firstContact(r,log,log.x,log.s-4,0,log.x,log.x)
  assert.ok(hit.fraction>0&&hit.fraction<.5)
  r.lift=1.63
  assert.equal(firstContact(r,log,log.x,log.s-4,1.63,log.x,log.x),null)
  const ball=maps[2].objects[1]
  r.map=maps[2];r.s=ball.s+.7;r.x=0;r.lift=0
  assert.ok(firstContact(r,ball,0,ball.s+.4,0,-4,4))
  assert.equal(firstContact(r,ball,0,ball.s+.4,0,-4,-2.9),null)
})

test('shattering a snowball uses a dash, shield or speed in that order, exactly once',()=>{
  for(const ability of ['both','dash','shield','none']){
    const r=start(maps[2]),ball=r.map.objects[1]
    r.cursor=1;r.time=4;r.s=ball.s-3;r.x=objectX(ball,4.05);r.speed=24
    r.shield=ability==='shield'||ability==='both'
    const charged=ability==='dash'||ability==='both'
    if(charged)dash(r)
    const read=soundEvents(),sounds=[]
    for(let k=0;k<20;k++){
      const old=r.s;r.s+=.4
      crossObjects(r,r.x,old,0,step)
      read(r,name=>sounds.push(name))
      r.time+=step
    }
    const hits=r.events.filter(e=>e.source==='ball')
    assert.equal(hits.length,1)
    assert.ok(hits[0].at<4+3*step/.4)
    assert.equal(hits[0].kind,charged?'smash':ability==='shield'?'block':'crash')
    assert.equal(r.bumps,ability==='none'?1:0)
    assert.equal(r.shield,ability==='both')
    assert.equal(r.speed===24,ability!=='none')
    assert.equal(sounds.filter(k=>['smash','powderHit'].includes(k)).length,1)
    for(const name of sounds)assert.ok(sample(name).every(Number.isFinite))
  }
})

test('a real approach breaks the log before its centre and kicks up debris only once',()=>{
  const r=start(maps[0]),log=r.map.objects.find(o=>o.kind==='log')
  const sounds=[],read=soundEvents()
  let first
  next(r,173,()=>{
    tick(r,aim(r,log.x));read(r,k=>sounds.push(k))
    if(r.bumps&&!first)first=r.s
  })
  assert.ok(first<log.s-.7)
  assert.equal(r.bumps,1)
  assert.equal(sounds.filter(k=>k==='splinter').length,1)
  assert.equal(r.events.filter(e=>e.source==='log').length,1)
})

test('a rock constrains both approach directions, never teleports or locks the skier',()=>{
  for(const dx of [-.15,.15])for(const board of [0,1]){
    const r=start(maps[2],kitFor({board})),rock=r.map.objects.find(o=>o.kind==='rock')
    let contact=false
    next(r,154,()=>{
      const {x,s}=r
      tick(r,aim(r,r.s<99?9:rock.x+dx))
      assert.ok(Math.abs(x-r.x)<.47)
      assert.ok(r.s>=s)
      if(r.deflection)contact=true
      if(Math.abs(r.s-rock.s)<1.4)assert.ok(Math.abs(r.x-rock.x)>rock.width*.5+.5)
      assert.ok(r.y>=ground(r.map,r.s)-1e-6)
    })
    assert.ok(contact)
    assert.equal(r.deflection,null)
    assert.equal(r.events.filter(e=>e.source==='rock').length,1)
  }
})

test('gate hinges and safety nets react once without consuming health or a shield',()=>{
  const r=start(maps[0])
  r.shield=true
  next(r,61,()=>tick(r,aim(r,-7)))
  assert.equal(r.touches.filter(e=>e.source==='post').length,1)
  assert.ok(postFlex(r,60,-7)>.95)
  next(r,70,()=>tick(r))
  assert.equal(postFlex(r,60,-7),0)
  assert.equal(r.shield,true)
  const rail=start(maps[0],kitFor({board:1}))
  next(rail,218,()=>tick(rail,rail.s>188?-1:pilot(rail)))
  assert.equal(rail.touches.filter(e=>e.source==='net').length,1)
  assert.ok(rail.track.every(t=>Math.abs(t.x)<=netX-.71))
  assert.equal(rail.bumps,0)
})

test('following a rival into contact keeps both visible, separated and moving',()=>{
  const r=start(maps[0]),a=r.visitors[1]
  let frames=0,before=a.s
  next(r,44,()=>{
    tick(r,aim(r,a.x))
    if(Math.abs(a.s-r.s)<1.9){
      assert.ok(Math.abs(a.x-r.x)>1)
      assert.equal(presence(r,1),1)
      frames++
    }
    assert.ok(a.s>before)
    before=a.s
  })
  assert.ok(frames>8)
  assert.equal(r.touches.filter(t=>t.source==='rider').length,1)
  assert.equal(r.bumps,0)
  assert.equal(r.events.some(e=>e.source==='rider'),false)
})

test('mobile and desktop request MSAA, with bounded resolution and hysteresis',()=>{
  for(const lite of [true,false]){
    assert.ok(graphicsOptions(lite).antialias)
    const [w,h]=drawingSize(844,390,3,lite)
    assert.ok(w>1640&&h>758)
    assert.ok(w*h<(lite?2052000:5853000))
    const [x,y]=drawingSize(390,844,3,lite)
    assert.deepEqual([x,y],[h,w])
  }
  const b=frameBudget()
  for(let i=0;i<180;i++)b.sample(1/30)
  assert.equal(b.scale,1)
  b.sample(.11)
  assert.equal(b.scale,1)
  for(let i=0;i<180;i++)b.sample(.05)
  assert.equal(b.scale,.78)
  for(let i=0;i<1100;i++)b.sample(1/60)
  assert.equal(b.scale,1)
})
