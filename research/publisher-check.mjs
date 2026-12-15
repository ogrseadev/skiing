// Run with node research/publisher-check.mjs. This reads the existing game, not the photo experiment.
import {maps,objectives,mastery} from '../src/maps.mjs'
import {start,tick,pilot} from '../src/race.mjs'
import {jump,demoJump} from '../src/jumps.mjs'
import {lights} from '../src/festival.mjs'
import {stormLeft} from '../src/adventure.mjs'
const fmt=n=>n.toFixed(2)
const opening=[]
for (const press of [null,3.8,4]){
  const r=start(maps[0])
  let gap
  for(let f=0;f<1200&&r.s<140;f++){
    if(press!==null&&f===Math.round(press*60))jump(r)
    tick(r)
    if(r.attempts.length&&!gap)gap=fmt(r.s-r.visitors[0].s)
  }
  const a=r.attempts[0]
  opening.push({起跳输入秒:press??'不跳',判定:a.perfect?'完美':a.got?'接住':'没接住',
    过火羽秒:fmt(a.at),此时开场犬落后米:gap,首组福包:r.embers,过140米秒:fmt(r.time),磁铁失效秒:fmt(r.magnet)})
}
console.table(opening)
const races=[]
for(const map of maps)for(const strategy of ['直滑','只转向','转向加跳跃']){
  const r=start(map)
  for(let n=0;n<20000&&!r.finished;n++){
    if(strategy==='转向加跳跃')demoJump(r)
    tick(r,strategy==='直滑'?0:pilot(r))
  }
  if(!r.finished)throw Error(map.name+' 未完赛')
  races.push({地图:map.name,输入:strategy,门:r.hits,福包:r.embers,金环:r.rings,主动空中道具:r.tokens,花式分:r.stylePoints,
    碰撞:r.bumps,星:objectives(r).filter(o=>o.ok).length,数字灯:lights(r).filter(Boolean).length,
    S级:mastery(r),含罚时秒:fmt(r.time+r.penalty),领先风暴秒:map.id===2?fmt(stormLeft(r)):'—'})
}
console.table(races)
