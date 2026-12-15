import {start,tick,step,clock,clamp,selectMap} from '../../../src/race.mjs'
import {maps,mastery,objectives} from '../../../src/maps.mjs'
import {claimSeal,hasSeal,greeting,finaleSeconds} from '../../../src/festival.mjs'
import {jump} from '../../../src/jumps.mjs'
import {dash} from '../../../src/adventure.mjs'
import {cycle} from '../../../src/freestyle.mjs'
import {kitFor,festiveColor,options} from '../../../src/kit.mjs'
import {takeMoment,recap} from '../../../src/moments.mjs'
import {soundEvents} from '../../../src/foley.mjs'

export function session(host){
  let saved,warning=''
  try{saved=host.read()}catch(error){console.warn('读取滑雪进度失败',error);warning='本次游玩期间保留成绩'}
  const records=maps.map((_,i)=>{
    const old=saved?.records?.[i]
    return {
      best:Number.isFinite(old?.best)&&old.best>0?old.best:null,
      stars:[0,1,2].map(j=>old?.stars?.[j]===true),
      master:old?.master===true,lanternYear:hasSeal(old)?old.lanternYear:null
    }
  })
  const awards=()=>records.map(rec=>rec.stars[2])
  let kit=kitFor(saved?.kit||{color:festiveColor},awards())
  let musicOff=saved?.musicOff===true
  let effectsOff=saved?.effectsOff===true
  selectMap(0)
  let r=start(maps[0],kit),acc=0,delay=0,preferred='auto',moment,photo,summary
  let ui={mode:'ready',t:0,touch:true}
  const album=[null,null,null],previous=[null,null,null]
  const keys=new Map()
  let sounds=soundEvents()
  let steer=0
  const held=k=>[...keys.values()].includes(k)
  function save(){
    try{host.save({records,kit,musicOff,effectsOff})}
    catch(error){console.warn('保存滑雪进度失败',error);warning='本次游玩期间保留成绩'}
  }
  function clear(){keys.clear();steer=0}
  function mode(value){clear();acc=0;ui.mode=value}
  function reset(index=r.map.id,running=false){
    if(r.map.id!==index)selectMap(index)
    r=start(maps[index],kit)
    sounds=soundEvents()
    r.mode=preferred
    ui={touch:true,t:0,previous:running?previous[index]:null}
    delay=0;moment=photo=summary=null
    mode(running?'running':'ready')
  }
  function finish(){
    const i=r.map.id,record=records[i],total=r.time+r.penalty
    const goals=objectives(r),best=record.best
    record.best=best==null?total:Math.min(best,total)
    record.master=record.master||mastery(r)
    goals.forEach(({ok},j)=>{if(ok)record.stars[j]=true})
    claimSeal(r,record,false)
    previous[i]={track:r.track.map(p=>[p.s,p.x,p.air]),checks:r.checks.map(p=>p.hit)}
    summary={time:clock(total),goals,hint:recap(r,total<best),greeting:greeting(r),newBest:best!=null&&total<best}
    if(moment&&(!album[i]||moment.rank>=album[i].rank))album[i]=moment
    save()
    mode('finish')
  }
  function update(dt){
    if(ui.mode==='ready'||ui.mode==='gear')ui.t+=dt
    if(ui.mode==='gear')ui.spin+=(ui.turn-ui.spin)*Math.min(1,dt*12)
    if(ui.mode!=='running')return
    acc+=dt
    while(acc>=step&&!r.finished){
      tick(r,steer,held('brake'))
      // Emit at the contact step, before photo capture or another catch-up tick.
      if(host.sound)sounds(r,host.sound)
      const shot=takeMoment(r,moment)
      if(shot!==moment){moment=shot;ui.shutterAt=r.time;host.sound?.('shutter')}
      acc-=step
    }
    ui.t=r.time
    if(r.finished){
      delay+=dt;ui.t+=delay
      if(delay>=finaleSeconds)finish()
    }
  }
  function press(id,key,axis=0){
    const i=r.map.id
    if(ui.mode==='running'){
      if(r.finished)return
      if(key==='pause'){mode('paused');return}
      if(key==='steer'&&!held('steer')){keys.set(id,key);steer=clamp(axis,-1,1)}
      if(key==='brake')keys.set(id,key)
      if(key==='dash'&&!held('brake'))dash(r)
      if(key==='jump')jump(r)
      if(key==='trick'){cycle(r);preferred=r.mode}
      return
    }
    if((key==='music'||key==='effects')&&(ui.mode==='ready'||ui.mode==='paused')){
      if(key==='music')musicOff=!musicOff
      else effectsOff=!effectsOff
      save()
    }
    else if(key==='home')reset()
    else if(key==='start')reset(i,true)
    else if(key==='resume'&&ui.mode==='paused')mode('running')
    else if(key==='gear'){ui.spin=ui.turn=ui.inspect=0;mode('gear')}
    else if(key==='turn')ui.turn+=Math.PI*.5
    else if(key==='inspect')ui.inspect=(ui.inspect+1)%3
    else if(key==='save'){kit={...r.kit};save();reset()}
    else if(key==='photo'){
      photo=ui.mode==='finish'?moment:album[i]
      if(photo){ui.returnTo=ui.mode;mode('photo')}
    }else if(key==='close'){photo=null;mode(ui.returnTo)}
    else if(key==='next')reset((i+1)%3)
    else if(key?.startsWith('map')&&Number(key[3])!==i)reset(Number(key[3]))
    else if(ui.mode==='gear'&&options[key]){
      let next=r.kit[key]
      do{next=(next+1)%options[key].length}while(key==='trail'&&next&&!awards()[next-1])
      r.kit={...r.kit,[key]:next}
    }
  }
  function release(id){if(keys.get(id)==='steer')steer=0;keys.delete(id)}
  return {
    get state(){return {r,ui,records,album,summary,photo,warning,musicOff,effectsOff,steer,brake:held('brake')}},
    press,release,update,clear,
    move(id,x){if(keys.get(id)==='steer')steer=clamp(x,-1,1)},
    pause(){clear();if(ui.mode==='running'&&!r.finished)mode('paused')}
  }
}
