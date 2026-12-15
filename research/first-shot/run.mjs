import {makeView} from '../../src/view.mjs'
import {start,tick,step,floorY} from '../../src/race.mjs'
import {jump,approach} from '../../src/jumps.mjs'
import {routes} from '../../src/encounters.mjs'
import {maps} from '../../src/maps.mjs'
import {snowAudio} from '../../src/audio.mjs'

const el=id=>document.getElementById(id),world=el('world'),photo=el('photo')
const map=maps[0]
// This bundle stops at the first feather. No traffic and no competing pickup cue.
map.objects=[]
routes[0]=[{...routes[0][0],pace:15.3,path:[[4,2.8],[28,3.45],[50,4.5],[63.5,4.64],[71,11.6],[90,15]]}]
let view,r,frame,mode,pressedAt,last=0,elapsed=0,sound,muted=false,best=0
function resize(){
  if(!view||mode==='album')return
  const d=Math.min(devicePixelRatio,1560/Math.max(innerWidth,innerHeight),2)
  view.resize(Math.round(innerWidth*d),Math.round(innerHeight*d))
  view.draw(r,{t:r.time,mode:'running'})
}
function show(next){
  mode=document.body.dataset.mode=next
  el('launch').hidden=next!=='ready'
  el('tip').hidden=next!=='ride'
  el('album').hidden=next!=='album'
}
function begin(){
  if(!view||mode==='ride')return
  r=start(map)
  pressedAt=null
  try{
    sound??=snowAudio(r)
    sound.mute(muted)
    sound.resume()
    sound.reset()
  }catch{sound=null;el('sound').hidden=true}
  const was=mode
  show('ride')
  if(was==='album')resize()
  last=0;elapsed=0
  hint()
  frame=requestAnimationFrame(next)
}
function tap(){
  if(mode==='ride'&&r.time<3){
    el('call').textContent='还没到，等橙色区'
    return
  }
  if(mode==='ride'&&pressedAt===null&&jump(r)){
    pressedAt=r.time
    hint()
  }
}
function hint(){
  const a=approach(r)
  if(!a)return
  const waiting=pressedAt===null,go=a.go&&waiting
  el('scale').hidden=!waiting
  el('mark').style.left=Math.min(100,Math.max(0,(.35+(.96-a.eta)*.30/.63)*100))+'%'
  const call=el('call')
  call.classList.toggle('on',go)
  if(a.eta>1.65&&call.textContent.startsWith('还没到'))return
  call.textContent=!waiting?'看镜头！':a.eta<.33?'咔嚓！':go?'现在跳！':a.eta>1.65?'等指针滑到橙色区':'准备起跳'
}
function next(now){
  if(mode!=='ride')return
  if(last)elapsed+=Math.min(.09,(now-last)/1000)
  last=now
  while(elapsed>=step&&!r.attempts.length){tick(r);elapsed-=step}
  sound?.update(r)
  if(r.attempts.length){snap();return}
  hint()
  view.draw(r,{t:r.time,mode:'running'})
  frame=requestAnimationFrame(next)
}
function snap(){
  sound?.stop()
  const a=r.attempts[0],early=pressedAt!==null&&pressedAt<3.98
  best=Math.max(a.lift,best)
  const height='离雪 '+a.lift.toFixed(2)+' 米'
  const [title,desc]=a.perfect?['这张，我俩都帅！','完美起跳 · '+height+' · 本场最高 '+best.toFixed(2)+' 米']:a.got?['火羽到手！',height+(early?' · 下次稍晚一点跳。':' · 下次稍早一点跳。')]:
    pressedAt===null?['它抢了主角位','指针进入橙色区时，点一下画面起跳。']:early?['我跳早了','等指针进橙色区再跳。']:['快门比我快','下一次，看到橙色提示就跳。']
  el('title').textContent=title
  el('coach').textContent=desc
  el('retry').textContent=a.perfect?'再拍一张':'再试一次'
  view.resize(photo.width,photo.height)
  view.draw({...r,events:[],portrait:true},{t:r.time,mode:'running',still:lens=>{
    const floor=floorY(66)
    lens.position.set(8.8,floor+1.49,-61.4)
    lens.fov=37
    lens.lookAt(3.45,floor+1.49,-66)
    lens.updateProjectionMatrix()
  }})
  const c=photo.getContext('2d')
  c.drawImage(world,0,0)
  el('save').href=photo.toDataURL('image/jpeg',.95)
  show('album')
}
el('go').onclick=el('retry').onclick=begin
el('sound').onclick=()=>{
  muted=!muted
  sound?.mute(muted)
  el('sound').setAttribute('aria-pressed',String(!muted))
  el('soundText').textContent=muted?'声音关':'声音开'
  el('sound').blur()
}
addEventListener('pointerdown',e=>{
  if(e.isPrimary&&e.button===0&&!e.target.closest('button,a'))tap()
})
addEventListener('keydown',e=>{
  if(e.code!=='Space'&&e.code!=='ArrowUp')return
  if(e.target.closest('#sound,#save'))return
  e.preventDefault()
  if(!e.repeat)(mode==='ride'?tap:begin)()
})
addEventListener('resize',resize)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){sound?.stop(true);cancelAnimationFrame(frame)}
  else if(mode==='ride'){last=0;frame=requestAnimationFrame(next)}
})
async function setup(){
  r=start(map);show('ready')
  view=await makeView(world,document.createElement('canvas'),innerWidth<900)
  resize()
  el('go').disabled=false
  el('go').textContent='出发拍照  →'
}
setup().catch(e=>{
  el('intro').textContent='雪场未能载入，请用支持 WebGL 2 的浏览器打开。'
  el('go').textContent='重新载入';el('go').disabled=false
  el('go').onclick=()=>location.reload()
  console.error(e)
})
