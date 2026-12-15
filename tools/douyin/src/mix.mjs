// Fixed gains are baked into the files. Effects never change the music gain.
export const scores=[
  {clip:'pine',title:'松林追风'},
  {clip:'cloud',title:'云上飞行'},
  {clip:'canyon',title:'暮雪疾行'}
]
// Keep short effects in priority order. The card ships twelve cues plus
// three chapter loops. Related impacts reuse an appropriately pitched cue.
export const effectNames=['splinter','crash','pole','landing','takeoff','gate','dash','ember','lantern','ring','shutter','finish']
const variations={powderHit:['landing',1.16],smash:['crash',1.24],brush:['takeoff',.85],block:['ring',.9]}
const effectDeadline=65

export function createMix({createClip,clips,localAudio}){
  const players=new Map(),local=new Map(),loading=new Set()
  const downloads=new Map()
  let selected,disposed=false,blocked=false,effectsOff=false,epoch=0
  let suspended=false,warming=false
  function download(name){
    if(!downloads.has(name)){
      const task=localAudio(clips[name]).then(path=>{
        if(!disposed)local.set(name,path)
      }).catch(error=>console.warn('雪场音频下载失败',name,clips[name],error))
        .finally(()=>downloads.delete(name))
      downloads.set(name,task)
    }
    return downloads.get(name)
  }
  // Prepare before the first collision, without playing a silent test sound
  // or delaying the menu. Only two small downloads can run concurrently.
  async function warm(){
    suspended=false
    if(warming||disposed||effectsOff||!createClip)return
    warming=true
    const queue=effectNames.filter(name=>clips?.[name]&&!players.has(name))
    async function worker(){
      while(queue.length&&!disposed&&!effectsOff&&!suspended){
        const name=queue.shift()
        if(localAudio&&!local.has(name))await download(name)
        if(disposed||effectsOff||suspended)return
        if(!players.has(name)&&!loading.has(name))play(name,false,1,true)
      }
    }
    try{await Promise.all([worker(),worker()])}finally{warming=false}
  }
  function release(entry){
    const {name,player}=entry
    if(players.get(name)!==entry)return
    players.delete(name)
    clearTimeout(entry.timer)
    try{player.destroy()}catch(error){console.warn('释放音频失败',error)}
  }
  function pause(entry){
    if(!entry)return
    clearTimeout(entry.timer)
    entry.timer=undefined
    entry.attempt++
    entry.started=false
    try{entry.player.pause()}catch{release(entry)}
  }

  // Some hosts accept the CDN URL for download but cannot stream it in the
  // audio context. Try a temporary file once, without blocking scene loads.
  async function failed(entry,error){
    const {name,src,loop,pitch,at}=entry
    if(players.get(name)!==entry)return
    release(entry)
    console.warn('雪场音频播放失败',name,src,error)
    if(localAudio&&src===clips[name]){
      const generation=entry.epoch
      loading.add(name)
      if(!local.has(name))await download(name)
      loading.delete(name)
      if(disposed)return
      if(local.has(name)){
        // Never revive an old chapter or play a collision long after it happened.
        if(loop){
          if(selected===name)play(name,true)
        }else if(!effectsOff&&!suspended&&generation===epoch){
          play(name,false,pitch,!entry.requested||Date.now()-at>effectDeadline)
        }
        return
      }
    }else local.delete(name)
    if(loop&&selected===name)blocked=true
  }
  function start(entry){
    const {name,player,loop}=entry
    const attempt=++entry.attempt
    entry.started=false
    entry.at=Date.now()
    entry.epoch=epoch
    if(loop&&localAudio&&entry.timer===undefined){
      entry.timer=setTimeout(()=>{
        entry.timer=undefined
        if(players.get(name)!==entry||selected!==name)return
        if(player.currentTime>0&&!player.paused){
          entry.started=true
          blocked=false
        }else failed(entry,Error('未收到配乐播放回调'))
      },3500)
    }
    try{
      // Native play() returns void. A browser may instead return a promise.
      player.play()?.catch?.(error=>{
        if(attempt===entry.attempt&&error?.name!=='AbortError')failed(entry,error)
      })
    }catch(error){failed(entry,error)}
  }
  function play(name,loop,pitch=1,preload=false){
    if(disposed||!createClip||!clips?.[name]||loading.has(name))return
    let entry=players.get(name)
    try{
      if(!entry){
        const player=createClip(name)
        const src=local.get(name)||clips[name]
        entry={player,name,src,loop,pitch,attempt:0,at:Date.now(),epoch,requested:!preload}
        players.set(name,entry)
        // Set the media policy and listeners BEFORE assigning src. Some
        // devices emit an error immediately when the address is assigned.
        player.autoplay=false
        player.obeyMuteSwitch=false
        player.volume=1
        player.loop=loop
        player.onError(error=>failed(entry,error))
        if(loop){
          player.onPlay(()=>{
            if(players.get(name)!==entry)return
            if(selected!==name){pause(entry);return}
            entry.started=true
            blocked=false
            clearTimeout(entry.timer)
            entry.timer=undefined
          })
          player.onCanplay(()=>{
            if(entry.attempt&&players.get(name)===entry&&selected===name&&!entry.started&&
               player.paused===true&&!entry.retried){
              entry.retried=true
              start(entry)
            }
          })
        }
        player.src=src
        if(players.get(name)!==entry)return
      }else if(!loop&&entry.attempt&&entry.player.paused!==true)entry.player.stop()
      if(preload)return
      entry.requested=true
      if(!loop){
        entry.pitch=pitch
        if(!entry.fixedPitch){
          try{entry.player.playbackRate=pitch}catch{entry.fixedPitch=true}
        }
      }
      start(entry)
    }catch(error){
      if(entry)failed(entry,error)
      else{
        console.warn('创建音频失败',name,clips[name],error)
        if(loop)blocked=true
      }
    }
  }
  function select(index){
    const name=scores[index]?.clip
    if(disposed)return
    const old=players.get(selected)
    if(selected!==name){
      selected=name
      pause(old)
      blocked=false
    }else if(old?.started&&old.player.paused!==true)return
    // Selecting the same chapter or tapping Start also retries an unconfirmed
    // play inside a real user gesture.
    if(name)play(name,true)
  }
  function stopEffects(){
    epoch++
    for(const entry of players.values()){
      if(!entry.loop&&entry.attempt)try{entry.player.stop()}catch{release(entry)}
    }
  }
  return {
    select,warm,
    get blocked(){return blocked},
    effect(name,pitch){
      if(disposed||effectsOff||suspended)return
      const variation=variations[name]
      if(variation){
        name=variation[0]
        pitch=(pitch||1)*variation[1]
      }
      // A fast start can outrun a warmup download. Do not open a second
      // network stream for the same hit or replay it after a slow download.
      if(!players.has(name)&&downloads.has(name)&&!loading.has(name)){
        const generation=epoch,at=Date.now()
        downloads.get(name).then(()=>{
          if(generation===epoch&&local.has(name)&&Date.now()-at<=effectDeadline)play(name,false,pitch)
        })
        return
      }
      play(name,false,pitch)
    },
    muteEffects(off){
      const resume=!off&&effectsOff
      if(off&&!effectsOff)stopEffects()
      effectsOff=off
      if(resume)warm()
    },
    suspend(){suspended=true;select(null);stopEffects()},
    dispose(){
      disposed=true
      selected=undefined
      for(const entry of players.values())release(entry)
    }
  }
}
