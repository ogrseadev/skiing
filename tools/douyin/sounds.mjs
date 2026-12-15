import {sample,rate} from '../../src/foley.mjs'
import {effectNames} from './src/mix.mjs'
// Bake the Douyin mix into PCM so the same balance reaches the phone and
// the offline preview. Short cues are compared over 400 ms, not by peak.
const gainDb={crash:-5.2,splinter:-9,pole:-2.5,landing:-5,takeoff:0,gate:5.5,
  dash:-7,ember:3,lantern:-1.5,ring:-1.25,shutter:-4.5,finish:0}
export const cues=effectNames
export function wav(name){
  return pcm16(sample(name),10**(gainDb[name]/20))
}
export function pcm16(data,gain=1){
  const bytes=data.length*2,b=Buffer.alloc(44+bytes)
  b.write('RIFF');b.writeUInt32LE(36+bytes,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16)
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28)
  b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(bytes,40)
  for(let i=0;i<data.length;i++)b.writeInt16LE(Math.round(data[i]*gain*32767),44+i*2)
  return b
}
