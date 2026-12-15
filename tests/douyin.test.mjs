import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {mount,attempt} from '../tools/douyin/src/card.mjs'
import {session} from '../tools/douyin/src/session.mjs'
import {selectMap,step,pilot} from '../src/race.mjs'
import {demoJump} from '../src/jumps.mjs'
import {maps} from '../src/maps.mjs'
import {wav,cues} from '../tools/douyin/sounds.mjs'
import {scores,createMix,effectNames} from '../tools/douyin/src/mix.mjs'

test('feed challenge judges the actual height over the first feather',()=>{
  for(const p of [0,.1,.95,1])assert.equal(attempt(p).score.got,false)
  for(const p of [.39,.5,.64])assert.equal(attempt(p).score.got,true)
  assert.ok(attempt(.5).score.perfect)
  const shot=attempt(.5)
  assert.equal(shot.height(0),0)
  assert.equal(shot.height(shot.end),0)
  assert.equal(shot.score.lift,shot.height(shot.eta))
})
test('feed timer ignores late callbacks, stops offscreen and supports replay',t=>{
  const pending=new Map(),labels=[]
  let seq=0,now=0
  t.mock.method(Date,'now',()=>now)
  t.mock.method(globalThis,'setTimeout',fn=>{pending.set(seq,fn);return seq++})
  t.mock.method(globalThis,'clearTimeout',id=>pending.delete(id))
  const ctx=new Proxy({
    createLinearGradient:()=>({addColorStop(){}}),
    measureText:()=>({width:20}),fillText:s=>labels.push(s)
  },{get:(o,k)=>o[k]??(()=>{})})
  const feed=mount({canvas:{getContext:()=>ctx},width:343,height:300,dpr:2})
  const old=pending.get(0)
  function frames(n){
    for(let i=0;i<n;i++){
      const [key,fn]=[...pending][0]
      now+=32;pending.delete(key);fn()
    }
  }
  frames(23)
  feed.tap();feed.hide();feed.hide()
  assert.equal(pending.size,0)
  now+=4000
  feed.show();feed.show();old()
  assert.equal(pending.size,1)
  frames(1)
  assert.equal(labels.at(-1),'腾空中…')
  while(pending.size&&now<9000)frames(1)
  assert.equal(pending.size,0)
  assert.ok(labels.includes('完美起跳！'))
  feed.tap()
  assert.equal(pending.size,1)
  feed.dispose();feed.show()
  assert.equal(pending.size,0)
})
test('left thumb and right thumb are independent and pause releases both',()=>{
  const game=session({read:()=>null})
  game.press(0,'start')
  game.press(1,'steer',1);game.press(2,'brake')
  game.update(.1)
  assert.ok(game.state.r.yaw>0&&game.state.r.brake>0)
  game.release(2);game.move(1,-.5)
  assert.equal(game.state.brake,false)
  assert.equal(game.state.steer,-.5)
  game.press(3,'brake');game.pause()
  assert.equal(game.state.steer,0)
  assert.equal(game.state.brake,false)
  const time=game.state.r.time
  game.update(10)
  assert.equal(game.state.r.time,time)
  game.press(0,'resume');game.update(step)
  assert.ok(game.state.r.time>time)
})
test('three races keep separate records, reopen photos, and restore gear without saving photos',()=>{
  let saved
  const host={read:()=>saved,save:v=>{saved=structuredClone(v)}}
  const game=session(host)
  game.press(1,'gear');game.press(1,'color');game.press(1,'rider');game.press(1,'save')
  for(const map of maps){
    game.press(1,'map'+map.id);game.press(1,'start')
    const r=game.state.r
    for(let n=0;n<9000&&game.state.ui.mode==='running';n++){
      const axis=pilot(r)
      if(n===0)game.press(4,'steer',axis)
      game.move(4,axis);demoJump(r);game.update(step)
    }
    assert.equal(game.state.ui.mode,'finish')
    assert.equal(saved.records[map.id].best,r.time+r.penalty)
    assert.ok(game.state.album[map.id])
    game.press(1,'photo')
    assert.equal(game.state.photo.state.map.id,map.id)
    game.press(1,'close');game.press(1,'home')
    game.press(1,'photo');assert.equal(game.state.ui.mode,'photo')
    game.press(1,'close')
  }
  const fresh=session(host)
  assert.equal(fresh.state.r.kit.rider,1)
  assert.deepEqual(fresh.state.records,saved.records)
  assert.ok(fresh.state.album.every(item=>item===null))
  assert.ok(JSON.stringify(saved).length<1000)
})
// Platform-bound files stay on the developer's machine. Exercise the mix
// with offline clip addresses on a fresh checkout.
const bound=existsSync(new URL('../douyin/',import.meta.url))
function audioAssets(){
  if(bound)return JSON.parse(readFileSync(new URL('../douyin/src/game/assets.json',import.meta.url)))
  return Object.fromEntries([...scores.map(s=>s.clip),...effectNames].map(name=>
    [name,'https://example.invalid/'+name+(effectNames.includes(name)?'.wav':'.mp3')]))
}
test('Douyin pauses the feed track before playing the separate course loops',()=>{
  const policy=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8')).BgmConfig
  const source=policy('../tools/douyin/feed-fields.json')
  assert.deepEqual(source,{auto_play:true,landing_behavior:'pause',bgm_ducking_volume:1})
  if(bound)assert.deepEqual(policy('../douyin/feed/feed-card.json'),source)
  const assets=audioAssets()
  const songs=maps.map(m=>assets[scores[m.id].clip])
  assert.equal(new Set(songs).size,3)
  for(const url of songs)assert.match(url,/^https:\/\/.+\.mp3$/)
})

function audioHost(){
  const clips=new Map(),events=[]
  const host={clips:audioAssets(),createClip(name){
    const clip={
      volume:0,playing:false,obeyMuteSwitch:true,
      get paused(){return !this.playing},
      onPlay(callback){this.started=callback},
      onCanplay(callback){this.ready=callback},
      onError(callback){this.error=callback},
      play(){this.playing=true;events.push('play '+name);this.started?.()},
      pause(){this.playing=false;events.push('pause '+name)},
      stop(){this.playing=false},
      destroy(){this.stop();clips.delete(name)}
    }
    clips.set(name,clip)
    return clip
  }}
  return {clips,events,host}
}
test('music survives overlapping cues, retries, mute, rapid selection and backgrounding',()=>{
  const {clips,events,host}=audioHost()
  const mix=createMix(host)
  mix.select(0)
  const pine=clips.get('pine')
  for(const name of ['ember','gate','crash','landing','crash'])mix.effect(name,1.125)
  assert.equal(clips.get('crash').playbackRate,1.125)
  assert.ok(pine.loop&&pine.playing)
  for(const player of clips.values()){
    assert.equal(player.obeyMuteSwitch,false)
    assert.equal(player.volume,1)
  }
  assert.equal(pine.volume,1)
  mix.select(0)
  assert.deepEqual(events.filter(e=>e.endsWith('pine')),['play pine'])
  mix.select(1);mix.select(2)
  assert.deepEqual(events.slice(-4),['pause pine','play cloud','pause cloud','play canyon'])
  mix.select(null)
  assert.ok(!clips.get('canyon').playing&&clips.get('crash').playing)
  mix.select(2);mix.suspend()
  assert.ok([...clips.values()].every(p=>!p.playing))
  mix.select(2)
  assert.ok(clips.get('canyon').playing&&!clips.get('crash').playing)
  mix.dispose()
  mix.select(0);mix.effect('crash')
  assert.equal(clips.size,0)
})

test('the next gesture retries silent autoplay and recovers from an external pause',()=>{
  const {clips,host,events}=audioHost()
  const create=host.createClip
  host.createClip=name=>{
    const clip=create(name),play=clip.play
    clip.play=function(){this.play=play} // Native play() returned void without starting.
    return clip
  }
  const mix=createMix(host)
  mix.select(0)
  assert.equal(clips.get('pine').playing,false)
  mix.select(0);mix.select(0)
  assert.deepEqual(events,['play pine'])
  clips.get('pine').pause()
  mix.select(0)
  assert.ok(clips.get('pine').playing)
  mix.select(1)
  clips.get('cloud').ready()
  assert.ok(clips.get('cloud').playing)
  mix.dispose()
})

test('a synchronous src error uses a temporary file and late downloads respect chapter and mute',async t=>{
  t.mock.method(console,'warn',()=>{})
  const {host,clips}=audioHost(),create=host.createClip
  const delays=new Map()
  host.localAudio=url=>new Promise(resolve=>delays.set(url,resolve))
  host.createClip=name=>{
    const clip=create(name)
    Object.defineProperty(clip,'src',{set(url){
      if(url.startsWith('https:'))this.error(Error('stream rejected'))
      else this.path=url
    }})
    return clip
  }
  const mix=createMix(host)
  mix.select(0);mix.select(1)
  delays.get(host.clips.pine)('tmp/pine')
  delays.get(host.clips.cloud)('tmp/cloud')
  await new Promise(resolve=>setImmediate(resolve))
  assert.ok(!clips.has('pine'))
  assert.equal(clips.get('cloud').path,'tmp/cloud')
  assert.ok(clips.get('cloud').playing)
  mix.effect('crash');mix.muteEffects(true)
  delays.get(host.clips.crash)('tmp/crash')
  await new Promise(resolve=>setImmediate(resolve))
  assert.ok(!clips.get('crash')?.playing)
  mix.muteEffects(false);mix.effect('crash')
  assert.ok(clips.get('crash').playing)
  mix.select(2);mix.dispose()
  delays.get(host.clips.canyon)('tmp/canyon')
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(clips.size,0)
})

test('a stalled network song falls back once and a failed local copy offers manual retry',async t=>{
  t.mock.method(console,'warn',()=>{})
  t.mock.timers.enable({apis:['setTimeout']})
  const {host,clips}=audioHost(),create=host.createClip
  let stalled=true
  host.createClip=name=>{
    const clip=create(name)
    if(stalled)clip.play=()=>{}
    return clip
  }
  host.localAudio=async()=> 'tmp/track'
  const mix=createMix(host)
  mix.select(0)
  t.mock.timers.tick(3501)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(clips.get('pine').src,'tmp/track')
  t.mock.timers.tick(3501)
  assert.equal(mix.blocked,true)
  stalled=false
  mix.select(0)
  assert.equal(mix.blocked,false)
  assert.ok(clips.get('pine').playing)
  mix.dispose()
})

test('short sounds are prepared once, without playing, before a real log hit',async()=>{
  const {host,clips,events}=audioHost()
  const downloads=[]
  let inFlight=0,peak=0
  host.localAudio=async url=>{
    downloads.push(url)
    peak=Math.max(peak,++inFlight)
    await Promise.resolve()
    inFlight--
    return 'tmp/'+url.split('/').pop()
  }
  const mix=createMix(host)
  await mix.warm()
  assert.equal(peak,2)
  assert.equal(clips.size,effectNames.length)
  assert.deepEqual(events,[])
  assert.equal(clips.size+scores.length,15)
  const wood=clips.get('splinter')
  assert.ok(wood.src.startsWith('tmp/'))
  const game=session({read:()=>null,sound:mix.effect})
  game.press(1,'start')
  const {r}=game.state
  const log=r.map.objects.find(o=>o.kind==='log')
  Object.assign(r,{s:log.s-4,x:log.x,speed:20,cursor:r.map.objects.indexOf(log)})
  for(let i=0;!r.bumps&&i<30;i++){
    assert.equal(wood.playing,false)
    game.update(step)
  }
  assert.equal(r.bumps,1)
  assert.ok(wood.playing)
  assert.ok(r.time-r.crash<=step)
  for(const name of ['smash','pole','powderHit','brush','crash','splinter'])mix.effect(name)
  assert.ok(['pole','crash','landing','takeoff'].every(k=>clips.get(k).playing))
  assert.equal(clips.get('splinter'),wood)
  await mix.warm()
  assert.equal(downloads.length,effectNames.length)
  mix.dispose()
  assert.equal(clips.size,0)
})

test('a late collision download only primes the next contact',async t=>{
  t.mock.method(console,'warn',()=>{})
  const {host,clips,events}=audioHost()
  let now=100
  t.mock.method(Date,'now',()=>now)
  host.localAudio=async()=>{now+=200;return 'tmp/crash.wav'}
  const mix=createMix(host)
  mix.effect('crash')
  clips.get('crash').error(Error('failed stream'))
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(events.length,1)
  assert.equal(clips.get('crash').src,'tmp/crash.wav')
  mix.effect('crash')
  assert.equal(events.length,2)
  mix.dispose()
})

test('a collision during warmup reuses the pending file only while the hit is fresh',async t=>{
  let now=0
  t.mock.method(Date,'now',()=>now)
  for(const delay of [20,200]){
    const {host,clips,events}=audioHost()
    let complete
    host.localAudio=url=>url===host.clips.splinter?new Promise(done=>{complete=done}):Promise.resolve('tmp/cue')
    const mix=createMix(host)
    const warming=mix.warm()
    mix.effect('splinter')
    assert.ok(!clips.has('splinter'))
    now+=delay
    complete('tmp/wood')
    await warming
    assert.equal(clips.get('splinter').src,'tmp/wood')
    assert.deepEqual(events,delay===20?['play splinter']:[])
    mix.dispose()
  }
})

test('backgrounding or quitting during warmup never starts a player',async()=>{
  const {host,clips}=audioHost()
  host.localAudio=async url=>url
  const mix=createMix(host)
  const warming=mix.warm()
  mix.suspend()
  await warming
  assert.equal(clips.size,0)
  const resuming=mix.warm()
  mix.dispose()
  await resuming
  assert.equal(clips.size,0)
})

test('music preference persists across chapters and restarts without muting effects',()=>{
  let saved
  const effects=[]
  const host={read:()=>saved,save:data=>{saved=data},sound:name=>effects.push(name)}
  const game=session(host)
  game.press(1,'music');game.press(1,'next');game.press(1,'start')
  game.press(1,'dash');game.update(step)
  assert.ok(effects.includes('dash'))
  assert.equal(game.state.musicOff,true)
  assert.equal(session(host).state.musicOff,true)
  game.pause();game.press(1,'music')
  assert.equal(session(host).state.musicOff,false)
  game.press(1,'effects')
  assert.equal(session(host).state.effectsOff,true)
  assert.equal(session(host).state.musicOff,false)
})

test('exported original sound effects use valid mono PCM headers',()=>{
  for(const name of cues){
    const bytes=wav(name)
    assert.equal(bytes.toString('ascii',0,4),'RIFF')
    assert.equal(bytes.readUInt32LE(40),bytes.length-44)
    assert.equal(bytes.readUInt16LE(22),1)
  }
})

import {landscapeHost,viewport,screenDensity,raceBudget} from '../tools/douyin/src/landscape.mjs'
import {promptLayout,drawGripPrompt} from '../tools/douyin/src/grip.mjs'
import {Matrix4,Group,PerspectiveCamera,Mesh,BoxGeometry,MeshStandardMaterial,DynamicDrawUsage} from 'three'
import {alpine} from '../src/alpine.mjs'
import {batchRider} from '../tools/douyin/src/rider-batches.mjs'
import {menu} from '../tools/douyin/src/menu.mjs'
test('clockwise game rotation keeps both thumbs aligned and clears the right gesture area',()=>{
  for(const [w,h,inset] of [[375,722,20],[320,479,0],[430,830,34],[844,390,12]]){
    const screen=viewport(w,h,inset)
    const ctx=new Proxy({canvas:{width:screen.width,height:screen.height},
      createLinearGradient:()=>({addColorStop(){}}),measureText:()=>({width:20})
    },{get:(o,k)=>o[k]??(()=>{})})
    const panel=menu(ctx),s=panel.scale(screen)
    const W=(screen.width-screen.right)/s,H=(screen.height-screen.bottom)/s
    const game=session({read:()=>null})
    const finger=(x,y,id=1)=>screen.point(w<h?{id,x:w-y*s,y:x*s}:{id,x:x*s,y:y*s})
    function press(p,expected){
      const key=panel.hit(p.x,p.y)
      assert.equal(key,expected)
      game.press(p.id,key,panel.axis(p.x))
    }
    panel.draw(game.state,screen)
    press(finger(146,H/2+136),'start')
    panel.draw(game.state,screen)
    press(finger(106,H-70),'steer')
    press(finger(W-125,H-41,2),'brake')
    assert.ok(game.state.steer>.7&&game.state.brake)
    press(finger(W-35,30,3),'pause')
    panel.draw(game.state,screen)
    assert.equal(game.state.steer,0)
    assert.equal(game.state.brake,false)
    press(finger(W/2,H/2+129),'resume')
    assert.equal(game.state.ui.mode,'running')
  }
})

test('first WebGL buffer and every subsequent resize follow the host, including quality changes',()=>{
  let density
  const size=[],transforms=[]
  const renderer={setPixelRatio(d){density=d},setSize(w,h){
    size.push([Math.floor(w*density),Math.floor(h*density)])
  }}
  const ctx={setTransform(...args){transforms.push(args)}}
  const hud={getContext:()=>ctx}
  const device=landscapeHost({renderer,hud,THREE:{Matrix4}})
  const view={resize(w,h,bw,bh){
    device.gpu.setSize(w,h)
    Object.assign(device.overlay,{width:bw,height:bh})
  }}
  for(const [w,h,scale] of [[360,703,1],[360,703,.78],[844,390,1],[375,722,1]]){
    device.resize(viewport(w,h),view,2,scale)
    assert.deepEqual(size.at(-1),[Math.floor(w*2*scale),Math.floor(h*2*scale)])
    assert.deepEqual([hud.width,hud.height],[w*2,h*2])
    assert.deepEqual(transforms.at(-1),w<h?[0,1,-1,0,w*2,0]:[1,0,0,1,0,0])
  }
})

test('portrait entry immediately offers a correctly positioned manual button',()=>{
  for(const [w,h] of [[320,479],[360,703],[390,750],[430,830]]){
    const labels=[]
    const ctx=new Proxy({canvas:{width:h*2,height:w*2},
      createLinearGradient:()=>({addColorStop(){}}),fillText:value=>labels.push(value)
    },{get:(o,k)=>o[k]??(()=>{})})
    drawGripPrompt(ctx,viewport(w,h,14))
    assert.ok(labels.includes('已横握，进入雪场'))
    const {hit,scale}=promptLayout(w,h)
    const cy=h/2+151*scale
    assert.ok(hit(w/2,cy)&&hit(w/2+122*scale,cy))
    assert.ok(!hit(w/2,h/2)&&!hit(w/2+132*scale,cy)&&!hit(w/2,cy-32*scale))
  }
})

test('the Douyin entry and staged game do not request motion sensors',()=>{
  for(const file of ['../tools/douyin/landing/index.tsx','../douyin/src/pages/index/index.tsx',
                     '../tools/douyin/src/landing.mjs','../douyin/src/game/index.js']){
    if(!bound&&file.startsWith('../douyin/'))continue
    const source=readFileSync(new URL(file,import.meta.url),'utf8')
    assert.doesNotMatch(source,/watchTilt|Accelerometer|DeviceMotion|Gyroscope/)
  }
})

test('card renders a native 3x phone, bounds large buffers and can recover from sustained overload',()=>{
  assert.equal(screenDensity(360,703,3),3)
  assert.equal(screenDensity(703,360,3),3)
  assert.equal(screenDensity(360,703,2),2)
  for(const [w,h] of [[440,956],[1024,1366],[1700,290]]){
    const density=screenDensity(w,h,4)
    assert.ok(w*h*density*density<=2300001&&Math.max(w,h)*density<=2560)
  }
  const budget=raceBudget(3)
  budget.sample(.11)
  assert.equal(budget.scale,1)
  for(let i=0;i<200;i++)budget.sample(.05)
  assert.equal(budget.scale,.67)
  for(let i=0;i<1500;i++)budget.sample(1/60)
  assert.equal(budget.scale,1)
})

test('adaptive buffers ignore isolated stalls and a steady 30 Hz, but shed sustained load quickly',()=>{
  for(const [dpr,min] of [[3,.67],[2,.78],[1.25,.88],[1,1]]){
    const budget=raceBudget(dpr)
    for(let i=0;i<120;i++)assert.equal(budget.sample(i%28===0?.12:1/30),false)
    assert.equal(budget.scale,1)
    for(let i=0;i<22;i++)budget.sample(1/15)
    assert.equal(budget.scale,min)
    for(let i=0;i<300;i++)budget.sample(1/60)
    assert.equal(budget.scale,min)
    for(let i=0;i<1500;i++)budget.sample(1/60)
    assert.equal(budget.scale,1)
  }
})

test('native renderer resizes only once per scale change and never scales the overlay',()=>{
  const sizes=[]
  const renderer={setDrawingBufferSize:(...args)=>sizes.push(args)}
  const hud={getContext:()=>({setTransform(){}})}
  const device=landscapeHost({renderer,hud,THREE:{Matrix4}})
  const view={resize(w,h,bw,bh){
    device.gpu.setSize(w,h)
    Object.assign(device.overlay,{width:bw,height:bh})
  }}
  for(const scale of [1,.78,.67])device.resize(viewport(360,703),view,3,scale)
  assert.deepEqual(sizes,[1,.78,.67].map(scale=>[360,703,3*scale]))
  assert.deepEqual([hud.width,hud.height],[1080,2109])
})

test('rider batching keeps moving joints, adjustable colours and dynamic cloth independent',()=>{
  const root=new Group(),arm=new Group()
  root.add(arm)
  const dye=new MeshStandardMaterial({roughness:.68})
  const plain=color=>new MeshStandardMaterial({roughness:.78,color})
  function part(parent,m,x){
    const mesh=new Mesh(new BoxGeometry(),m)
    mesh.castShadow=true
    mesh.position.x=x
    parent.add(mesh)
    return mesh
  }
  part(root,plain(0xff0000),1)
  part(root,plain(0xffffff),3)
  part(arm,dye,1)
  part(arm,dye,3)
  const cloth=part(arm,dye,5)
  cloth.geometry.attributes.position.setUsage(DynamicDrawUsage)
  batchRider(root)
  assert.equal(root.children.length,2)
  const hardware=root.children.find(o=>o.isMesh)
  hardware.geometry.computeBoundingBox()
  assert.equal(hardware.geometry.boundingBox.min.x,.5)
  assert.equal(hardware.geometry.boundingBox.max.x,3.5)
  assert.equal(hardware.geometry.attributes.color.getY(0),0)
  assert.equal(hardware.geometry.attributes.color.getY(24),1)
  assert.equal(arm.children.length,2)
  assert.equal(cloth.parent,arm)
  assert.equal(arm.children.find(o=>o!==cloth).material,dye)
})

test('card terrain strips meet at exactly the same positions, normals and UVs on all courses',t=>{
  const ctx=new Proxy({
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    createLinearGradient:()=>({addColorStop(){}})
  },{get:(o,k)=>o[k]??(()=>{})})
  const old=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  t.after(()=>{selectMap(0);if(old)globalThis.document=old;else delete globalThis.document})
  const assets=new Map(),lens=new PerspectiveCamera(54,703/360,.075,420)
  for(const map of maps){
    selectMap(map.id)
    const group=new Group()
    const refresh=alpine(group,true,assets)
    const strips=()=>group.children.filter(o=>o.renderOrder===-100)
    for(let s=0;s<=map.finish;s+=32){
      lens.position.z=5-s
      lens.rotation.set(-.32,.25*Math.sin(s/110),0)
      refresh(s,lens)
      assert.ok(strips().some(o=>o.visible&&o.geometry.attributes.position.getZ(0)<=-s&&
        o.geometry.attributes.position.getZ(o.geometry.attributes.position.count-1)>=-s))
      if(s===0)assert.ok(strips().length<10)
    }
    const parts=strips().map(o=>o.geometry)
    assert.equal(parts.length,19)
    assert.equal(strips()[0].material.map,assets.get('snow'))
    for(let i=1;i<parts.length;i++){
      const a=parts[i-1],b=parts[i]
      const width=a.parameters.widthSegments+1
      for(const key of Object.keys(a.attributes)){
        const row=width*a.attributes[key].itemSize
        assert.deepEqual(a.attributes[key].array.subarray(row,2*row),b.attributes[key].array.subarray(-2*row,-row))
      }
    }
    lens.position.z=5
    refresh(0,lens)
    assert.equal(strips().length,parts.length)
    assert.equal(strips().at(-1).visible,false)
  }
})

import {music} from '../tools/douyin/music.mjs'

test('open preview has distinct, non-silent PCM loops for the feed and three courses',()=>{
  const durations=new Set()
  for(const name of ['feed',...scores.map(s=>s.clip)]){
    const bytes=music(name)
    assert.equal(bytes.toString('ascii',0,4),'RIFF')
    assert.equal(bytes.readUInt32LE(40),bytes.length-44)
    const length=(bytes.length-44)/bytes.readUInt32LE(28)
    if(name==='feed')assert.ok(length>17&&length<18)
    durations.add(length)
    let peak=0
    for(let i=44;i<bytes.length;i+=2)peak=Math.max(peak,Math.abs(bytes.readInt16LE(i)))
    assert.ok(peak>1000&&peak<32767)
  }
  assert.equal(durations.size,4)
})
