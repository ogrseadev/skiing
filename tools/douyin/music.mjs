// Eight-bar loops for the standalone demo. No remote samples or account IDs.
import {rate} from '../../src/foley.mjs'
import {pcm16} from './sounds.mjs'

const tracks={
  feed:   [110, [60,65,57,67], [0,4,7,12, 9,7,4,2, 7,9,12,16, 14,12,7,4]],
  pine:   [120, [62,59,55,57], [0,7,4,9, 12,7,9,4, 5,4,2,7, 4,2,0,2]],
  cloud:  [132, [65,60,62,58], [12,7,9,4, 7,12,16,14, 9,12,7,5, 4,7,2,4]],
  canyon: [144, [57,53,60,55], [0,3,7,10, 12,10,7,5, 3,7,10,15, 14,10,7,3]]
}

export function music(name){
  const [bpm,roots,melody]=tracks[name]
  const beat=60/bpm
  const mix=new Float32Array(Math.round(32*beat*rate))
  // Wrap note tails into the first bar so the loop remains continuous.
  function pluck(at,note,length,volume,bright=0){
    const start=Math.round(at*beat*rate),duration=length*beat
    const omega=2*Math.PI*440*2**((note-69)/12)
    for(let i=0;i<duration*rate;i++){
      const t=i/rate,phase=t*omega
      const envelope=Math.min(1,t/.008)*(1-t/duration)**3
      mix[(start+i)%mix.length]+=volume*envelope*(
        Math.sin(phase)+bright*Math.sin(phase*2.01)*Math.exp(-9*t))
    }
  }
  for(let bar=0;bar<8;bar++){
    const root=roots[bar%4],base=bar*4
    for(const offset of [0,2]){
      pluck(base+offset,root-24,2.2,.12)
      pluck(base+offset+.5,root-5,1.25,.043,.28)
    }
    const phrase=bar%2?8:0
    for(const step of [0,2,3,5,6]){
      if(bar===7&&step>3)continue
      const n=melody[phrase+(step+(bar>=4?2:0))%8]
      pluck(base+step/2,roots[0]+n,1.6,.095,.38)
    }
    if(bar===7)pluck(base+3,roots[0]+12,2.6,.1,.4)
  }
  return pcm16(mix)
}
