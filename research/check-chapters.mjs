// Run with node research/check-chapters.mjs. These drivers know the entire course.
// A change in update interval measures control sensitivity, not human reaction time.
import {maps,objectives} from '../src/maps.mjs'
import {pilot,start,tick} from '../src/race.mjs'
import {kitFor,options} from '../src/kit.mjs'

const results=[]
for(const map of maps)for(const [board,label] of options.board.entries()){
  for(const frames of [0,1,12,24,30]){
    const r=start(map,kitFor({board}))
    let key=0
    for(let n=0;n<20000&&!r.finished;n++){
      if(frames&&n%frames===0){
        const turn=pilot(r)
        key=frames===1?turn:Math.abs(turn)>.3?Math.sign(turn):0
      }
      tick(r,key)
    }
    if(!r.finished)throw Error(map.name+' 未完赛')
    results.push({
      地图:map.name,雪板:label,输入:['直滑','自动路线'][frames]||frames/60+' 秒',
      用时含罚时:+(r.time+r.penalty).toFixed(2),过门:r.hits,火种:r.embers,穿环:r.rings,
      碰撞:r.bumps,抵挡:r.events.filter(e=>e.kind==='block').length,
      任务:objectives(r)[2].ok?'完成':'未完成',星数:objectives(r).filter(o=>o.ok).length
    })
  }
}
console.table(results)
