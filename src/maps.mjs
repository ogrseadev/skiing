import {trials} from './jumps.mjs'
import {layout,stormLeft,stormLimit} from './adventure.mjs'
// World units are metres. s measures forward progress, independent of the lateral line.
const pine=[
  [60,0,14],[128,5,12],[192,-7,12],[264,-13,10],[328,4,10],[390,13,10],
  [450,-6,10],[510,-13,9],[574,7,9],[638,14,8],[698,-9,9],[764,-3,12]
]
const sun=[
  [54,-5,15],[122,6,13],[223,6,13],[296,14,11],[364,-9,12],
  [476,-9,12],[551,11,10],[630,3,12],[746,3,11],[828,-12,10]
]
const blue=[
  [52,1,13],[112,-10,11],[168,10,10],[220,-7,9],[270,-15,8],
  [323,9,8],[377,15,8],[431,-8,8],[488,-14,8],[541,11,8],
  [593,4,12],[648,-14,8],[704,9,8],[756,14,8],[813,-10,8],[882,6,9]
]
export const maps=[
  {id:0,name:'松岭回转',level:'入门',finish:840,gates:pine,jumps:[],goal:8,
   title:'松林集福',subtitle:'沿着灯笼滑进松林，收集 9 个福包。',tip:'穿过同色双旗，拾取磁铁吸附福包，绕开倒木',challenge:'收集 9 个福包',ending:'福包集齐，带上祝福飞越云海',
   height:s=>-.236*s+1.5*Math.sin(.024*s)+.53*Math.sin(.049*s+1.7)},
  {id:1,name:'云海飞跃',level:'进阶',finish:900,gates:sun,goal:7,
   title:'飞跃花灯',subtitle:'穿过三道如意金环，为新年灯塔蓄能。',tip:'拾取青色加速，沿箭头自动起跳，飞越冰岩',challenge:'穿过 3 个金环',ending:'金环全亮，赶往峡谷灯塔',
   jumps:[{s:144,x:6,h:3.7},{s:388,x:-9,h:4.1},{s:656,x:3,h:4.6}],
   height:s=>-.296*s+3.8*Math.sin(.033*s+.8)+.94*Math.sin(.066*s-1.2)},
  {id:2,name:'暮雪峡谷',level:'高手',finish:960,gates:blue,jumps:[],goal:11,
   title:'烟花守岁',subtitle:'赶在风暴前点亮灯塔，一起看新春焰火。',tip:'冲刺能击碎雪球，护盾可抵挡一次碰撞',challenge:'赶在风暴前完赛',ending:'灯塔亮起，山谷重见光明',
   height:s=>-.427*s+6.6*Math.sin(.039*s+.92)+1.04*Math.sin(.079*s-1.1)}
]
for(const map of maps){
  map.line=[[0,0],...map.gates,[map.finish,0]]
  for(const j of map.jumps){
    map.line.push([j.s,j.x],[j.s+44,j.x])
    j.target=j.s+18
    j.rise=2*j.h/21
    // Target is centred on a typical full-speed ballistic path.
    const p=(map.height(j.s+.2)-map.height(j.s-.2))/.4+j.rise
    j.y=map.height(j.s)+j.h+18*p-4.905*(18/21)**2+1.35
  }
  map.line.sort((a,b)=>a[0]-b[0])
  map.objects=layout(map)
  map.trials=trials(map)
}
export {baseY,ground,incline} from './surface.mjs'
export function objectives(r){
  const m=r.map, mission=[r.embers>=9,r.rings===3,stormLeft(r)>=0][m.id]
  return [
    {text:'抵达终点',ok:r.finished},
    {text:'通过 '+m.goal+' 道旗门',ok:r.finished&&r.hits>=m.goal},
    {text:m.challenge,ok:r.finished&&mission}
  ]
}

export function mastery(r){
  return objectives(r).every(g=>g.ok)&&r.hits===r.map.gates.length&&r.bumps===0&&r.tokens===r.map.trials.length
}
