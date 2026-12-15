import {lights,lightGates,lanternIndex,year} from './festival.mjs'
import {rng} from './primitives.mjs'

const tau=2*Math.PI
const random=rng(206)
const sparks=Array.from({length:114},(_,i)=>{
  const az=i*2.39996,z=1-2*(i+.5)/114
  const r=Math.sqrt(1-z*z)*(.84+.29*random())*(i%4===0?.61:1)
  return {x:Math.cos(az)*r,y:Math.sin(az)*r,z,life:.72+random()*.45}
})
// Point trajectories expand in depth, slow in air, and fall. Draw their
// short exposure trails before the instruments so text is always readable.
function blossom(ctx,x,y,size,age,palette,phone){
  if(age<-.32||age>1.18)return
  ctx.save();ctx.translate(x,y)
  ctx.lineCap='round'
  if(age<0){
    const v=-age/.32
    ctx.strokeStyle='#fff6b8';ctx.lineWidth=2
    ctx.beginPath();ctx.moveTo(0,size*v*v);ctx.lineTo(0,size*(v+.14)**2);ctx.stroke()
  }else{
    const expansion=t=>1.25*(1-Math.exp(-2.65*t))
    const fall=t=>.51*t*t
    const glow=ctx.createRadialGradient(0,0,0,0,0,size*.77)
    glow.addColorStop(0,palette[1]);glow.addColorStop(1,palette[1]+'00')
    ctx.globalAlpha=.51*Math.exp(-age*3.7)
    ctx.fillStyle=glow;ctx.fillRect(-size,-size,2*size,2*size)
    for(let i=0;i<sparks.length;i+=phone?2:1){
      const p=sparks[i],left=1-age/p.life
      if(left<=0)continue
      const early=Math.max(0,age-.116-.17*age)
      const a=expansion(age),b=expansion(early)
      const fa=size/(1+.21*p.z*a),fb=size/(1+.21*p.z*b)
      const px=p.x*a*fa,py=(p.y*a+fall(age))*fa
      ctx.beginPath()
      ctx.moveTo(p.x*b*fb,(p.y*b+fall(early))*fb);ctx.lineTo(px,py)
      ctx.globalAlpha=Math.min(1,left*2)*.81
      ctx.strokeStyle=palette[i%3===0?0:1];ctx.lineWidth=1.15+left*1.4;ctx.stroke()
      ctx.fillStyle=palette[1];ctx.globalAlpha*=.28;ctx.fillRect(px-2.82,py-2.82,5.64,5.64)
      ctx.fillStyle='#fffdea';ctx.globalAlpha=Math.min(1,3*left)
      ctx.fillRect(px-1.25,py-1.25,2.5,2.5)
    }
  }
  ctx.restore()
}
export function celebration(ctx,r,ui,w,h,phone){
  if(ui.calm)return
  // Keep sparks above the town and away from gate and hazard warnings.
  if(r.finished){
    const t=ui.t-r.time,unit=Math.min(w,h)
    const py=phone?.245:.204
    blossom(ctx,w*.234,h*py,unit*.192,t-.22,['#ff3852','#ffbc45'],phone)
    blossom(ctx,w*.785,h*(py+.024),unit*.167,t-.46,['#ff6d37','#ffde72'],phone)
    if(lights(r).every(Boolean)){
      blossom(ctx,w*.431,h*(py-.052),unit*.128,t-.78,['#ff4758','#ff9f5d'],phone)
      blossom(ctx,w*.865,h*(py-.057),unit*.109,t-1.1,['#ff3127','#ffc331'],phone)
      blossom(ctx,w*.145,h*(py+.05),unit*.135,t-1.37,['#ff5a66','#ffd464'],phone)
    }
    return
  }
  const i=r.checks.length-1,hit=r.checks[i],n=lanternIndex(r.map,i)
  if(!hit?.hit||n<0||ui.t-hit.at>.79)return
  const t=ui.t-hit.at
  ctx.save()
  for(const side of [-1,1]){
    for(let k=0;k<19;k++){
      const p=sparks[k]
      const x=w*(.5+side*(.302+.18*t+.205*t*p.x))
      const y=h*(.41+t*(p.y*.41-.39)+t*t*.75)
      ctx.globalAlpha=Math.min(1,(.79-t)*3)
      ctx.fillStyle=['#ffcc50','#ffeeba','#f13b28'][k%3]
      ctx.save();ctx.translate(x,y);ctx.rotate(k+side*t*10)
      ctx.fillRect(-4,-2,9,4*Math.cos(k+8*t));ctx.restore()
    }
  }
  ctx.restore()
}
export function lanternMeter(ctx,r,ui,x,y,phone){
  const hits=lights(r),indices=lightGates(r.map)
  ctx.save();ctx.translate(x,y)
  if(phone)ctx.scale(.662,.72)
  for(let i=0;i<hits.length;i++){
    const status=hits[i],ok=status===true,miss=status===false
    const next=indices[i]===r.checks.length
    ctx.save();ctx.translate(16+i*33,0)
    if(ok&&!ui.calm){
      const wave=1+.2*Math.sin(Math.min(1,(r.time-r.checks[indices[i]].at)/.6)*Math.PI)
      ctx.scale(wave,wave)
    }
    ctx.fillStyle=ok||next?'#ffd678':'#a4b5c2'
    ctx.fillRect(-7,-15,14,30);ctx.fillRect(-1,15,2,5)
    ctx.beginPath();ctx.ellipse(0,0,15.4,13.8,0,0,tau)
    ctx.fillStyle=ok?'#d21b20':miss?'#492f3b':'#182e43'
    ctx.fill();ctx.lineWidth=ok||next?1.9:1
    ctx.strokeStyle=ok||next?'#ffdc84':'#9bafbf';ctx.stroke()
    ctx.font='900 20px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillStyle=ok?'#ffe8a4':miss?'#e29ca2':'#f1f5f7'
    ctx.fillText(year[i],0,1)
    if(miss){
      ctx.beginPath();ctx.moveTo(-10,10);ctx.lineTo(10,-10);ctx.strokeStyle='#ff7e66';ctx.lineWidth=2.8;ctx.stroke()
    }
    ctx.restore()
  }
  ctx.restore()
}
