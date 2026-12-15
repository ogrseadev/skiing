import {lanternMeter,celebration} from './festival-fx.mjs'
import {greeting,lanternIndex,year,lightGates} from './festival.mjs'
import {ringTip} from './moments.mjs'
import {approach,prizes} from './jumps.mjs'
import {rushAmount,hazardNames,powerNames,stormLeft,objectX} from './adventure.mjs'
import {mastery} from './maps.mjs'
import {clock,clamp,course,finish,active} from './race.mjs'

export function paint(ctx,r,ui,marker){
  const W=ctx.canvas.width,H=ctx.canvas.height
  ctx.clearRect(0,0,W,H)
  if(ui.mode==='ready'||ui.mode==='gear')return
  ctx.save()
  const phone=W/H<1.1
  const scale=phone?Math.min(W/390,H/575):Math.min(H/640,W/922)
  const w=W/scale,h=H/scale
  ctx.scale(scale,scale)
  const ink='#102d48',orange='#ff6230',paper='#fff',gold='#ffcb53'
  const text=(value,x,y,size,weight=700,fill=ink,align='left',italic=false)=>{
    ctx.font=(italic?'italic ':'')+weight+' '+size+'px Arial,"PingFang SC","Microsoft YaHei",sans-serif'
    ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=fill
    ctx.fillText(value,x,y)
  }
  function rect(x,y,width,height,fill,radius=0){
    ctx.fillStyle=fill;ctx.beginPath()
    if(radius&&ctx.roundRect)ctx.roundRect(x,y,width,height,radius)
    else ctx.rect(x,y,width,height)
    ctx.fill()
  }
  function poly(color,...pts){
    ctx.fillStyle=color;ctx.beginPath()
    pts.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.fill()
  }
  const speed=Math.round((r.air?Math.hypot(r.vx,r.vs,r.vy):r.speed)*3.6),cnt=r.checks.length,c=w*.5
  const top=(ui.safe||0)*h+(phone?14:22)
  const prize=prizes[active.id],trial=approach(r),attempt=r.attempts[r.attempts.length-1]
  const storm=active.id===2, leftTime=stormLeft(r)
  const opening=!ui.demo&&active.id===0&&r.s<66
  const fork=storm&&r.s>=543&&r.s<598
  const forkChoice=fork&&r.s<575
  const event=r.events[r.events.length-1]
  const recent=event&&r.time-event.at<1.15
  const impact=clamp(1-(r.time-r.crash)/.48,0,1)
  const pressure=storm&&!r.finished?clamp(1-leftTime/21,0,1):0
  if(pressure||impact){
    const radius=Math.hypot(w,h)/2
    const vignette=ctx.createRadialGradient(c,h*.5,radius*.38,c,h*.5,radius)
    vignette.addColorStop(0,'#d8eaff00')
    vignette.addColorStop(1,impact?'rgba(255,67,9,'+.64*impact+')':'rgba(181,218,255,'+.62*pressure+')')
    rect(0,0,w,h,vignette)
    if(pressure&&!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)){
      ctx.lineWidth=1.45;ctx.strokeStyle='rgba(243,251,255,'+.66*pressure+')'
      ctx.beginPath()
      for(let n=0;n<90;n++){
        const u=(n*.618+r.time*.82)%1
        const x=(n%2?w:0)+(n%2?-1:1)*w*.24*(1-u)
        const y=(n*173.4+u*133)%h
        ctx.moveTo(x,y);ctx.lineTo(x+(n%2?1:-1)*u*39,y+u*15)
      }
      ctx.stroke()
    }
  }
  const rush=rushAmount(r)
  if(rush>.01&&!ui.calm){
    ctx.save()
    ctx.lineCap='round'
    const dashing=r.dashEnd>r.time
    const halo=ctx.createRadialGradient(c,.46*h,w*.3,c,.46*h,Math.hypot(c,h*.5))
    halo.addColorStop(0,'#ffffff00');halo.addColorStop(1,dashing?'#9351fc94':'#00ffcc69')
    ctx.globalAlpha=rush;rect(0,0,w,h,halo)
    for(let n=0;n<40;n++){
      const f=(r.time*1.97+n*.617)%1
      const u=(n%2?-1:1)*w*(.3+.24*f)
      const v=h*(.8+.42*f)*Math.cos(n*19.74)*.53
      ctx.strokeStyle=n%3?'#ffffff':dashing?'#ce9aff':'#6affe1'
      ctx.lineWidth=1+n%3*.44;ctx.globalAlpha=.58*Math.sin(f*Math.PI)*rush
      ctx.beginPath();ctx.moveTo(c+u,h*.46+v);ctx.lineTo(c+u*(1+.27*f),h*.46+v*(1+.27*f));ctx.stroke()
    }
    ctx.restore()
  }
  if(ui.demo&&!r.finished&&!phone){
    rect(w-173,h-76,144,40,r.dashEnd>r.time?'#6730beee':'#192b4dcc',20)
    text(r.dashEnd>r.time?'冲刺  '+(r.dashEnd-r.time).toFixed(1)+' s':'冲刺  × '+r.charges,w-101,h-55,18,800,paper,'center')
  }
  celebration(ctx,r,ui,w,h,phone)
  const grad=ctx.createLinearGradient(0,0,0,top+114)
  grad.addColorStop(0,'#10294978');grad.addColorStop(1,'#10294900')
  rect(0,0,w,top+114,grad)
  const bottom=(ui.bottom||0)*h
  const fade=ctx.createLinearGradient(0,h-140,0,h)
  fade.addColorStop(0,'#12304b00');fade.addColorStop(1,'#102d48b5')
  rect(0,h-140,w,140,fade)
  const x0=phone?14:29+(ui.left||0)*w, size=phone?104:158, th=phone?40:51
  if(!r.finished&&!opening){
    poly('#102d48ee',[x0,top],[x0+size,top],[x0+size-9,top+th],[x0,top+th])
    const cy=top+th*.5
    rect(x0+14,cy-9,2.4,19,paper)
    poly(orange,[x0+16,cy-9],[x0+33,cy-9],[x0+29,cy-4],[x0+33,cy+1],[x0+16,cy+1])
    text(r.hits+' / '+course.length,x0+size*.625,cy+1,phone?17:24,900,paper,'center',true)
    const tw=phone?61:101
    if(!phone&&!ui.calm)ctx.globalAlpha=clamp((r.time-.93)/.32,0,1)
    poly('#102d48ed',[c-tw,top],[c+tw,top],[c+tw-10,top+th],[c-tw-10,top+th])
    poly(orange,[c-tw,top],[c-tw+5,top],[c-tw-5,top+th],[c-tw-10,top+th])
    text(clock(r.time+r.penalty),c-3,cy+1,phone?21:34,900,paper,'center',true)
    ctx.globalAlpha=1
    if(ui.demo&&!phone){
      rect(w-216-(ui.right||0)*w,top,188,40,'#102d48e6',7)
      text((ui.realtime?'原速   ':'3×    ')+active.name,w-122-(ui.right||0)*w,top+21,19,800,paper,'center')
    }
    lanternMeter(ctx,r,ui,x0,top+th+(phone?20:26),phone)
    if(r.penalty){
      rect(x0,top+th+(phone?40:53),phone?77:120,26,'#a22c1eeb',5)
      text('+'+r.penalty+' 秒',x0+(phone?38:60),top+th+(phone?54:67),15,800,paper,'center')
    }
  }
  const trick=r.trick,done=r.lastTrick
  const scoring=done&&done.score>0&&r.time-done.at<1.05
  const last=r.checks[cnt-1],flight=r.flights[r.flights.length-1],jump=active.jumps[r.flights.length]
  if(!r.finished){
    const approaching=jump&&jump.s-r.s<48
    const aiming=trial&&trial.dist<46&&trial.eta<2.65
    if(!opening&&!fork&&r.s>14&&!marker.behind&&marker.index<course.length&&marker.dist>9&&!approaching&&!r.air&&!aiming){
      const hue=marker.index%2?'#1261ac':'#ce3530'
      const x=clamp(marker.x*w,48,w-48),y=clamp(marker.y*h-22,top+th+(scoring?109:68),h*(phone?.39:.51))
      const far=marker.x<.07||marker.x>.93
      const arrow=marker.blind&&Math.abs(marker.offset)>3
      ctx.globalAlpha=clamp((marker.dist-9)/5,0,1)
      rect(x-29,y-14,58,26,hue,6)
      text(Math.ceil(marker.dist)+' m',x,y,14,800,paper,'center')
      if(far||arrow){
        const s=far?(marker.x<.5?-1:1):Math.sign(marker.offset)
        poly(hue,[x+s*43,y],[x+s*32,y-8],[x+s*32,y+8])
      }else poly(hue,[x-6,y+13],[x+6,y+13],[x,y+20])
      ctx.globalAlpha=1
    }
    let msg='',color='#075d51eb'
    const next=active.objects[r.cursor],dist=next?.s-r.s
    const hazard=next&&hazardNames[next.kind]
    const risk=hazard&&dist>4&&dist<38&&Math.abs(objectX(next,r.time+dist/Math.max(5,r.vs))-r.x)<next.width/2+1.65
    if(opening){
      if(r.air||r.loadAt!=null)msg='看镜头！'
      else if(trial.eta<.33)msg='准备抓拍'
      else if(trial.go){
        msg=ui.touch?'现在点一下画面！':'现在按 ↑ 或点击画面！'
        color='#d9440af5'
      }else msg=trial.eta>1.8?'和哈士奇拍张腾空照':'等指针进入橙色区'
    }else if(recent&&event.kind==='smash'){
      msg='冲碎雪球！   保持速度';color='#106088ef'
    }else if(recent&&event.kind==='crash'){
      msg=({ball:'撞碎雪球',log:'撞断倒木',rock:'撞上冰岩'})[event.source]+'   速度下降';color='#ad351bf2'
    }else if(recent&&event.kind==='block'){
      msg='护盾抵挡了'+hazardNames[event.source];color='#07549bee'
    }else if(forkChoice){
      msg='← 绿线稳过    蓝线跳取 +2 秒 →'
      color='#12385af5'
    }else if(attempt&&r.time-attempt.at<1.15){
      if(storm&&r.attempts.length===3&&attempt.bypass){
        msg='绿线通过 · 避开松雪'
      }else if(attempt.refill){
        msg='完美！'+prize.name+' · 冲刺 +1'
        color='#a25007f5'
      }else if(attempt.got){
        msg=(attempt.perfect?'完美！':'')+prize.name+'  '+prize.gift
        color='#006355f5'
      }else if(active.id===0&&r.attempts.length===1){
        msg=attempt.direction==='early'?'拍到了！下次晚一点跳':attempt.direction==='late'?'拍到了！下次早一点跳':'照片已拍 · 终点见'
        color='#163a58f0'
      }else{
        msg=attempt.drag?'陷入松雪   速度下降':attempt.lift<.98?'错过了起跳时机':'偏离了'+prize.name
        color=attempt.drag?'#a23d1df2':'#19395bea'
      }
    }else if(active.id===0&&r.s<110){
      msg=ui.touch?'左手转向 · 跟着福包走':'← → 转弯 · 跟着福包走'
    }else if(fork&&!r.air&&r.x+r.vx*clamp(trial.eta,0,.65)<.65){
      msg='跟着绿线过门'
    }else if(r.hop){
      msg='腾空   '+(r.s-r.hop.s).toFixed(1)+' m';color='#074567ec'
    }else if(aiming&&!r.air){
      const dx=trial.dx
      const hint=Math.abs(dx)>trial.item.radius?(dx>0?'向右 →':'← 向左'):'准备跳'
      msg=trial.go?(ui.demo?'起跳  ':phone||ui.touch?'点跳跃  ':'按 ↑ 跳跃  ')+prize.name:
        r.loadAt!=null?'起跳':trial.eta<.33?'越过雪包':prize.name+'  '+Math.ceil(trial.dist)+' m  '+hint
      color=trial.go?'#c0440af5':'#084467f0'
    }else if(recent&&event.kind==='dash'){
      msg='疾风冲刺';color='#6034aceb'
    }else if(recent&&event.kind==='wing'){
      msg='紫翼   冲刺储备 '+r.charges+' / 2';color='#6034aceb'
    }else if(r.air){
      msg=flight.cross?(flight.center?'正中环心！':flight.hit?'穿环 · 偏心 '+flight.error.toFixed(1)+' 米':ringTip(flight)):'腾空   '+(r.s-flight.lip.s).toFixed(1)+' m'
      color=flight.hit?'#a55203f5':'#183c63e8'
    }else if(r.time-r.landed<1.18){
      msg=flight?.refill&&flight.arc===r.lastRamp?'正中落地 · 冲刺 +1':r.lastRamp?'落地   '+r.distance.toFixed(1)+' m':r.lastTrick?.clean?'平稳落地':'落地'
    }else if(approaching){
      const guide=jump.x-r.x
      msg=(guide>3?'向右对准 → ':guide< -3?'← 向左对准 ':'自动起跳  ')+Math.ceil(jump.s-r.s)+' m';color='#a9530bf5'
    }else if(risk&&(!last||last.hit||r.time-last.at>.55)){
      const leap=next.kind==='log'&&dist/Math.max(r.vs,5)<.96
      msg=(leap?'跳过倒木':next.kind==='ball'&&(r.charges||r.dashEnd>r.time)?'冲刺可破雪球':'小心'+hazard)+'    '+Math.ceil(dist)+' m';color='#ad351bf2'
    }else if(recent&&powerNames[event.kind]&&(!last||last.at<event.at)){
      msg=({magnet:'磁铁   自动吸附 6 秒',boost:'加速   冲向跳台',shield:'护盾   抵挡一次'})[event.kind]
      color='#07549bee'
    }else if(last&&r.time-last.at<1.02){
      msg=last.hit?(r.streak>1?r.streak+' 门连过':'第 '+cnt+' 门通过'):(last.delta<0?'偏左 ':'偏右 ')+last.miss.toFixed(1)+' m   +2 秒'
      const digit=lanternIndex(active,cnt-1)
      if(!last.hit)color='#af2e19e6'
      else if(digit>=0){
        msg=digit===3?greeting(r):'点亮花灯「'+year[digit]+'」'
        color='#a41223ef'
      }
    }
    if(!msg&&r.time<2.4&&(phone||r.s>13))msg=active.challenge
    if(msg){
      const width=Math.max(phone?182:212,Math.min(w-24,msg.length*(phone?14:16)+20))
      if(opening){
        const y=top+th-12
        rect(c-width/2,y-28,width,36,color,18)
        text(msg,c,y-9,phone?15:18,800,paper,'center')
        if(!r.air&&r.loadAt==null&&trial.eta>=.33){
          const bar=phone?207:280
          rect(c-bar/2,y+18,bar,9,'#12334bca',4)
          rect(c-bar*.15,y+18,bar*.30,9,orange)
          rect(c-bar*.05,y+18,bar*.1,9,gold)
          const x=c+bar*clamp((.645-trial.eta)*.30/.63,-.5,.5)
          rect(x-4,y+11,8,23,ink,3)
          rect(x-2,y+12,4,21,paper,2)
        }
        ctx.restore()
        return
      }
      rect(c-width/2,top+th+9,width,32,color,16)
      text(msg,c,top+th+26,phone?14:16,800,paper,'center')
    }
  }
  if(!r.finished&&(trick||scoring)){
    const label=trick?(trick.kind!==trick.request?'调整为 ':'')+trick.name:done.name+'  +'+done.score
    const size=phone?158:192,y=top+th+49
    const progress=trick?clamp((r.time-trick.arc.start)/trick.arc.duration,0,1):1
    rect(c-size/2,y,size,31,'#0e2446f2',6)
    text(label,c,y+15,phone?14:16,800,trick?'#fff':'#83ffe6','center')
    rect(c-size/2+6,y+29,(size-12)*progress,3,'#70f6db',1)
  }
  const lifting=active.id===1
  const zone=lifting?'金环  '+r.rings+' / 3':storm?(leftTime<0?'风暴已至':'风暴  '+Math.ceil(leftTime)+' 秒'):'福包  '+r.embers+(r.embers>=9?' ✓':' / 9')
  const power=r.feather>r.time?'火羽 '+Math.ceil(r.feather-r.time)+' s':r.shield?'护盾 × 1':r.boost>r.time?'加速 '+(r.boost-r.time).toFixed(1)+' s':r.magnet>r.time?'磁铁 '+Math.ceil(r.magnet-r.time)+' s':''
  if(power&&!r.finished){
    const x=x0,y0=top+th+(phone?(r.penalty?70:41):(r.penalty?84:54))
    rect(x,y0,phone?86:119,28,'#115783ed',7)
    text(power,x+(phone?43:59),y0+15,phone?14:16,800,paper,'center')
  }
  const touch=phone||ui.touch
  const y=phone?h-bottom-(ui.demo?38:ui.padHeight?ui.padHeight*h+42:127):h-39-bottom
  const left=phone?23:w*Math.max(.266,ui.stickSpace||0)
  const right=phone?w-23:w*Math.min(.734,1-(ui.padSpace||0))
  const px=s=>left+s/finish*(right-left)
  if(!r.finished){
    if(touch)rect(left-11,y-36,right-left+22,53,'#102e4bbd',12)
    rect(left,y,right-left,5,'#14354da8',3)
    rect(left,y,px(r.s)-left,5,orange,3)
    for(const [i,[s]] of course.entries()){
      rect(px(s)-2,y-4,4,13,i<cnt?(r.checks[i].hit?'#05ad91':'#ff5123'):'#597a9b',2)
    }
    for(const i of lightGates(active)){
      const x=px(course[i][0])
      rect(x-3,y-5,6,14,r.checks[i]?.hit?'#ffda67':'#c02028',2)
    }
    active.trials.forEach(({s},i)=>{
      const x=px(s),e=r.attempts[i]
      const color=e?(e.got?'#45ffe0':'#a1adc2'):'#ffcf53'
      for(const a of [8,5.5])poly(a===8?'#132947':color,[x,y+2-a],[x+a,y+2],[x,y+2+a],[x-a,y+2])
    })
    ctx.beginPath();ctx.arc(px(r.s),y+2,6.5,0,7);ctx.fillStyle=paper;ctx.fill()
    ctx.beginPath();ctx.arc(px(r.s),y+2,4,0,7);ctx.fillStyle=orange;ctx.fill()
    ctx.shadowColor='#112b47';ctx.shadowBlur=4*scale
    const low=phone?14:17
    text(Math.floor(r.s)+' / '+finish+' m',right,y-18,low,800,paper,'right',true)
    text(zone,left,y-18,low,800,storm&&leftTime<12?'#ffcc67':paper)
    if(phone||touch){
      const x=phone?w-14:x0,yp=phone?top+th+9:top+th+(r.penalty?119:88)
      rect(phone?x-85:x,yp,phone?85:116,27,'#102d48ec',7)
      text(prize.name+' '+r.tokens+'/'+active.trials.length,phone?x-42:x+58,yp+14,phone?14:16,800,gold,'center')
    }else{
      rect(c-57,y-32,114,26,'#102d48de',13)
      text(prize.name+'   '+r.tokens+' / '+active.trials.length,c,y-18,16,800,gold,'center')
    }
    if(phone||touch)text(speed+' km/h',(left+right)/2,y-20,phone?17:20,900,paper,'center',true)
    ctx.shadowBlur=0
    if(!touch){
      poly('#102d48ed',[29,h-97],[194,h-97],[182,h-31],[29,h-31])
      text(speed,43,h-62,39,900,paper,'left',true)
      text('km/h',135,h-54,15,800,'#ebf6ff','left',true)
      rect(29,h-34,153*Math.min(1,speed/112),4,orange)
      if(!ui.demo)text(r.s<100?'← → 转弯    ↓ 减速':'R   重新出发',w-32,h-54,17,800,paper,'right')
    }
  }
  if(!r.finished&&ui.shutterAt!=null&&r.time-ui.shutterAt<.84){
    const age=r.time-ui.shutterAt
    ctx.save()
    ctx.globalAlpha=clamp((.84-age)*5,0,1)
    const xx=phone?c:left+(right-left)*.5,yy=y-62
    rect(xx-54,yy-14,108,28,'#112943eb',14)
    rect(xx-39,yy-6,20,13,paper,3)
    rect(xx-33,yy-9,8,5,paper,1)
    ctx.beginPath();ctx.arc(xx-29,yy,4,0,7);ctx.fillStyle=ink;ctx.fill()
    text('已抓拍',xx+13,yy+1,14,800,paper,'center')
    ctx.restore()
  }
  if(r.finished&&!ui.demo){
    const center=phone?c:w*.236,topLine=h*(phone?.39:.55)
    rect(center-119,topLine,238,46,'#740f25f4',22)
    text(storm&&leftTime<0?'风暴已至 · 安全抵达':greeting(r),center,topLine+23,19,900,gold,'center')
  }
  if(r.finished&&ui.demo){
    const width=phone?312:368
    const y0=phone?h*.41:h*.56,center=phone?c:w*.236
    const story=greeting(r)
    rect(center-width/2,y0,width,110,'#690c24ec',10)
    text((mastery(r)?'S 级  ·  ':'')+story,center,y0+29,phone?16:20,800,gold,'center')
    text(clock(r.time+r.penalty),center,y0+74,40,900,paper,'center',true)
  }
  ctx.restore()
}
