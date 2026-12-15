import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,ground} from '../src/maps.mjs'
import {start,step,tick,pilot} from '../src/race.mjs'
import {demoKits} from '../src/kit.mjs'
import {demoJump} from '../src/jumps.mjs'
import {demoDash,lineAt,hazardNames} from '../src/adventure.mjs'
import {advanceVisitors,presence,routes,footfall,strideLength} from '../src/encounters.mjs'
import {ambience,beds} from '../src/foley.mjs'
import {heightAt} from '../src/flight.mjs'

test('companion lines clear both gate poles, ramp flags, snowbanks and swept obstacles',()=>{
  for(const map of maps)for(const d of routes[map.id]){
    function clear(s,x,halfWidth){
      if(s<d.path[0][0]||s>d.path.at(-1)[0])return
      const centre=d.path.length===1?d.path[0][1]:lineAt(s,d.path)
      assert.ok(Math.abs(centre-x)>halfWidth+.9,map.name+' '+d.slot+' @ '+s)
    }
    for(const [s,x,width] of map.gates)for(const side of [-1,1])clear(s,x+side*(width/2+.975),.975)
    for(const lip of map.jumps)for(const side of [-1,1]){
      for(const offset of [-19,-1])clear(lip.s+offset,lip.x+side*4.87,.45)
    }
    for(const o of map.trials)clear(o.s,o.x,3.26)
    for(const o of map.objects)clear(o.s,o.x,hazardNames[o.kind]?o.width/2+o.swing:.75)
  }
})
test('all three chapters keep encounters apart on slow and fast runs',()=>{
  for(const map of maps)for(const speed of [4,7,8,9,12,17,22,26,31]){
    const r=start(map),defs=routes[map.id]
    for(r.vs=speed;r.s<map.finish;r.s+=speed*step){
      r.time+=step
      advanceVisitors(r,speed*step,step)
      for(let i=0;i<defs.length;i++){
        const a=r.visitors[i]
        if(presence(r,i)<.14)continue
        for(let j=i+1;j<defs.length;j++){
          if(presence(r,j)<.14)continue
          const b=r.visitors[j]
          assert.notEqual(defs[i].rig||defs[i].slot,defs[j].rig||defs[j].slot)
          assert.ok(Math.hypot(a.s-b.s,a.x-b.x)>2)
        }
      }
    }
  }
})
test('companions never affect player state or results, and each paired flight stays ballistic',()=>{
  for(const m of maps){
    const r=start(m,demoKits[m.id]),empty=start(m,demoKits[m.id])
    for(const a of empty.visitors)a.retired=true
    const nearby=new Set(),jumps=new Set()
    while(!r.finished){
      for(const run of [r,empty]){
        demoJump(run);demoDash(run)
        tick(run,pilot(run))
      }
      for(const [i,a] of r.visitors.entries()){
        const d=routes[m.id][i]
        assert.ok(a.marks.length<=(d.rider?34:18))
        if(presence(r,i)>.5&&Math.hypot(r.x-a.x,r.s-a.s)<19)nearby.add(i)
        if(!a.air){
          assert.equal(a.y,ground(m,a.s))
          continue
        }
        const t=r.time-a.air.start
        assert.ok(Math.abs(a.x-a.air.x)<1e-6)
        assert.ok(Math.abs(a.y-heightAt(a.air,t))<1e-5)
        assert.ok(Math.abs(a.s-a.air.s-t*a.air.vs)<1e-5)
        if(r.air&&presence(r,i)>.9)jumps.add(d.lip)
      }
    }
    assert.equal(nearby.size,r.visitors.length)
    assert.equal(jumps.size,m.jumps.length)
    const {visitors,...player}=r,{visitors:unused,...control}=empty
    assert.deepEqual(player,control)
    assert.equal(start(m).visitors[0].marks.length,0)
  }
})
test('paw contacts follow travel distance and the recovery is continuous',()=>{
  for(const slot of ['husky','shepherd','fawn','stag']){
    const stance=footfall(.065,slot),end=footfall(.155,slot)
    assert.equal(stance.lift+end.lift,0)
    assert.ok(Math.abs(end.z-stance.z-strideLength(slot)*.09)<1e-9)
    assert.ok(footfall(.6,slot).lift>.98)
    assert.ok(Math.abs(stance.z-footfall(1.065,slot).z)<1e-9)
    assert.ok(Math.abs(footfall(.999999,slot).z-footfall(0,slot).z)<1e-5)
  }
})
test('nearby skiers stay visible and audible even at contact distance',()=>{
  const r=start(maps[0])
  for(let i=0;i<55;i++)tick(r)
  const sound=ambience(r)
  assert.ok(sound[beds.indexOf('passing')][2]<0)
  assert.ok(sound[beds.indexOf('paws')][2]>0)
  assert.ok(r.visitors[0].marks.length)
  const a=r.visitors[1]
  r.s=a.s;r.x=a.x
  assert.equal(presence(r,1),1)
  assert.ok(ambience(r)[beds.indexOf('passing')][0]>0)
})

test('animals move from the first tick and share a clock, regardless of player progress',()=>{
  for(const map of maps){
    const parked=start(map),fast=start(map),defs=routes[map.id]
    const animals=defs.map((d,i)=>d.rider?-1:i).filter(i=>i>=0)
    // Include return trips, long after a fast skier has passed the patrol.
    for(let n=1;n<=3600;n++){
      parked.time=fast.time=n*step
      fast.s=Math.min(map.finish,n*step*29)
      fast.x=16*Math.sin(fast.time)
      advanceVisitors(parked,0,step)
      advanceVisitors(fast,29*step,step)
      for(const i of animals){
        const a=parked.visitors[i],b=fast.visitors[i]
        assert.ok(a.pace>0&&a.pace<=defs[i].pace+.1)
        assert.equal(a.s,b.s)
        assert.equal(a.x,b.x)
        assert.equal(a.phase,b.phase)
        assert.ok(!b.retired)
        if(n%120===0)assert.deepEqual(a,b)
      }
    }
    for(const i of animals){
      const a=parked.visitors[i]
      for(const lead of [-3,0,2,18,85,120,220]){
        parked.s=a.s-lead
        parked.x=a.x
        assert.equal(presence(parked,i),1)
      }
    }
  }
})
