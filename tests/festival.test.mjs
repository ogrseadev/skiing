import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,objectives,mastery} from '../src/maps.mjs'
import {start,tick,pilot} from '../src/race.mjs'
import {demoJump} from '../src/jumps.mjs'
import {demoDash} from '../src/adventure.mjs'
import {soundEvents,sample,rate} from '../src/foley.mjs'
import {demoKits,kitFor,festiveColor} from '../src/kit.mjs'
import {finaleSeconds,year,lightGates,lights,claimSeal,greeting,hasSeal} from '../src/festival.mjs'
import {platform} from '../src/platform.mjs'

test('four ordered gates on each course can light the year on a real run',()=>{
  for(const map of maps){
    const gates=lightGates(map)
    assert.equal(gates.length,year.length)
    assert.ok(gates.every((n,i)=>map.gates[n]&&(!i||n>gates[i-1])))
    const r=start(map,demoKits[map.id]),read=soundEvents(),sounds=[]
    assert.deepEqual(lights(r),[undefined,undefined,undefined,undefined])
    while(!r.finished){
      demoJump(r);demoDash(r);tick(r,pilot(r))
      read(r,sound=>sounds.push(sound))
    }
    assert.deepEqual(lights(r),[true,true,true,true])
    assert.match(greeting(r),new RegExp(year))
    assert.equal(sounds.filter(s=>s==='lantern').length,4)
    assert.equal(sounds.filter(s=>s==='bloom').length,1)
    const record={best:41.33,stars:[true,false,true]}
    assert.equal(claimSeal(r,record,true),false)
    assert.equal(hasSeal(record),false)
    const prior=[r.time,r.penalty,r.hits,r.stylePoints,objectives(r),mastery(r)]
    assert.equal(claimSeal(r,record,false),true)
    assert.equal(claimSeal(r,record,false),false)
    assert.deepEqual(record,{best:41.33,stars:[true,false,true],lanternYear:year})
    assert.deepEqual([r.time,r.penalty,r.hits,r.stylePoints,objectives(r),mastery(r)],prior)
  }
})
test('a skipped digit stays dark, including either of the two identical digits',()=>{
  for(const map of maps){
    const profile={}
    for(const [position,miss] of lightGates(map).entries()){
      const r=start(map)
      r.finished=true
      r.checks=map.gates.map((_,i)=>({hit:i!==miss}))
      assert.equal(lights(r)[position],false)
      assert.equal(lights(r).filter(Boolean).length,3)
      assert.equal(claimSeal(r,profile,false),false)
      assert.equal(hasSeal(profile),false)
      r.checks[miss].hit=true;r.finished=false
      assert.equal(claimSeal(r,profile,false),false)
    }
  }
})
test('festival progress and clothing survive a save without migrating older kits',async()=>{
  const old={color:3,board:1,rider:2,jacket:2,trail:0}
  const newLook=kitFor({...old,color:festiveColor})
  assert.equal(newLook.color,festiveColor)
  assert.deepEqual(kitFor(old),old)
  let json=JSON.stringify([{best:44.69},{},{},old])
  const storage=await platform({localStorage:{getItem:()=>json,setItem:(k,v)=>{json=v}}},false)
  const data=await storage.load()
  assert.equal(hasSeal(data[0]),false)
  data[0].lanternYear=year;data[3]=newLook
  await storage.store(data)
  const saved=await storage.load()
  assert.equal(hasSeal(saved[0]),true)
  assert.equal(hasSeal(saved[1]),false)
  assert.equal(saved[0].best,44.69)
  assert.deepEqual(kitFor(saved[3]),newLook)
})
test('holiday cues have bounded samples and the finale fits the celebration',()=>{
  for(const cue of ['bloom','lantern','festive']){
    const wave=sample(cue)
    assert.ok(wave.length<=finaleSeconds*rate)
    assert.ok(wave.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
    assert.ok(wave.some(v=>Math.abs(v)>.025))
  }
})

test('the 2027 lights use a new seal without resetting times or stars',()=>{
  assert.equal(year,'2027')
  const profile={lanternYear:'2026',best:43,stars:[true,true,false]}
  const r=start(maps[0])
  r.finished=true
  r.checks=r.map.gates.map(()=>({hit:true}))
  assert.equal(hasSeal(profile),false)
  assert.ok(claimSeal(r,profile,false))
  assert.deepEqual(profile,{lanternYear:'2027',best:43,stars:[true,true,false]})
})
