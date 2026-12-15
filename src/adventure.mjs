import {firstContact,startDeflection,deflect} from './contact.mjs'
// Shared positions for the simulation, 3D props and the preview driver.
export function lineAt(s,path) {
  for(let i=1;i<path.length;i++){
    const [b,y]=path[i], [a,x]=path[i-1]
    if(s<=b){
      const u=Math.max(0,(s-a)/(b-a))
      return x+(y-x)*u*u*(3-2*u)
    }
  }
  return 0
}
export const stormLimit=58
export const stormLeft=r=>((stormLimit+r.bonus)*100-Math.round((r.time+r.penalty)*100))/100
export const powerNames={magnet:'磁铁',boost:'加速',shield:'护盾'}
export const hazardNames={log:'倒木',rock:'冰岩',ball:'雪球'}
export function objectX(o,t){
  return o.x+(o.swing||0)*Math.sin(t*1.26+o.s)
}
export function layout(map){
  const list=[]
  function add(kind,s,offset=0,swing=0){
    const [width,height]=({log:[5.6,1.1],rock:[4.4,2],ball:[3.2,3.2],ember:[3.6,2.6]})[kind]||[5.6,3]
    list.push({kind,s,x:lineAt(s,map.line)+offset,swing,width,height})
  }
  if(map.id===0){
    add('magnet',39)
    for(const start of [80,286,527]){
      for(let n=0;n<5;n++)add('ember',start+15*n)
    }
    add('magnet',485)
    for(const [s,x] of [[166,6],[242,10],[361,-9],[466,7],[627,-9],[716,8],[793,-7]])add('log',s,x)
  }else if(map.id===1){
    for(const j of map.jumps){
      add('boost',j.s-56)
      add('rock',j.s+21)
    }
    add('rock',258,-8);add('log',330,10.15);add('rock',506,8)
    add('log',780,8);add('rock',851,8)
  }else{
    add('shield',31);add('shield',456)
    add('ball',86,5,5);add('rock',145,-1.6)
    add('ball',248,8,4);add('log',297,8);add('rock',352,-7)
    add('ball',405,-8,4);add('ball',515,5,5);add('rock',572,-7)
    // Leave a clear landing lane for the returning blue line.
    add('log',620,10.0);add('ball',680,-8,4);add('ball',777,-8,4)
    add('rock',846,7);add('ball',918,8,4)
  }
  for(const s of [[215,661],[264,717],[192,733]][map.id])add('wing',s)
  return list.sort((a,b)=>a.s-b.s)
}
export function journey(){
  return {touches:[],deflection:null,feather:0,tokens:0,bonus:0,attempts:[],drift:-10,charges:1,dashEnd:0,cursor:0,events:[],embers:0,magnet:0,boost:0,shield:false,crash:-10,bumps:0}
}
export const attraction=(r,t)=>t<r.feather?15:t<r.magnet?9:0
// Leave pickups on their scoring plane. Physical obstacles occupy a volume,
// so they can intercept the skis before the centre reaches the marker.
export function crossObjects(r,x0,s0,lift0,dt){
  const items=r.map.objects
  deflect(r,s0,dt)
  while(r.cursor<items.length){
    const index=r.cursor,o=items[index]
    if(o.s>r.s+3.4)break
    if(hazardNames[o.kind]){
      const hit=firstContact(r,o,x0,s0,lift0,objectX(o,r.time),objectX(o,r.time+dt))
      if(!hit){
        if(r.s<o.s+({log:1.6,rock:2.5,ball:3.5})[o.kind])break
        r.cursor++
        continue
      }
      const at=r.time+dt*hit.fraction
      const smash=o.kind==='ball'&&r.dashEnd>at
      const kind=smash?'smash':r.shield?'block':'crash'
      if(kind==='block')r.shield=false
      if(kind==='crash'){
        r.crash=at;r.bumps++
        r.speed=Math.max(5,r.speed*.51)
        r.boost=0;r.dashEnd=0
      }
      const e={...hit,index,kind,at,source:o.kind}
      if(o.kind==='rock'){
        startDeflection(r,o,e,s0,lift0)
        deflect(r,s0,dt)
      }
      r.events.push(e)
      r.cursor++
      continue
    }
    if(o.s>r.s)break
    r.cursor++
    const f=(o.s-s0)/Math.max(.0001,r.s-s0)
    const at=r.time+dt*f,x=x0+(r.x-x0)*f
    const radius=(o.kind==='ember'&&attraction(r,at))||o.width/2+.24
    if(Math.abs(x-objectX(o,at))>radius||lift0+(r.lift-lift0)*f>o.height)continue
    const kind=o.kind
    if(kind==='ember'){
      r.embers++
      if(at<r.feather&&r.brake<.3)r.speed=Math.min(31,r.speed+1.05)
    }
    else if(kind==='magnet')r.magnet=at+6
    else if(kind==='boost')r.boost=at+2.4
    else if(kind==='wing')r.charges=Math.min(2,r.charges+1)
    else if(kind==='shield')r.shield=true
    r.events.push({index,kind,at,source:o.kind})
  }
}

export const dashDuration=2.35
export function dash(r){
  if(r.finished||r.air||!r.charges||r.dashEnd>r.time||r.brake>.3)return false
  r.charges--
  r.dashEnd=r.time+dashDuration
  r.events.push({kind:'dash',source:'wing',at:r.time})
  return true
}
export function rushAmount(r){
  const delta=r.dashEnd-r.time,boost=r.boost-r.time
  if(r.finished)return 0
  const ramp=(remaining,len)=>Math.max(0,Math.min(1,remaining*2.8,(len-remaining)*5))
  return Math.max(ramp(delta,dashDuration),.71*ramp(boost,2.4))*(1-r.brake)
}
// The demonstration uses ordinary inventory and controls. No assists in live play.
export function demoDash(r){
  const marks=[[82,345,730],[30,458,785],[66,335,873]][r.map.id]
  if(marks.some(s=>r.s>=s&&r.s<s+2))dash(r)
}
