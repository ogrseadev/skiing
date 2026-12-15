import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {start,pilot,tick,step} from '../src/race.mjs'
import {maps,ground,mastery} from '../src/maps.mjs'
import {clearance} from '../src/flight.mjs'
import {cycle,modes,trickPose} from '../src/freestyle.mjs'
import {dash,demoDash} from '../src/adventure.mjs'
import {jump,demoJump} from '../src/jumps.mjs'
import {stride} from '../src/stride.mjs'
import {equipmentFrame,riderFrame,boardFrame} from '../src/kinematics.mjs'
import {kitFor} from '../src/kit.mjs'

function launch(mode){
  const r=start()
  r.mode=mode
  for(let i=0;i<135;i++)tick(r)
  assert.ok(jump(r))
  for(let i=0;i<10&&!r.air;i++)tick(r)
  assert.ok(r.air)
  return r
}

test('manual jumps conserve launch velocity, gravity is vertical, steering is buffered until contact',()=>{
  const r=launch('front')
  const {vx,vs,yaw}=r
  const arc=r.trick.arc
  assert.ok(Math.abs(clearance(r.map,arc,arc.duration))<.00001)
  for(let i=0;i<120&&r.air;i++){
    const vy=r.vy
    tick(r,1,true)
    if(!r.air)break
    assert.equal(r.vx,vx)
    assert.equal(r.vs,vs)
    assert.equal(r.yaw,yaw)
    assert.ok(Math.abs(r.vy-vy+9.81*step)<1e-9)
    const t=r.time-arc.start
    assert.ok(Math.abs(r.y-(arc.y+arc.vy*t-4.905*t*t))<1e-9)
  }
  assert.equal(r.y,ground(r.map,r.s))
  assert.equal(r.trick,null)
  assert.equal(r.lastTrick.kind,'front')
  tick(r,1)
  assert.ok(r.yaw>yaw)
})

test('changing the next selection never restarts a rotation or scores twice',()=>{
  const r=launch('spin'),a=r.trick
  cycle(r);assert.equal(r.mode,'front')
  assert.equal(r.trick,a)
  assert.equal(dash(r),false)
  assert.equal(jump(r),false)
  assert.equal(r.stylePoints,0)
  while(r.air)tick(r)
  assert.equal(r.stylePoints,120)
  assert.equal(r.cleanTricks,1)
  for(let i=0;i<23;i++)tick(r)
  assert.equal(r.stylePoints,120)
  assert.equal(jump(r),true)
  while(!r.air)tick(r)
  assert.equal(r.trick.kind,'front')
  r.bumps++
  while(r.air)tick(r)
  assert.equal(r.lastTrick.score,0)
  assert.equal(r.stylePoints,120)
})
test('short jumps downgrade a double spin and a low obstacle on the trajectory blocks flips',()=>{
  const r=launch('double')
  assert.equal(r.trick.kind,'spin')
  const m={...maps[0],objects:[{s:14,kind:'rock',height:2,width:4,x:0}]}
  const a=start(m);a.mode='back'
  while(a.s<8)tick(a)
  jump(a)
  while(!a.air)tick(a)
  assert.equal(a.trick.kind,'straight')
  while(a.air)tick(a)
  assert.equal(a.bumps,1)
  assert.equal(a.stylePoints,0)
})
test('dash shifts from a push into a tuck and eases back to the normal stance',()=>{
  for(const board of [0,1]){
    const r=start(maps[0],kitFor({board}))
    for(let i=0;i<232;i++)tick(r)
    const speed=r.speed
    dash(r)
    for(let i=0;i<17;i++)tick(r)
    assert.ok(stride(r).stroke>.95)
    for(let i=0;i<39;i++)tick(r)
    assert.ok(stride(r).rush>.95&&stride(r).stroke<.001)
    assert.ok(r.speed>speed)
    for(let i=0;i<88;i++)tick(r)
    assert.equal(stride(r).rush,0)
  }
})

// Sample deformed equipment in world coordinates, using the same transforms
// as the rendered boots and deck. This also checks the overhang of the tail.
function inspectContact(r,p,root){
  const board=!!r.kit.board
  for(const d of board?[0]:[-1,1]){
    const f=board?boardFrame(p):equipmentFrame(p,d,r.brake)
    const profile=board?[[-.94,.13],[-.68,.029],[.68,.029],[.94,.13]]:[[-1.055,.127],[-.88,.024],[.92,.039]]
    for(const [z,y] of profile)for(const k of [-1,1]){
      const tip=new Vector3(k*(board?.16:.055),y,z).applyQuaternion(f.q).add(f.pos)
        .applyQuaternion(root.q).add(root.pos)
      const gap=tip.y-ground(r.map,-tip.z)
      assert.ok(gap>=-.002,r.map.name+' @ '+r.s+' m, equipment clearance '+gap)
    }
  }
}
for(const m of maps)test(m.name+' deliberate and automatic moves finish aligned, without changing the racing line',()=>{
  for(const board of [0,1]){
    let reference
    for(const mode of modes){
      const r=start(m,kitFor({board}));r.mode=mode
      let prev,angle=0,action,complete=0
      for(let i=0;i<8000&&!r.finished;i++){
        demoDash(r);demoJump(r);tick(r,pilot(r))
        const p=stride(r),root=riderFrame(r,p)
        if(prev)assert.ok(prev.angleTo(root.q)<.22)
        prev=root.q
        if(r.trick){
          action=r.trick
          const pose=trickPose(r)
          angle=pose.spin+pose.flip
          inspectContact(r,p,root)
          assert.ok(Math.abs(root.q.length()-1)<1e-8)
        }else if(action){
          assert.ok(Math.abs(angle-Math.PI*2*(action.turns+action.flip))<1e-6)
          assert.equal(r.lift,0)
          assert.equal(r.y,ground(m,r.s))
          inspectContact(r,p,root)
          complete++;action=null
        }
      }
      assert.ok(mastery(r))
      assert.equal(complete,m.trials.length+m.jumps.length)
      assert.equal(r.cleanTricks,mode==='straight'?0:complete)
      const outcome=[r.s,r.time,r.rings,r.tokens,r.hits,r.bumps]
      if(!reference)reference=outcome
      assert.deepEqual(outcome,reference)
    }
  }
})

test('braking across ramp lips avoids early rotation and keeps tails off the lip',()=>{
  for(const board of [0,1]){
    const r=start(maps[1],kitFor({board}));r.mode='back'
    while(!r.finished){
      tick(r,1,true)
      if(r.air){
        assert.equal(r.trick.kind,'straight')
        const p=stride(r)
        inspectContact(r,p,riderFrame(r,p))
      }
    }
    assert.equal(r.flights.length,3)
    assert.equal(r.stylePoints,0)
  }
})
