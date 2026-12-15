import {makeView} from '../../../src/view.mjs'
import {texture} from '../../../src/primitives.mjs'
import {session} from './session.mjs'
import {landscapeHost,viewport,screenDensity,raceBudget} from './landscape.mjs'
import {drawGripPrompt,promptLayout} from './grip.mjs'
import {menu} from './menu.mjs'
import {createMix} from './mix.mjs'
import {batchRider} from './rider-batches.mjs'

// The distant mountain mesh and skier goggles share the same image. A local
// gradient keeps them drawable when the hosted panorama is not available.
async function skyTexture(host){
  if(host.panorama){
    try{
      // Remote images can be visible in a 2D preview but cannot be uploaded
      // to WebGL. Decode the platform temporary file before creating a texture.
      const path=host.localImage?await host.localImage(host.panorama):host.panorama
      if(!host.alive())throw Error('已退出雪场')
      const image=host.canvas.createImage()
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('雪山全景解码超时')),5000)
        image.onload=()=>{clearTimeout(timer);resolve()}
        image.onerror=error=>{clearTimeout(timer);reject(error)}
        image.src=path
      })
      if(!host.alive()||!image.width||!image.height)throw Error('无可用全景')
      const width=Math.min(2048,image.width),height=Math.round(width*image.height/image.width)
      return texture(width,height,(ctx,w,h)=>{
        ctx.drawImage(image,0,0,w,h)
        // Reject an unreadable source here, before the driver silently draws black.
        ctx.getImageData(0,0,1,1)
      })
    }
    catch(error){console.warn('雪山全景加载失败',error)}
  }
  return texture(512,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h*.68)
    g.addColorStop(0,'#24498b');g.addColorStop(.45,'#72b7ec');g.addColorStop(1,'#f2f9ff')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let k=0;k<3;k++){
      c.beginPath();c.moveTo(0,h)
      for(let x=0;x<=w;x++){
        const y=115+16*k+16*Math.sin(x*.052+k)+8*Math.cos(x*.135+k)+3*Math.sin(x*.59+k)
        c.lineTo(x,y)
      }
      c.lineTo(w,h);c.fillStyle=['#f2f7ff','#b7d4ee','#719ac5'][k];c.fill()
    }
  })
}
export async function mount(host){
  const {renderer,canvas,THREE}=host
  const sky=await skyTexture(host)
  if(!host.alive()){sky.dispose();throw Error('已退出雪场')}
  const display=landscapeHost(host)
  const {ctx,overlay}=display
  const view=await makeView(canvas,overlay,true,{
    renderer:display.gpu,sky,cacheCourses:true,prepareRider:batchRider,partialUploads:true
  })
  const mix=createMix(host)
  const game=session({...host,sound:mix.effect}),panel=menu(ctx)
  let displayed=game.state.r.map.id
  // At 3x, sustained slow frames can step all the way back to about 2x.
  const budget=raceBudget(host.dpr)
  let width,height,screen,disposed=false,hidden=false,stamp=null,playing=false,lastMode
  // Confirm once per visit in a portrait container. Resizing or returning
  // from the background keeps the same session and the same confirmation.
  let awaitingGrip=true
  function syncMusic(){
    const {r,musicOff,effectsOff}=game.state
    mix.muteEffects(effectsOff)
    mix.select(awaitingGrip||musicOff?null:r.map.id)
  }
  function buffers(){
    const d=screenDensity(width,height,host.dpr)
    display.resize(screen,view,d,budget.scale)
  }
  function resize(w,h,bottom){
    if(disposed||!w||!h)return
    const previous=screen
    screen=viewport(w,h,bottom)
    width=screen.width;height=screen.height
    game.clear()
    THREE.setDisplaySize({width:w,height:h})
    buffers()
    if(!screen.rotated)awaitingGrip=false
    if(hidden)return
    if(previous?.rotated!==screen.rotated)syncMusic()
    draw();schedule()
  }
  function draw(){
    const state=game.state,{r,ui,photo}=state
    if(awaitingGrip){
      drawGripPrompt(ctx,screen)
      return
    }
    // Resolve the final selection once, even when Start, gear, or a resize
    // arrives before the menu's next animation frame.
    if(displayed!==r.map.id){
      view.setMap(r.map.id)
      displayed=r.map.id
    }
    ui.bottom=screen.bottom/height
    ui.right=screen.right/width
    ui.padSpace=(screen.right+170*panel.scale(screen))/width
    display.centerStart(ui.mode==='running'||ui.mode==='paused'?r.time:Infinity)
    if(photo){
      ctx.clearRect(0,0,overlay.width,overlay.height)
      view.draw(photo.state,{mode:'running',still:photo,t:photo.state.time})
    }else view.draw(r,ui)
    panel.draw(state,screen,mix.blocked)
    lastMode=ui.mode
  }
  function loop(active){
    if(active===playing)return
    playing=active;stamp=null
    renderer.setAnimationLoop(active?frame:null)
  }
  function schedule(){
    loop(!hidden&&!disposed&&!awaitingGrip&&['ready','gear','running'].includes(game.state.ui.mode))
  }
  function frame(){
    if(!playing||hidden||disposed)return
    try{
      const now=Date.now()
      const dt=stamp===null?0:Math.min(.12,Math.max(0,(now-stamp)*.001))
      if(stamp!==null&&game.state.ui.mode==='ready'&&dt<.05)return
      stamp=now
      if(game.state.ui.mode==='running'&&budget.sample(dt))buffers()
      game.update(dt)
      draw();schedule()
    }catch(error){loop(false);host.failed(error)}
  }
  function touch(kind,points){
    if(hidden||disposed)return
    try{
      if(awaitingGrip){
        if(kind==='down'){
          const button=promptLayout(height,width)
          if(points.some(p=>button.hit(p.x,p.y))){
            awaitingGrip=false
            syncMusic()
            draw();schedule()
          }
        }
        return
      }
      if(kind==='cancel'&&!points.length)game.clear()
      for(const point of points){
        const {id,x,y}=screen.point(point)
        if(kind==='move')game.move(id,panel.axis(x))
        else if(kind==='down'){
          const {r,ui}=game.state
          const key=panel.hit(x,y)||(ui.mode==='running'&&r.map.id===0&&r.s<66?'jump':null)
          if(ui.mode==='ready'&&(!key||key==='map'+r.map.id)){syncMusic();return}
          if(key&&!(key==='music'&&mix.blocked))game.press(id,key,panel.axis(x))
          syncMusic()
          if(key==='effects'&&!game.state.effectsOff)mix.effect('ember')
          if(ui.mode!==lastMode||game.state.ui.mode!==lastMode)break
        }else game.release(id)
      }
      if(kind==='down'&&(lastMode!=='running'||game.state.ui.mode!==lastMode)){
        const state=game.state
        if(lastMode==='ready'&&state.ui.mode==='ready'){
          // Keep the last 3D frame, but update labels, hit targets and
          // selection immediately. Consecutive taps share one scene draw.
          ctx.clearRect(0,0,overlay.width,overlay.height)
          panel.draw(state,screen,mix.blocked)
          stamp=null
          return
        }
        stamp=null;draw();schedule()
      }
    }catch(error){loop(false);host.failed(error)}
  }
  function dispose(){
    if(disposed)return
    disposed=true;loop(false);mix.dispose();game.clear();view.dispose()
    // SDK scopes may reuse this GL context after a retry. Its initial 3D
    // texture allocation requires neutral unpack flags even on a reused node.
    const gl=renderer.getContext()
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
  }
  try{resize(host.width,host.height,host.bottom)}catch(error){dispose();throw error}
  mix.warm()
  return {touch,resize,dispose,
    hide(){if(!disposed&&!hidden){hidden=true;loop(false);mix.suspend();game.pause()}},
    show(){
      if(disposed||!hidden)return
      hidden=false
      syncMusic()
      mix.warm()
      draw();schedule()
    }
  }
}
