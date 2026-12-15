// Feedback is based on the same crossing samples as the race. No camera logic
// changes visitor clocks, steering, gate results or finish times.
import {stormLeft,lineAt} from './adventure.mjs'

export function awardCharge(r){
  if(r.charges>=2)return false
  r.charges++
  return true
}

export function scoreRing(r,f){
  const j=f.lip
  f.dx=r.x-j.x
  f.dy=r.y+.91-j.y
  f.error=Math.hypot(f.dx,f.dy)
  f.hit=f.error<=3.4
  f.center=f.error<=1.1
  if(f.hit)r.rings++
}

export function ringTip(f){
  if(!f||!Number.isFinite(f.error))return '上坡前留足速度，沿箭头起跳'
  if(f.center)return '正中环心'
  if(Math.abs(f.dy)>Math.abs(f.dx))return f.dy<0?'飞得偏低，入坡前保留速度':'飞得偏高，入坡前稍微减速'
  return f.dx<0?'偏左，入坡前往右收':'偏右，入坡前往左收'
}
export function jumpTip(a){
  if(a.perfect)return '完美起跳'
  if(a.offset>1.1)return '先对准火羽再跳'
  if(a.direction==='early')return '下次晚一点起跳'
  if(a.direction==='late')return '下次早一点起跳'
  return '看到橙色提示就跳'
}

// Both lines pass gate 11. Left clears loose snow at 598 m and rejoins
// the main line before the log. The right branch requires an accurate hop.
export function forkX(map,s,low){
  const main=lineAt(s,map.line)
  if(!low)return main
  const t=Math.max(0,Math.min(1,(s-561)/32,(616-s)/16))
  return main-4.25*t*t*(3-2*t)
}

export function recap(r,personal){
  const id=r.map.id
  if(id===0){
    const a=r.attempts[0]
    if(!a.perfect)return jumpTip(a)+'，再拍一张'
    if(r.embers<9)return '还差 '+(9-r.embers)+' 个福包，沿金色弧线收集'
    return '首跳完美，去云海穿金环'
  }
  if(id===1){
    const missed=r.flights.filter(f=>!f.hit)
    if(missed.length){
      const f=missed.reduce((a,b)=>(a.error??Infinity)<=(b.error??Infinity)?a:b)
      return '第 '+(r.flights.indexOf(f)+1)+' 环'+ringTip(f)
    }
    const n=r.flights.filter(f=>f.center).length
    return n===3?'三次正中环心！去峡谷追上最后一束光':'三环全过，'+n+' 次正中环心'
  }
  const t=stormLeft(r)
  if(t>=0&&t<r.bonus)return '时晶多给了 '+r.bonus+' 秒，刚好赶在风暴之前'
  if(t>=0)return '领先风暴 '+t.toFixed(2)+' 秒'+(personal?'，刷新了个人纪录':'，灯塔亮了')
  const fail=r.checks.findIndex(c=>!c.hit)
  if(fail>=0&&t+r.penalty>=0)return '晚了 '+(-t).toFixed(2)+' 秒，从第 '+(fail+1)+' 门开始减少罚时'
  return '晚了 '+(-t).toFixed(2)+' 秒，'+(r.tokens<4?'跳取蓝色时晶，每枚加 2 秒':'出弯回正后再冲刺')
}

export function takeMoment(r,last){
  const id=r.map.id
  let rank=0,label='',detail='',pair=false
  if(id===0){
    const a=r.attempts[0]
    if(!a||last)return last
    const dog=r.visitors[0]
    const dx=dog.x-r.x,ds=dog.s-r.s
    pair=dx>=3.35&&dx<=6.1&&ds> -1.55&&ds<.48
    rank=(a.perfect?4:a.got?2:0)+Number(pair)
    label=pair?(a.got?'一起飞过松岭':'它抢了主角位'):a.got?'松林腾空':'松岭初雪'
    detail=a.got?(a.perfect?'完美起跳':'接住火羽')+' · 离雪 '+a.lift.toFixed(2)+' 米':pair?'雪地搭档 · 哈士奇':'松岭回转 · 66 米'
  }else if(id===1){
    const f=r.flights[r.flights.length-1]
    if(!f||f.cross!==r.time)return last
    rank=1/(1+f.error)
    if(last&&last.rank>=rank)return last
    label=f.center?'正中环心':f.hit?'穿过云海':'云端一跃'
    detail='第 '+r.flights.length+' 环 · '+(f.hit?'距环心 '+f.error.toFixed(2)+' 米':r.trick?.name||'高空飞跃')
  }else{
    if(last||!r.finished)return last
    const t=stormLeft(r)
    rank=t
    label=t<0?'暮雪归途':t<r.bonus?'逆转风暴':'灯塔亮了'
    detail=t<0?'风雪中抵达终点':'领先风暴 '+t.toFixed(2)+' 秒'
  }
  // Track samples and check records are append-only. Visitor poses and
  // flight records change on every tick, so copy those at shutter time.
  const state={...r,portrait:true,events:[],touches:r.touches.slice(),track:r.track.slice(-60),checks:r.checks.slice(),
    flights:r.flights.map(f=>({...f})),attempts:r.attempts.slice(),
    visitors:r.visitors.map(a=>({...a,marks:a.marks.slice()}))}
  return {state,rank,label,detail,pair}
}
