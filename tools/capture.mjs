import {edition} from '../src/festival.mjs'
import {program} from './program.mjs'
import {options} from '../src/kit.mjs'
import {makeView} from '../src/view.mjs'
import {start} from '../src/race.mjs'
const world=document.createElement('canvas'),hud=document.createElement('canvas'),mix=document.querySelector('canvas')
const status=document.querySelector('output')
async function capture(){
  const record=document.querySelector('button')
  record.disabled=true
  status.textContent='正在载入雪场'
  const view=await makeView(world,hud),ctx=mix.getContext('2d',{alpha:false})
  const w=1920,h=1080
  mix.width=w;mix.height=h;view.resize(w,h)
  let realtime=false
  function draw(r,frame=45,tail=0){
    if(frame<45){
      const m=r.map,k=r.kit
      view.draw(r,{t:frame/30,mode:'gear',spin:(k.board?2.9:3.55)+frame*.034,demo:true})
      ctx.drawImage(world,0,0)
      ctx.save();ctx.scale(w/1280,h/720)
      const fade=ctx.createLinearGradient(0,0,1280*.69,0)
      fade.addColorStop(0,'#470d23ed');fade.addColorStop(1,'#071d3700')
      ctx.fillStyle=fade;ctx.fillRect(0,0,1280,720)
      ctx.fillStyle='#ffcd76';ctx.font='bold 28px Arial'
      ctx.fillText('三峰滑雪   /   '+edition+'     0'+(m.id+1),84,227)
      ctx.fillStyle='#fff';ctx.font='italic 900 90px Arial'
      ctx.fillText(m.title,80,342)
      ctx.font='bold 27px Arial'
      ctx.fillText(m.subtitle,84,411)
      ctx.fillStyle='#ffc866';ctx.fillRect(85,472,6,27)
      ctx.font='bold 23px Arial';ctx.fillStyle='#fff'
      ctx.fillText([options.rider[k.rider],options.board[k.board],options.jacket[k.jacket],options.color[k.color]].join('   /   '),105,494)
      ctx.restore()
      return
    }
    view.draw(r,{t:r.time+tail/30,mode:r.finished?'finish':'running',demo:true,realtime})
    ctx.drawImage(world,0,0);ctx.drawImage(hud,0,0)
  }
  draw(start())
  record.disabled=false
  status.textContent='准备就绪'
  record.onclick=async e=>{
    e.target.disabled=true
    const queue=[]
    try{
      for(const quick of [false,true]){
        realtime=quick
        let frame=0,previous=-1
        for(const shot of program(realtime)){
          const {r}=shot
          if(previous!==r.map.id){
            if(previous>=0||realtime)view.setMap(r.map.id)
            previous=r.map.id
          }
          draw(r,shot.frame,shot.tail)
          const blob=await new Promise(resolve=>mix.toBlob(resolve,'image/jpeg',.952))
          const upload=fetch('/frame/'+frame,{method:'POST',body:blob}).then(res=>{if(!res.ok)throw Error('frame '+frame)})
          queue.push(upload)
          if(queue.length>=4)await queue.shift()
          if(frame%20===0)status.textContent=(realtime?'原速 ':'3 倍速 ')+r.map.name+' 已渲染 '+frame+' 帧 · '+r.hits+' 门'
          frame++
        }
        await Promise.all(queue);queue.length=0
        const res=await fetch((realtime?'/real/':'/complete/')+frame,{method:'POST'})
        if(!res.ok)throw Error('写入失败')
      }
      status.textContent='已录制全程和原速精华'
    }catch(error){status.textContent=String(error);console.error(error)}
  }
}
capture().catch(error=>{status.textContent=String(error);console.error(error)})
