import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Euler} from 'three'
import {joint,pelvisHeight} from '../src/rig.mjs'
import {stride} from '../src/stride.mjs'
import {equipmentFrame} from '../src/kinematics.mjs'
import {maps} from '../src/maps.mjs'
import {start,tick,pilot} from '../src/race.mjs'
import {demoJump} from '../src/jumps.mjs'
import {demoDash} from '../src/adventure.mjs'
import {footfall,strideLength} from '../src/encounters.mjs'
import {kitFor} from '../src/kit.mjs'

test('unequal bone lengths are maintained with a parallel or oblique bend hint',()=>{
  for(const [a,b] of [[.414,.395],[.306,.283],[.211,.258],[.407,.428]]){
    for(const f of [.44,.73,.98])for(const pole of [new Vector3(0,1,0),new Vector3(.14,0,-1)]){
      const hip=new Vector3(.12,.88,.056),end=hip.clone().add(new Vector3(0,-f*(a+b),0))
      const bend=joint(hip,end,pole,a,b)
      assert.ok(Math.abs(hip.distanceTo(bend)-a)<1e-7)
      assert.ok(Math.abs(end.distanceTo(bend)-b)<1e-7)
    }
  }
})

test('both bindings are reachable through takeoffs, rolls, boosts and landings on all three slopes',()=>{
  for(const map of maps)for(const board of [0,1]){
    const r=start(map,kitFor({board}))
    while(!r.finished){
      demoJump(r);demoDash(r);tick(r,pilot(r))
      const p=stride(r)
      const rotation=new Euler(.055*p.pump,board?1.32+.12*p.drive*Math.cos(p.phase):.17*p.lean-.21*p.swing,
        (board?.042:-.078)*p.lean+.048*p.shift,'YXZ')
      const feet=[-1,1].map(side=>{
        const binding=equipmentFrame(p,side,r.brake)
        const ankle=new Vector3(0,.225,0).applyQuaternion(binding.q).add(binding.pos)
        return {offset:new Vector3(.099*side,0,0).applyEuler(rotation),ankle}
      })
      const h=pelvisHeight(p,p.hipY+.005*Math.sin(r.time*3.12),feet)
      for(const {offset,ankle} of feet){
        const hip=new Vector3(p.hipX,h,p.hipZ).add(offset)
        assert.ok(hip.distanceTo(ankle)<=.801001)
        const knee=joint(hip,ankle,new Vector3(0,0,-1),.414,.395)
        assert.ok(Math.abs(ankle.distanceTo(knee)-.395)<1e-6)
      }
    }
  }
})

test('the shortened paw swing leaves every planted position and contact velocity unchanged',()=>{
  for(const slot of ['husky','shepherd','stag','fawn']){
    const span=strideLength(slot),stance=span>3?.224:.222
    for(let i=0;i<=100;i++){
      const u=i*stance/100
      assert.ok(Math.abs(footfall(u,slot).z-span*(u-stance/2))<1e-8)
    }
    for(let i=0;i<=400;i++)assert.ok(Math.abs(footfall(i/400,slot).z)<span*.143)
    for(const u of [0,stance]){
      const speed=(footfall(u+.00001,slot).z-footfall(u-.00001,slot).z)/.00002
      assert.ok(Math.abs(speed-span)<.001)
    }
  }
})
