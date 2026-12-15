// Local inspection of the same meshes, poses and film samples used in the game.
import * as T from 'three'
import {wildlife} from '../src/wildlife.mjs'
import {maps} from '../src/maps.mjs'
import {incline} from '../src/surface.mjs'
import {program} from './program.mjs'
import {makeView} from '../src/view.mjs'

const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const mode=location.hash.slice(1)
canvas.width=1440;canvas.height=mode==='snow'?1188:mode==='race'?1620:mode==='gear'?962:1440
async function film(){
  const world=document.createElement('canvas'),hud=document.createElement('canvas')
  const view=await makeView(world,hud)
  const gear=mode==='gear'
  const picks=gear?[0,17,40]:mode==='snow'?[24,105,144,157,162,243,350,448,589,729,918,981]:[0,24,128,251,766,799]
  let number=0,index=0,active=0
  view.resize(1920,1080)
  for(const {r,frame} of program(!gear)){
    if(number++!==picks[index])continue
    if(active!==r.map.id)view.setMap(active=r.map.id)
    view.draw(r,{t:gear?frame/30:r.time,mode:gear?'gear':'running',demo:true,spin:3.55+frame*.057})
    if(gear)ctx.drawImage(world,1180,218,480,862,480*index,50,480,862)
    else if(mode==='snow')ctx.drawImage(world,index?720:1130,750,480,297,index%3*480,Math.floor(index/3)*297,480,297)
    else ctx.drawImage(world,index<2?1160:index===4?455:600,index<2?318:index>3?185:377,720,540,index%2*720,Math.floor(index/2)*540,720,540)
    if(++index===picks.length)break
  }
}
function animals(){
  const renderer=new T.WebGLRenderer({antialias:true})
  renderer.setSize(720,540)
  const map=maps[0],world=new T.Scene()
  world.background=new T.Color(0xc0d6e6)
  const sun=new T.DirectionalLight(0xfff1dd,3.6)
  sun.position.set(-2,4,-3)
  world.add(sun,new T.HemisphereLight(0xe6efff,0xd9e7ff,1.72))
  for(const [i,slot] of ['husky','shepherd','stag','fawn'].entries()){
    const root=new T.Group(),deer=i>=2,h=deer?1.43:.58
    world.add(root)
    const draw=wildlife(root,slot),camera=new T.PerspectiveCamera(33,4/3,.01,22)
    for(let j=0;j<3;j++){
      draw({map,x:0},{s:0,x:0,y:0,yaw:0,moving:j===2?1:0,phase:.21},{scale:1,offset:0,side:1},0,1)
      root.rotation.x-=incline(map,0)
      const a=[2.68,1.55,.58][j],dist=deer?5.22:2.84
      camera.position.set(Math.sin(a)*dist,h+.2,Math.cos(a)*dist)
      camera.lookAt(0,h,0);renderer.render(world,camera)
      ctx.drawImage(renderer.domElement,j*480,360*i,480,360)
    }
    world.remove(root)
  }
}
async function render(){
  if(mode==='gear'||mode==='snow'||mode==='race')await film()
  else animals()
}
render().catch(e=>{document.body.textContent=String(e)})
