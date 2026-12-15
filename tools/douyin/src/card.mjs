import {pair} from './pair.mjs'
import {brushes} from './paint.mjs'
import {maps,ground} from '../../../src/maps.mjs'
import {launchArc,clearance} from '../../../src/flight.mjs'
import {crossTrial} from '../../../src/jumps.mjs'

const map=maps[0], item=map.trials[0], speed=18
// The feed lets the player choose when to take off. Use the same 100 ms
// crouch, slope, ballistic arc and prize thresholds as the first chapter.
export function attempt(phase){
  const eta=1.35-phase*1.35
  const s=item.s-speed*(eta-.1)
  const r={s,x:item.x,map,y:ground(map,s),vx:0,vs:speed,time:.1,flights:[],air:true,
    attempts:[],events:[],charges:1,tokens:0,speed}
  const arc=launchArc(r)
  const height=t=>t<=.1||t>=arc.duration+.1?0:Math.max(0,clearance(map,arc,t-.1))
  r.s=item.s;r.time=eta;r.lift=height(eta)
  crossTrial(r,r.x,item.s-.01,r.lift,0)
  return {height,eta,score:r.attempts[0],end:Math.max(eta,arc.duration+.1)}
}

export function mount({canvas,width,height,dpr,hint='指针进金区，点一下起跳'}){
  const ratio=Math.min(dpr||2,2)
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
  const c=canvas.getContext('2d'),w=344,h=height*w/width
  const {text,box,disk,poly,gradient}=brushes(c)
  c.scale(canvas.width/w,canvas.height/h)
  let elapsed=0,flight=0,run=null,hidden=false,disposed=false,ticket=0,pending=null,stamp=null
  // A one-way sweep keeps 'early' and 'late' consistent on every pass.
  const phase=()=>elapsed/1.5%1
  const scene=pair(c),partner=attempt(.5)
  // Locate the two edges of the actual perfect window once, not per frame.
  function edge(miss){
    let hit=.5
    for(let i=0;i<14;i++){
      const p=(miss+hit)/2
      if(attempt(p).score.perfect)hit=p
      else miss=p
    }
    return hit
  }
  const first=edge(0),last=edge(1)
  const finishAt=()=>Math.max(run.eta,partner.eta)
  function paint(){
    const p=phase(),done=run&&flight>=finishAt(),score=done?run.score:null
    const time=elapsed+flight,early=p<.5
    // The dog's apex marks the shared crossing. Show that exact instant as
    // the finish photo, rather than the rider's unconstrained peak height.
    const remaining=run?Math.max(0,finishAt()-flight):Infinity
    const skierTime=run?run.eta-remaining:0
    const lift=run?run.height(skierTime):0
    const dog=partner.height(partner.eta-remaining)
    const bend=run&&!done?Math.max(0,1-Math.abs(skierTime-.1)*10):0
    const win=score?.perfect
    const gold='#ffe463',white='#fff',ink='#121e44'
    scene(h,time,lift,dog,bend,win)
    c.fillStyle=gradient(0,92,'#071642eb','#102764aa','#11277000');c.fillRect(0,0,w,92)
    const title=done?(win?'完美起跳！':early?'你跳早了！':'你跳晚了！'):'能跟二哈同步起跳吗？'
    const sub=done?(win?'你和二哈同步腾空':early?'下一跳再晚一点':'下一跳再早一点')+'  ·  过点 '+score.lift.toFixed(2)+' 米':hint
    const compact=h<350,size=compact?24:done?32:28,top=compact?20:31
    text(title,173,top+3,size,ink,900)
    text(title,172,top,size,done&&!win?white:gold,900)
    text(sub,172,compact?44:61,compact?14:15,white,700,'center',317)
    const y=h-80,x=20+p*304
    c.fillStyle=gradient(h-123,h,'#12245600','#0e1d53ce','#0b1539')
    c.fillRect(0,h-123,w,123)
    box(14,y-9,316,18,9,ink)
    box(20,y-5,304,10,5,'#5271b0')
    // Gold corresponds to the perfect clearance of 1.46 m.
    box(20+304*first,y-7,304*(last-first),14,6,gradient(y-7,y+7,'#fff8ac','#ffae00'))
    for(const i of [1,2,3,7,8,9])box(19+30.4*i,y-3,2,6,1,'#b2ceff')
    const inside=p>=first&&p<=last
    if(inside&&!run)disk(x,y,17,'#ffdd5566')
    disk(x,y,11,ink);disk(x,y,8,white);disk(x,y,4,inside?'#ff7127':'#375390')
    poly(white,x-6,y-19,x+6,y-19,x,y-13)
    const show=inside&&!run
    box(15,h-54,314,46,20,done?'#234c91':'#ac2915')
    box(15,h-56,314,44,20,done?'#245ca8':show?gold:gradient(h-56,h-11,'#ff762c','#fa3d23'))
    for(const a of [0,7]){
      poly(show?ink:white,55+a,h-40,60+a,h-34,55+a,h-28,59+a,h-28,64+a,h-34,59+a,h-40)
      poly(show?ink:white,289-a,h-40,284-a,h-34,289-a,h-28,285-a,h-28,280-a,h-34,285-a,h-40)
    }
    text(done?'再跳一次':run?'腾空中…':show?'现在跳！':'点一下起跳',172,h-33,19,show?ink:white,900)
  }
  function stop(){
    ticket++;stamp=null
    if(pending!==null){
      clearTimeout(pending)
      pending=null
    }
  }
  function queue(){
    if(hidden||disposed||pending!==null||(run&&flight>=finishAt()))return
    const id=++ticket
    function frame(){
      if(id!==ticket||hidden||disposed)return
      pending=null
      const now=Date.now(),dt=stamp===null?0:Math.max(0,Math.min(.08,(now-stamp)/1000))
      stamp=now
      if(run)flight+=dt
      else elapsed+=dt
      paint();queue()
    }
    pending=setTimeout(frame,32)
  }
  paint();queue()
  return {
    tap(){
      if(disposed||hidden)return
      if(!run)run=attempt(phase())
      else if(flight>=finishAt()){run=null;elapsed=flight=0;stamp=null}
      paint();queue()
    },
    hide(){if(!hidden){hidden=true;stop()}},
    show(){if(hidden&&!disposed){hidden=false;queue()}},
    dispose(){disposed=true;stop()}
  }
}
