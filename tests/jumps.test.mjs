import test from 'node:test'
import assert from 'node:assert/strict'
import {start,tick,pilot,step} from '../src/race.mjs'
import {maps,mastery,objectives,ground} from '../src/maps.mjs'
import {kitFor} from '../src/kit.mjs'
import {demoDash,objectX,stormLeft,crossObjects} from '../src/adventure.mjs'
import {jump,canJump,crossTrial,approach,demoJump} from '../src/jumps.mjs'
import {stride,boot} from '../src/stride.mjs'
import {soundEvents,sample} from '../src/foley.mjs'

test('start alternates the supporting ski, boot lead, hips and arm swing',()=>{
  const r=start()
  const poses=[]
  for(let i=0;i<86;i++){
    tick(r)
    const p=stride(r)
    poses.push({p,left:boot(p,-1,0),right:boot(p,1,0)})
  }
  for(const d of [1,-1]){
    assert.ok(poses.some(({p})=>p.hipX*d>.11&&p.shift*d>.8&&boot(p,-d,0).raised&&!boot(p,d,0).raised))
    assert.ok(poses.some(({left,right,p})=>(right.z-left.z)*d>.38&&p.swing*d>.8))
    assert.ok(r.track.some(t=>t.cuts[d===1?1:0]===null))
  }
  assert.ok(poses.every(({left,right})=>!left.raised||!right.raised))
  assert.ok(r.track.some(t=>t.cuts[1]-t.cuts[0]>.5&&t.cuts.every(Number.isFinite)))
})
test('a sustained carve changes foot lead, braking widens skis and snowboard bindings stay fixed',()=>{
  for(const board of [0,1]){
    const r=start(maps[0],kitFor({board})),read=()=>[-1,1].map(d=>boot(stride(r),d,r.brake))
    for(let i=0;i<270;i++)tick(r)
    const straight=read()
    for(let i=0;i<24;i++)tick(r,1)
    const curve=read()
    assert.ok(stride(r).hipX>.15)
    for(let i=0;i<24;i++)tick(r,0,true)
    const brake=read()
    if(board){
      assert.deepEqual(straight,curve);assert.deepEqual(straight,brake)
    }else{
      assert.ok(curve[0].z-curve[1].z>.14)
      assert.ok(brake[1].x>straight[1].x+.1)
    }
  }
})
test('jump has a windup, tracked air, one landing, recovery, and no double jump',()=>{
  const r=start(),read=soundEvents(),sounds=[]
  const advance=()=>{tick(r);read(r,k=>sounds.push(k))}
  assert.ok(jump(r));assert.equal(jump(r),false)
  for(let i=0;i<5;i++)advance()
  assert.ok(!r.air&&stride(r).compression>.75)
  let peak=0
  for(let i=0;i<72;i++){
    advance()
    peak=Math.max(peak,r.lift)
    assert.equal(jump(r),false)
    assert.ok(Math.abs(r.y-ground(r.map,r.s)-r.lift)<1e-6)
  }
  assert.ok(peak>1.5&&peak<1.6)
  assert.ok(!r.air&&r.distance>5&&r.landed>1)
  assert.ok(r.track.some(t=>t.air&&t.y-ground(r.map,t.s)>1.5))
  assert.equal(r.flights.length,0)
  for(let i=0;i<21;i++)advance()
  assert.ok(jump(r))
  for(const k of ['takeoff','landing'])assert.equal(sounds.filter(n=>n===k).length,1)
})
test('grounded snow costs speed once, a bypass costs nothing and a late hop misses',()=>{
  for(const [x,y,drag] of [[0,0,true],[4,0,false],[0,.77,false]]){
    const r=start(),o=r.map.trials[0]
    r.s=o.s+.08;r.speed=20;r.x=o.x+x;r.lift=y;r.shield=true
    for(let i=0;i<2;i++)crossTrial(r,r.x,o.s-.08,y,step)
    assert.equal(r.tokens,0);assert.equal(r.attempts.length,1)
    assert.equal(r.attempts[0].drag,drag);assert.equal(r.shield,true)
    assert.equal(r.speed,drag?20*.82:20)
  }
})
test('the timed jump clears a low log, not a tall rock',()=>{
  for(const [kind,height] of [['log',1.1],['rock',2]]){
    const r=start({...maps[0],objects:[{kind,height,width:5,x:0,s:43}]})
    while(r.s<43){
      const eta=(43-r.s)/r.vs
      if(eta<=.67&&eta>.5)jump(r)
      tick(r)
    }
    assert.equal(r.bumps,kind==='log'?0:1)
  }
})
test('feather extends attraction and adds a speed kick only while active',()=>{
  const r=start(),o=r.map.trials[0]
  r.s=o.s+.1;r.x=o.x;r.lift=1.55;r.time=4
  crossTrial(r,o.x,o.s-.1,1.55,step)
  assert.equal(r.tokens,1);assert.ok(r.feather>9)
  const collect=(index,t,offset)=>{
    const item=r.map.objects[index]
    r.time=t;r.s=item.s+.05;r.cursor=index;r.x=item.x+offset;r.lift=0
    crossObjects(r,r.x,item.s-.05,0,step)
  }
  r.speed=17
  collect(1,5,12);assert.equal(r.embers,1);assert.ok(r.speed>18)
  const v=r.speed
  collect(2,10,12);assert.equal(r.embers,1)
  collect(3,10,0);assert.equal(r.embers,2);assert.equal(r.speed,v)
})
test('moving crystal is judged at crossing time and adds time without changing the clock or penalty',()=>{
  const r=start(maps[2]),o=r.map.trials[0]
  r.s=o.s+.1;r.lift=1.51;r.time=10;r.penalty=6
  r.x=objectX(o,10+step/2)
  const before=stormLeft(r)
  crossTrial(r,r.x,o.s-.1,1.51,step)
  assert.equal(stormLeft(r),before+2)
  assert.ok(r.attempts[0].perfect)
  assert.equal(r.time,10);assert.equal(r.penalty,6)
  assert.equal(start(maps[2]).bonus,0)
})
test('repeat input cannot hijack an automatic ramp or finish in midair',()=>{
  for(const map of maps){
    const r=start(map)
    for(let i=0;i<13000&&!r.finished;i++){
      jump(r)
      tick(r,pilot(r))
      assert.ok(!r.hop||!map.jumps.some(j=>r.s>j.s-21&&r.s<j.s))
    }
    assert.ok(r.finished&&!r.air&&!canJump(r))
    assert.equal(r.flights.length,map.jumps.length)
  }
})
for(const m of maps)test(m.name+' both boards can win S with ordinary inputs, and basic stars are still separate',()=>{
  for(const board of [0,1])for(const useJump of [false,true]){
    const r=start(m,kitFor({board})),read=soundEvents(),sounds=[]
    for(let i=0;i<10000&&!r.finished;i++){
      if(useJump)demoJump(r)
      demoDash(r)
      tick(r,pilot(r));read(r,name=>sounds.push(name))
    }
    assert.ok(r.finished&&objectives(r).every(g=>g.ok))
    assert.equal(approach(r),null)
    assert.equal(r.tokens,useJump?m.trials.length:0)
    assert.equal(mastery(r),useJump)
    assert.equal(sounds.filter(name=>name===m.trials[0].kind).length,r.tokens)
    assert.equal(sounds.filter(name=>name==='landing').length,r.tokens+m.jumps.length)
    for(const cue of new Set(sounds))assert.ok(sample(cue).every(n=>Number.isFinite(n)&&Math.abs(n)<=1))
    if(useJump){
      r.bumps=1;assert.equal(mastery(r),false)
      r.bumps=0;r.hits--;assert.equal(mastery(r),false)
    }
  }
})
