import {program,clips} from './program.mjs'
import {sample,beds,rate} from '../src/foley.mjs'
const perFrame=1600
export function soundtrack(frames,realtime=false){
  const out=new Float32Array(frames*perFrame*2)
  const layers=beds.map(name=>({wave:sample(name),index:0,volume:0}))
  let first=0
  for(const {sounds,bed} of program(realtime)){
    for(const [name,pitch] of sounds){
      const pcm=sample(name)
      for(let j=0;j*pitch<pcm.length*2&&first+j<out.length/2;j++){
        const x=j*pitch*rate/48000,i=Math.floor(x)
        const y=pcm[i]*(1-x+i)+(pcm[i+1]||0)*(x-i)
        out[2*(first+j)]+=y;out[2*(first+j)+1]+=y
      }
    }
    for(const [i,layer] of layers.entries()){
      const [volume,speed,pan]=bed?bed[i]:[0,1,0]
      const drift=(volume-layer.volume)/perFrame
      const left=Math.sqrt(1-pan),right=Math.sqrt(1+pan)
      const a=layer.wave
      for(let j=first;j<first+perFrame;j++){
        layer.volume+=drift
        const x=layer.index,k=Math.floor(x)
        const y=(a[k]*(1-x+k)+(a[k+1]||0)*(x-k))*layer.volume
        out[2*j]+=y*left;out[2*j+1]+=y*right
        layer.index=(x+speed*rate/48000)%a.length
      }
    }
    first+=perFrame
  }
  if(first!==frames*perFrame)throw Error('Soundtrack length mismatch '+first)
  const cuts=[0]
  if(realtime)for(const [a,b] of clips.flat())if(Number.isFinite(b))cuts.push(cuts[cuts.length-1]+b-a)
  cuts.push(frames/30)
  for(let i=0;i<out.length;i++){
    const t=i/96000
    let fade=1
    for(const cut of cuts)fade=Math.min(fade,Math.abs(t-cut)*27)
    out[i]=fade*.94*Math.tanh(1.64*out[i])
  }
  return Buffer.from(out.buffer)
}
