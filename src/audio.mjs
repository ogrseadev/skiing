import {sample,beds,rate,soundEvents,ambience} from './foley.mjs'

export function snowAudio(current){
  const context=new AudioContext()
  const master=context.createGain(),limit=context.createDynamicsCompressor()
  master.gain.value=.91
  limit.threshold.value=-10;limit.ratio.value=4
  master.connect(limit).connect(context.destination)
  const buffers=new Map()
  function source(name){
    if(!buffers.has(name)){
      const pcm=sample(name)
      const b=context.createBuffer(1,pcm.length,rate)
      b.getChannelData(0).set(pcm)
      buffers.set(name,b)
    }
    const src=context.createBufferSource()
    src.buffer=buffers.get(name)
    return src
  }
  const loops=beds.map(name=>{
    const src=source(name),gain=context.createGain()
    const pan=context.createStereoPanner?.()
    gain.gain.value=0;src.loop=true
    src.connect(gain)
    if(pan)gain.connect(pan).connect(master)
    else gain.connect(master)
    src.start()
    return {src,pan,gain}
  })
  let read=soundEvents(),silent=false
  if(current)read(current,()=>{})
  const live=new Set()
  function play(name,pitch=1){
    if(silent)return
    const s=source(name)
    live.add(s);s.onended=()=>live.delete(s)
    s.playbackRate.value=pitch
    s.connect(master);s.start()
  }
  function stop(){
    for(const l of loops)l.gain.gain.setTargetAtTime(0,context.currentTime,.02)
  }
  const clear=()=>{for(const src of live)src.stop();live.clear()}
  return {
    resume(){if(context.state==='suspended')context.resume().catch(()=>{})},
    mute(flag){
      silent=flag
      master.gain.setTargetAtTime(flag?0:.91,context.currentTime,.014)
      if(flag)clear()
    },
    reset(){clear();read=soundEvents();play('festive')},
    stop(pause){stop();if(pause)clear()},
    play,
    update(r){
      read(r,play)
      if(r.finished){stop();return}
      const now=context.currentTime
      ambience(r).forEach(([volume,pitch,side],i)=>{
        const {src,pan,gain}=loops[i]
        gain.gain.setTargetAtTime(volume,now,.045)
        src.playbackRate.setTargetAtTime(pitch,now,.08)
        if(pan)pan.pan.setTargetAtTime(side,now,.065)
      })
    }
  }
}
