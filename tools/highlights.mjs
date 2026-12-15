// The real-time cut is exported directly through /record alongside the full film.
import {execFileSync} from 'node:child_process'
import {program} from './program.mjs'
for(const real of [false,true]){
  const file='demo/'+(real?'highlights':'three-peaks')+'.mp4'
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,nb_frames,duration','-of','json',file]))
  const n=Array.from(program(real)).length
  if(+info.streams[0].nb_frames!==n||Math.abs(info.streams[1].duration-n/30)>.035)throw Error('检查 '+file+' 的音画长度')
  execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-f','null','-'])
  console.log(file,n,'frames',n/30,'seconds')
}
// Use a tighter crop and play at 2/3 speed for footwork inspection.
if(process.argv.includes('--motion')){
  const cuts=[[116,199],[302,349],[397,445],[520,592],[646,737],[923,972],[1019,1090]]
  const labels=prefix=>cuts.map((_,i)=>'['+prefix+i+']').join('')
  const filters=['[0:v]split='+cuts.length+labels('in')]
  cuts.forEach(([start,end],i)=>{
    filters.push('[in'+i+']trim=start_frame='+start+':end_frame='+end+',setpts=PTS-STARTPTS,crop=1020:678:450:268[p'+i+']')
  })
  filters.push(labels('p')+'concat=n='+cuts.length+':v=1:a=0,setpts=1.5*PTS,scale=1020:678:flags=lanczos[out]')
  execFileSync('ffmpeg',['-v','error','-y','-i','demo/highlights.mp4','-an','-filter_complex',filters.join(';'),'-map','[out]','-r','20','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','demo/motion.mp4'])
}
// Short, original-speed festival reel. Cut on frame boundaries and de-click
// each audio edit, preserving the coverage of the last full firework.
if(process.argv.includes('--festival')){
  const cuts=[[0,61],[149,234],[494,582],[750,815],[1122,1291]]
  const filters=[],parts=[]
  for(const [i,[a,b]] of cuts.entries()){
    filters.push('[0:v]trim=start_frame='+a+':end_frame='+b+',setpts=PTS-STARTPTS[v'+i+']')
    filters.push('[0:a]atrim=start='+a/30+':end='+b/30+',asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st='+((b-a)/30-.05)+':d=0.05[a'+i+']')
    parts.push('[v'+i+'][a'+i+']')
  }
  filters.push(parts.join('')+'concat=n='+cuts.length+':v=1:a=1[v][a]')
  execFileSync('ffmpeg',['-v','error','-y','-i','demo/highlights.mp4','-filter_complex',filters.join(';'),
    '-map','[v]','-map','[a]','-c:v','libx264','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',
    '-c:a','aac','-b:a','160k','demo/festival.mp4'])
}
