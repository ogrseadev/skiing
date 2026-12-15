import {finaleSeconds} from '../src/festival.mjs'
import {demoJump} from '../src/jumps.mjs'
import {maps} from '../src/maps.mjs'
import {demoKits} from '../src/kit.mjs'
import {start,tick,pilot} from '../src/race.mjs'
import {demoDash} from '../src/adventure.mjs'
import {ambience,soundEvents} from '../src/foley.mjs'

// Both the recording and its mixer use these real-time intervals.
export const clips=[
  [[0,9.5],[22,25]],
  [[2.7,10.7],[17.2,21.7]],
  [[0,8.4],[37.6,Infinity]]
]
export function* program(realtime=false){
  for(const map of maps){
    const r=start(map,demoKits[map.id])
    const read=soundEvents()
    if(!realtime)for(let frame=0;frame<45;frame++)yield {r,frame,tail:0,bed:null,sounds:frame===4?[['wing',.74]]:[]}
    let frame=45
    while(!r.finished){
      const sounds=[]
      if(frame===45)sounds.push(['festive',1])
      for(let i=0;i<(realtime?2:6)&&!r.finished;i++){
        demoJump(r);demoDash(r)
        tick(r,pilot(r))
        read(r,(name,pitch=1)=>sounds.push([name,pitch]))
      }
      const seconds=(frame-45)/30
      const show=clips[map.id].some(([a,b])=>seconds>=a&&seconds<b)
      if(!realtime||show)yield {r,frame,tail:0,sounds,bed:ambience(r)}
      frame++
    }
    if(!realtime||map.id===2)for(let tail=1;tail<=Math.round(finaleSeconds*30);tail++)yield {r,frame,tail,bed:null,sounds:[]}
  }
}
