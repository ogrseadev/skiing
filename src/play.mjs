import {drawingSize,graphicsOptions,frameBudget} from './quality.mjs'
import {makeAlbum} from './album.mjs'
import {takeMoment,recap} from './moments.mjs'
import {joystick} from './steering.mjs'
import {landscape} from './landscape.mjs'
import {cycle,trickName} from './freestyle.mjs'
import {jump,canJump,demoJump,approach,prizes} from './jumps.mjs'
import {snowAudio} from './audio.mjs'
import {finaleSeconds,year,edition,blessings,hasSeal,claimSeal,greeting} from './festival.mjs'
import {kitFor,palette,options,festiveColor} from './kit.mjs'
import {dash,demoDash,stormLeft} from './adventure.mjs'
import {makeView} from './view.mjs'
import {maps,objectives,mastery} from './maps.mjs'
import {platform,mini} from './platform.mjs'
import {active,tick,step,start,pilot,clock,compareTime} from './race.mjs'
const $=id=>document.getElementById(id), pressed=new Set()
const album=makeAlbum()
let moment=null
let audio,muted=false,preferred='auto'
function soundInit(){
  if(muted)return
  try{
    if(!audio)audio=snowAudio(r)
    audio.resume()
  }catch{audio=null}
}
const season='photo-1'
const records=maps.map(()=>({season,classic:null,best:null,master:false,tokens:0,stars:[false,false,false],previous:null}))
let r=start(),ui={mode:'ready',t:0,demo:false,previous:null},view,acc=0,stamp=0,finishDelay=0
let app,warning='',frame=0,interrupted=false,attempts=0,timer
const pointers=new Map(),stick=joystick($('stick'))
const media=q=>window.matchMedia?window.matchMedia(q).matches:false
const light=mini||media('(pointer:coarse)')||innerWidth<720
function layout(){
  const width=Math.max(1,innerWidth),height=Math.max(1,innerHeight)
  if(!mini)return {w:width,h:height}
  // A rotated element can temporarily inflate the overflow area on mobile resize.
  const box=landscape(document.documentElement.clientWidth||width,document.documentElement.clientHeight||height,insets||undefined)
  document.documentElement.classList.toggle('turned',box.turn)
  Object.assign(document.body.style,{
    width:box.w+'px',height:box.h+'px',
    transform:box.turn?'translateX('+box.h+'px) rotate(90deg)':'none'
  })
  return box
}
const touch=()=>mini||media('(pointer:coarse)')||innerWidth/innerHeight<=1.1
let insets=null
if(mini)layout()
const budget=frameBudget()
function resizeBuffers(w,h){
  const size=drawingSize(w,h,devicePixelRatio,light)
  view.resize(...size.map(n=>Math.max(1,Math.round(n*budget.scale))))
}
function resize(){
  const box=layout(),{w,h}=box
  resizeBuffers(w,h)
  const root=document.documentElement.style
  root.setProperty('--race-unit',Math.min(w/922,h/640)+'px')
  root.setProperty('--safe',insets?box.top+'px':'env(safe-area-inset-top, 0px)')
  root.setProperty('--base',insets?box.bottom+'px':'env(safe-area-inset-bottom, 0px)')
  root.setProperty('--left',(box.left||0)+'px')
  root.setProperty('--right',(box.right||0)+'px')
  if(mini){
    ui.left=box.left/w
    ui.right=box.right/w
  }
  document.documentElement.classList.toggle('mobile',touch())
  const side=Math.round(Math.min(178,Math.max(142,h*.42),w*.43))
  const diameter=Math.round(side*.80)
  root.setProperty('--pad',side+'px')
  root.setProperty('--stick',diameter+'px')
  ui.padSpace=touch()?((box.right||0)+side+12)/w+.03:0
  ui.stickSpace=touch()?((box.left||0)+diameter+12)/w+.04:0
  ui.padHeight=side/h
  const offset=getComputedStyle($('safe'))
  ui.safe=(parseFloat(offset.paddingTop)||0)/h;ui.bottom=(parseFloat(offset.paddingBottom)||0)/h;ui.touch=touch()
  $('actions').style.top=ui.demo&&w/h>=1.1?'calc(16% + var(--safe))':''
}
let kit=kitFor({color:festiveColor}),pendingSave=Promise.resolve()
function save(){
  const snapshot=[...records.map(o=>({...o,stars:[...o.stars]})),kit]
  pendingSave=pendingSave.then(()=>app.store(snapshot)).then(ok=>{
    if(!ok&&!warning){
      warning='存档不可用，进度仅本次有效'
      if(ui.mode==='finish')$('detail').textContent+='\n'+warning
      if(ui.mode==='ready')home()
    }
  })
}
function dress(){
  for(const key of Object.keys(options)){
    Array.from($(key).children).forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===r.kit[key]))
      if(key==='trail'&&i){
        button.disabled=!records[i-1].stars[2]
        button.lastChild.hidden=!button.disabled
      }
    })
  }
  $('look').textContent=options.rider[r.kit.rider]+'  ·  '+options.color[r.kit.color]
  $('boardHint').textContent=r.kit.board?'侧身压刃，转弯提前一点':'双杖回转，换向更快'
}
for(const [key,choices] of Object.entries(options)){
  choices.forEach((name,i)=>{
    const button=document.createElement('button')
    if(key==='color'){
      button.style.setProperty('--dye','#'+palette[i][1].toString(16).padStart(6,'0'))
      button.setAttribute('aria-label',name)
      button.title=name
    }else button.textContent=name
    if(key==='trail'&&i){
      const label=document.createElement('small')
      label.textContent='第'+i+'章任务'
      button.appendChild(label);button.title=maps[i-1].challenge
    }
    button.addEventListener('click',()=>{
      r.kit={...r.kit,[key]:i}
      dress()
    })
    $(key).appendChild(button)
  })
}
function fittingView(index){
  ui.inspect=index
  $('inspect').textContent=['看近景','看雪板','看全身'][index]
}
on('outfit',()=>{ui.spin=ui.turn=0;fittingView(0);mode('gear');dress()})
on('inspect',()=>fittingView((ui.inspect+1)%3))
on('rotate',()=>{ui.turn+=Math.PI*.5})
on('cancelLook',()=>reset())
on('saveLook',()=>{kit=r.kit;save();reset()})
function home(){
  $('name').textContent=active.name
  $('saveStatus').textContent=warning
  $('edition').textContent=edition
  $('chapter').textContent='第'+['一','二','三'][active.id]+'章　'+['雪地搭档','飞越云海','追光守岁'][active.id]
  $('gearLabel').textContent='换装 · '+options.board[kit.board]
  $('meta').textContent=active.level+'　·　'+active.finish+' 米'
  $('rule').textContent=['和哈士奇拍张腾空照，再收集 9 个福包','瞄准环心，飞过三道金环','抢在风暴前，点亮山谷的灯塔'][active.id]
  let stars=0
  maps.forEach((m,i)=>{
    const button=$('route'+i)
    const won=records[i].stars.filter(Boolean).length
    stars+=won
    button.setAttribute('aria-pressed',String(i===active.id))
    button.querySelector('b').classList.toggle('won',hasSeal(records[i]))
    button.setAttribute('aria-label',m.name+' '+m.level+'，'+blessings[i]+'印'+(hasSeal(records[i])?'已得':'待点亮'))
    button.querySelector('small').textContent=m.level+'   '+'★'.repeat(won)+'☆'.repeat(3-won)+(records[i].master?'  S':'')
  })
  $('stars').textContent='★ '+stars+' / 9'
  const profile=records[active.id]
  const goal=!profile.stars[1]?'通过 '+active.goal+' 门':!profile.stars[2]?active.challenge:'三星已集齐'
  const stat=profile.master?'S 级达成':goal==='三星已集齐'?'挑战 S 级':'下一星 '+goal
  const invite='点亮 '+year+' 得「'+blessings[active.id]+'」印'
  const progress=prizes[active.id].name+' '+profile.tokens+'/'+active.trials.length+'  ·  '+stat
  $('best').textContent=profile.best?'最佳 '+clock(profile.best)+'  ·  '+(hasSeal(profile)?progress:invite):['等橙色提示出现，点一下画面起跳','沿箭头自动起跳，正中环心可补冲刺','时晶多给 2 秒，漏门罚 2 秒'][active.id]
}
function release(){
  stick.reset()
  pressed.clear()
  for(const b of pointers.values())b.classList.remove('held')
  pointers.clear()
}
function mode(name){
  ui.mode=name
  const ready=name==='ready',racing=name==='running',paused=name==='paused'
  $('home').hidden=$('wash').hidden=!ready
  $('closet').hidden=name!=='gear'
  $('book').hidden=$('outfit').hidden=!ready
  $('dialog').classList.toggle('finish',name==='finish')
  $('dialog').querySelector('.panel').classList.remove('noImage')
  $('dialog').querySelector('.panel').scrollTop=0
  $('stats').hidden=name==='finish'
  $('more').textContent='成绩详情'
  $('more').setAttribute('aria-expanded','false')
  $('print').hidden=true
  $('again').className='go'
  $('next').className='watch'
  if(ready)home()
  $('actions').hidden=paused||name==='finish'||name==='gear'
  $('pause').hidden=!racing||ui.demo||r.finished
  $('exit').hidden=!ui.demo||!racing
  $('pad').hidden=$('stick').hidden=!racing||ui.demo
  $('reward').hidden=true
  $('blessing').hidden=true
  $('dialog').hidden=!(paused||name==='finish'&&!ui.demo)
  $('actions').style.top=ui.demo&&(mini||innerWidth/innerHeight>=1.1)?'calc(16% + var(--safe))':''
  if(paused){
    $('heading').textContent='已暂停 · '+active.name
    $('result').textContent=clock(r.time+r.penalty)
    const prize=prizes[active.id]
    $('detail').textContent=(touch()?'左手滑动摇杆转向，右手按住减速或点跳跃、冲刺':'← → 或 A D 转弯，↓ 减速，↑ 或 W 跳跃，空格冲刺')+'\n'+(touch()?'点花式键切换下一跳':'F 切换下一跳花式')+'，腾空不足时自动简化。\n'+active.tip+'\n跳过雪包拿'+prize.name+'，'+prize.gift+'。完美起跳、正中环心后平稳落地或拾取紫翼可补冲刺，最多两次。\n同一趟穿过四道数字灯门，集齐 '+year+' 得新春印。\nS 级目标 · 三星、全门、集齐空中道具、零撞伤'
    $('again').textContent='继续滑行'
    $('next').hidden=ui.demo
    $('next').textContent='重新出发'
    $('goals').textContent=''
  }
  release();acc=0;stamp=0
  if(!racing)audio?.stop(paused||ready)
}
function launch(demo=false){
  if(!view||interrupted)return
  soundInit()
  moment=null;ui.shutterAt=null
  r=start(active,kit);r.mode=demo?'auto':preferred;ui={...ui,t:0,demo,previous:demo?null:records[active.id].previous}
  finishDelay=0;mode('running');if(!demo)controls();audio?.reset()
  document.activeElement?.blur()
}
function reset(){moment=null;ui.shutterAt=null;r=start(active,kit);ui.demo=false;ui.previous=null;ui.t=0;mode('ready')}
function choose(index){
  if(interrupted||!view)return
  if(index!==active.id)view.setMap(index)
  reset();view.draw(r,ui)
  document.activeElement?.blur()
}
function pause(){
  if(r.finished)return
  if(ui.mode==='paused'){soundInit();mode('running')}
  else if(ui.mode==='running')mode('paused')
}
function results(){
  mode('finish')
  if(ui.demo)return
  const profile=records[active.id],best=profile.best
  const total=r.time+r.penalty,record=best&&Math.round(100*total)<Math.round(100*best)
  const goals=objectives(r)
  const perfect=goals.every(g=>g.ok)
  const unlocked=goals[2].ok&&!profile.stars[2]
  $('heading').textContent=unlocked?['福包已集齐','空中接力成功','灯塔已点亮'][active.id]:record?'刷新个人最佳':perfect?'三星通关':'抵达终点'
  $('result').textContent=clock(total)
  const fail=r.checks.findIndex(c=>!c.hit),lost=r.checks[fail]
  const gap=best?'\n'+compareTime(total,best):''
  let hint=lost?'第 '+(fail+1)+' 门偏'+(lost.delta<0?'左':'右')+' '+lost.miss.toFixed(1)+' 米，重滑时留意紫色雪痕':'全门通过，试着少减速一次'
  if(active.id===1){
    const max=Math.max(...r.flights.map(f=>f.distance||0))
    hint='穿环 '+r.rings+' / 3   ·   最远飞跃 '+max.toFixed(1)+' 米'
    if(r.rings<3)hint+='\n沿箭头入坡，离地后无法改变方向'
  }
  if(active.id===0)hint='福包 '+r.embers+' / 15   ·   碰撞 '+r.bumps+' 次'+(lost?'\n'+hint:'')
  if(active.id===2){
    const time=stormLeft(r)
    const remaining=time>=0?'领先风暴 '+time.toFixed(2)+' 秒':'晚到 '+(-time).toFixed(2)+' 秒'
    hint=remaining+'   ·   护盾抵挡 '+r.events.filter(e=>e.kind==='block').length+' 次'+(lost?'\n'+hint:'')
  }
  const story=goals[2].ok?active.ending:['福包还不够，下次留意磁铁','还有金环没点亮，蓄能未完成','风暴已到，灯塔等待重燃'][active.id]
  if(unlocked){
    $('reward').hidden=false
    $('reward').disabled=false
    $('reward').textContent='已解锁「'+options.trail[active.id+1]+'」雪迹   ·   立即装备'
  }
  $('detail').textContent=story+'\n'+'过门 '+r.hits+' / '+active.gates.length+'   ·   滑行 '+r.time.toFixed(2)+' 秒   ·   罚时 '+r.penalty+' 秒\n'+hint+gap
  const won=mastery(r)
  const perfectJumps=r.attempts.filter(a=>a.perfect).length
  profile.master=profile.master||won
  profile.tokens=Math.max(profile.tokens,r.tokens)
  $('detail').textContent+='\n'+prizes[active.id].name+' '+r.tokens+' / '+active.trials.length+'   ·   完美起跳 '+perfectJumps+' 次'+(r.bonus?'   ·   延时 '+r.bonus+' 秒':'')+
    (won?'':'\nS 级目标 · 三星、全门、集齐空中道具、零撞伤')
  if(r.cleanTricks)$('detail').textContent+='\n花式落地 '+r.cleanTricks+' 次   ·   花式分 '+r.stylePoints
  $('goals').textContent=''
  goals.forEach((goal,i)=>{
    if(goal.ok)profile.stars[i]=true
    const node=document.createElement('span'),star=document.createElement('b')
    star.textContent=goal.ok?'★':'☆'
    if(goal.ok)star.className='won'
    node.appendChild(star);node.appendChild(document.createTextNode(goal.text));$('goals').appendChild(node)
  })
  if(unlocked&&records.every(rec=>rec.stars[2]))$('heading').textContent='新春灯会圆满收官'
  if(records.every(rec=>rec.stars.every(Boolean))&&perfect)$('heading').textContent='三峰集齐 · 九星达成'
  if(won)$('heading').textContent=records.every(o=>o.master)?'三峰制霸 · 全 S 级':'S 级 · '+active.name
  const minted=claimSeal(r,profile,ui.demo)
  const count=records.filter(hasSeal).length
  $('blessing').hidden=false
  $('blessing').textContent=greeting(r)+'　'+(minted?'新获「'+blessings[active.id]+'」印  ':'')+
    (count===3?'福喜安三印齐聚':'新春印 '+count+' / 3')
  $('stageName').textContent=active.name
  $('starsNow').textContent=goals.map(g=>g.ok?'★':'☆').join('')
  $('advice').textContent=recap(r,record)
  $('personal').textContent=best?compareTime(total,best):'首趟成绩'
  $('personal').classList.toggle('improved',!!record)
  const advance=goals[2].ok&&active.id<2
  $('again').textContent=active.id===1&&!goals[2].ok?'再飞一次':'再滑一次'
  $('again').className=advance?'watch':'go'
  $('next').className=advance?'go':'watch'
  $('resultBook').hidden=false
  $('next').hidden=active.id===maps.length-1
  $('next').textContent=active.id===0?'去云海':'去峡谷'
  if(profile.classic!=null)$('detail').textContent+='\n经典版最佳 '+clock(profile.classic)+' · 新版独立计时'
  if(active.id===1)$('detail').textContent+='\n正中环心 '+r.flights.filter(f=>f.center).length+' 次'
  if(active.id===2){
    const a=r.attempts[2]
    $('detail').textContent+='\n峡谷分线 · '+(a.bypass?'绿线避开松雪':a.got?'跳取时晶 +2 秒':a.drag?'松雪减速':'未取时晶')
  }
  profile.best=Math.min(best??Infinity,total)
  profile.previous={checks:r.checks,track:r.track.map(t=>[+t.s.toFixed(2),+t.x.toFixed(2),+t.air])}
  save()
  try{
    if(moment){
      const src=view.photograph(moment)
      if(src.startsWith('data:image/jpeg'))album.add(active.id,{src,label:moment.label,detail:moment.detail,rank:moment.rank})
    }
  }catch(error){console.warn('未能生成本趟照片',error)}
  if(active.id===2&&album.complete()){
    $('next').hidden=false
    $('next').textContent='看纪念册'
    $('next').className='go'
    $('again').className='watch'
    $('resultBook').hidden=true
  }
  if($('print').hidden){
    $('dialog').querySelector('.panel').classList.add('noImage')
    $('advice').textContent+=' · 抓拍未保存'
  }
  moment=null
}
on('more',()=>{
  const open=$('stats').hidden
  $('stats').hidden=!open
  $('more').setAttribute('aria-expanded',String(open))
  $('more').textContent=open?'收起详情':'成绩详情'
  const panel=$('dialog').querySelector('.panel')
  panel.scrollTop=open?panel.scrollHeight:0
})
function on(id,fn){$(id).addEventListener('click',fn)}
maps.forEach(m=>{
  const b=document.createElement('button')
  b.id='route'+m.id;b.setAttribute('aria-label',m.name+' '+m.level)
  b.appendChild(document.createElement('i'));b.appendChild(document.createTextNode(m.name));b.appendChild(document.createElement('small'))
  const seal=document.createElement('b');seal.textContent=blessings[m.id];b.appendChild(seal)
  b.addEventListener('click',()=>choose(m.id));$('routes').appendChild(b)
})
on('reward',()=>{
  kit={...kit,trail:active.id+1}
  $('reward').disabled=true
  $('reward').textContent='已装备「'+options.trail[kit.trail]+'」雪迹'
  audio?.play('wing')
  save()
})
function tryDash(){
  if(ui.mode==='running'&&!ui.demo&&!down('ArrowDown','KeyS'))dash(r)
}
function tryHop(){
  if(ui.mode==='running'&&!ui.demo)jump(r)
}
function chooseTrick(){
  if(ui.mode!=='running'||ui.demo||r.finished)return
  cycle(r)
  preferred=r.mode
  controls()
}
function controls(){
  if(r.finished){
    if(!$('pad').hidden)release()
    $('pad').hidden=$('stick').hidden=$('pause').hidden=true
    return
  }
  const intro=active.id===0&&r.s<66
  $('pad').classList.toggle('intro',intro)
  $('stick').classList.toggle('intro',intro)
  const selection=r.mode==='auto'?'自动花式':trickName(r)
  if($('trickLabel').textContent!==selection)$('trickLabel').textContent=selection
  $('style').classList.toggle('manual',r.mode!=='auto')
  const hop=$('hop'),ready=canJump(r),go=ready&&approach(r)?.go
  hop.disabled=!ready
  hop.classList.toggle('now',!!go)
  const label=ready?(go?'现在跳':'跳跃'):r.air?'腾空':r.loadAt!=null?'起跳':r.time-r.landed<.32?'落地':active.jumps[r.flights.length]?'自动跳':'冲线'
  if($('hopText').textContent!==label)$('hopText').textContent=label
  const button=$('dash')
  const charging=r.dashEnd>r.time,locked=r.air||r.brake>.3||down('ArrowDown','KeyS')
  button.disabled=charging||!r.charges||locked||r.finished
  button.classList.toggle('active',charging)
  const text=charging?(r.dashEnd-r.time).toFixed(1)+' s':!r.charges?'拾紫翼':locked?(r.air?'落地可用':'松刹可用'):'冲刺 ×'+r.charges
  if($('stock').textContent!==text)$('stock').textContent=text
}
for(const [id,act] of [['hop',tryHop],['dash',tryDash],['style',chooseTrick]]){
  $(id).addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();act()}})
  on(id,e=>{if(e.detail===0)act();$(id).blur()})
}
on('go',()=>launch());on('pause',pause)
on('again',()=>ui.mode==='paused'?pause():launch())
on('next',()=>{
  if(ui.mode==='paused')launch()
  else if(active.id===2)album.open()
  else choose(active.id+1)
})
on('exit',reset);on('back',reset)
on('sound',()=>{
  muted=!muted
  $('sound').setAttribute('aria-label',muted?'打开声音':'关闭声音')
  $('waves').setAttribute('d',muted?'M16 9l6 6M22 9l-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14')
  if(!muted)soundInit()
  audio?.mute(muted)
})
const keys=['KeyF','ArrowUp','KeyW','KeyA','KeyD','KeyS','ArrowLeft','ArrowRight','ArrowDown','KeyR','Space','Escape','Enter','Digit1','Digit2','Digit3']
addEventListener('keydown',e=>{
  if(!view||interrupted||!keys.includes(e.code)||e.metaKey||e.ctrlKey||e.altKey)return
  if(album.visible()){
    if(e.code==='Escape'){e.preventDefault();album.close()}
    return
  }
  if(e.code==='KeyF'){if(!e.repeat)chooseTrick();return}
  if((e.code==='ArrowUp'||e.code==='KeyW')&&ui.mode==='running'&&!ui.demo){e.preventDefault();if(!e.repeat)tryHop();return}
  if(e.code==='Space'&&ui.mode==='running'&&!ui.demo){e.preventDefault();if(!e.repeat)tryDash();return}
  if(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(e.code))return
  e.preventDefault()
  if(e.repeat)return
  if(ui.mode==='gear'){if(e.code==='Escape')reset();return}
  if(ui.mode==='ready'&&e.code.startsWith('Digit')){choose(+e.code[5]-1);return}
  if(e.code==='Escape'){if(ui.demo)reset();else pause();return}
  if(e.code==='KeyR'){launch();return}
  if(e.code==='Space'||e.code==='Enter'){
    if(ui.mode==='paused')pause()
    else if(ui.mode!=='running'||ui.demo)launch()
    return
  }
  pressed.add(e.code)
})
addEventListener('keyup',e=>pressed.delete(e.code))
for(const b of document.querySelectorAll('[data-key]')){
  const down=e=>{
    e.preventDefault()
    if(b.setPointerCapture)b.setPointerCapture(e.pointerId)
    b.classList.add('held');pointers.set(e.pointerId,b)
  }
  const up=e=>{
    pointers.delete(e.pointerId)
    if(!Array.from(pointers.values()).includes(b))b.classList.remove('held')
  }
  b.addEventListener('pointerdown',down)
  for(const k of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,up)
}
function blur(){release();if(ui.mode==='running'&&!r.finished)mode('paused')}
addEventListener('blur',blur)
document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()})
const down=(a,b)=>Number(pressed.has(a)||pressed.has(b)||Array.from(pointers.values()).some(el=>el.dataset.key===a))
function render(ms){
  if(interrupted)return
  const delta=stamp?Math.max(0,Math.min((ms-stamp)*.001,.12)):0
  stamp=ms
  if(ui.mode==='ready'||ui.mode==='gear')ui.t+=delta
  if(ui.mode==='gear')ui.spin+=(ui.turn-ui.spin)*(media('(prefers-reduced-motion: reduce)')?1:Math.min(1,delta*12))
  if(ui.mode==='running'){
    if(!r.finished&&budget.sample(delta)){
      const {w,h}=layout()
      resizeBuffers(w,h)
    }
    acc+=delta*(ui.demo?3:1)
    const steer=stick.value||(down('ArrowRight','KeyD')-down('ArrowLeft','KeyA')),brake=down('ArrowDown','KeyS')
    while(acc>=step&&!r.finished){
      if(ui.demo){demoJump(r);demoDash(r)}
      tick(r,ui.demo?pilot(r):steer,!ui.demo&&brake)
      if(!ui.demo){
        const nextMoment=takeMoment(r,moment)
        if(nextMoment!==moment){
          moment=nextMoment
          ui.shutterAt=r.time
          audio?.play('shutter')
        }
      }
      acc-=step
    }
    if(!ui.demo)controls()
    ui.t=r.time
    audio?.update(r)
    if(r.finished){
      finishDelay+=delta
      if(!ui.demo&&finishDelay<(media('(prefers-reduced-motion: reduce)')?.25:finaleSeconds)){ui.t+=finishDelay}
      else{finishDelay=0;results();view.draw(r,ui)}
    }
  }else if(ui.demo&&ui.mode==='finish'){
    finishDelay+=delta;ui.t=r.time+finishDelay
    if(finishDelay>finaleSeconds)reset()
    else view.draw(r,ui)
  }
  if(!album.visible()&&['running','ready','gear'].includes(ui.mode))view.draw(r,ui)
  frame=requestAnimationFrame(render)
}
function failed(msg){
  $('loading').hidden=false;$('status').textContent=msg;$('retry').hidden=false
}
on('retry',()=>location.reload())
const canvas=$('world')
canvas.addEventListener('pointerdown',e=>{
  if(e.button===0&&ui.mode==='running'&&!ui.demo&&active.id===0&&r.s<66){
    e.preventDefault()
    tryHop()
  }
})
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();blur();interrupted=true;cancelAnimationFrame(frame)
  $('loading').hidden=false;$('status').textContent='图形暂时中断，已保留本趟进度'
  timer=setTimeout(()=>failed('图形恢复超时，可重新载入雪场'),6000)
})
canvas.addEventListener('webglcontextrestored',()=>{
  if(!view||++attempts>2){failed('图形多次中断，请重新载入雪场');return}
  clearTimeout(timer)
  requestAnimationFrame(()=>{
    try{
      view.draw(r,ui);interrupted=false;stamp=0
      $('loading').hidden=true;frame=requestAnimationFrame(render)
    }catch{failed('恢复失败，请重新载入雪场')}
  })
})
async function init(){
  if(!canvas.getContext('webgl2',graphicsOptions(light))){
    failed('当前环境无法使用 WebGL 2，请在支持图形加速的浏览器打开。');return
  }
  app=await platform()
  try{
    const saved=await app.load()
    for(const m of maps){
      const rec=saved[m.id]
      if(!rec)continue
      if(hasSeal(rec))records[m.id].lanternYear=year
      records[m.id].master=rec.master===true
      if(Number.isInteger(rec.tokens)&&rec.tokens>=0&&rec.tokens<=m.trials.length)records[m.id].tokens=rec.tokens
      const current=rec.season===season
      const classic=current?rec.classic:rec.best
      if(Number.isFinite(classic))records[m.id].classic=classic
      if(current&&Number.isFinite(rec.best))records[m.id].best=rec.best
      if(Array.isArray(rec.stars)&&rec.stars.length===3)records[m.id].stars=rec.stars.map(Boolean)
      if(current&&Array.isArray(rec.previous?.checks)&&rec.previous.checks.length===m.gates.length&&Array.isArray(rec.previous.track))records[m.id].previous=rec.previous
    }
    if(saved[3])kit=kitFor(saved[3],records.map(o=>o.stars[2]))
  }catch{warning='存档不可用，进度仅本次有效'}
  document.title='三峰滑雪 · '+edition
  r=start(active,kit)
  insets=await app.insets()
  view=await makeView(canvas,$('hud'),light);resize()
  let revision=0
  addEventListener('resize',async()=>{
    const id=++revision
    release()
    resize()
    const next=await app.insets()
    if(id!==revision)return
    if(mini){insets=next;resize()}
    view.draw(r,ui)
  })
  mode('ready');view.draw(r,ui)
  $('loading').hidden=true
  frame=requestAnimationFrame(render)
}
init().catch(error=>{failed('雪场加载失败，请检查图形加速或重试。');console.error(error)})
