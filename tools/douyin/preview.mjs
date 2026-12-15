import {music} from './music.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {cues,wav} from './sounds.mjs'
import {scores} from './src/mix.mjs'
const sdk='tools/douyin/node_modules/@open-dy/threejs/'
const read=p=>readFile(p,'utf8')
const game=async(path,name)=>(await read('out/douyin-adapter/'+path+'src/game/index.js')).replace('export function createGame','function '+name)
const codes=[await game('opencard/','trialGame'),await game('','raceGame')].join('\n')
const sky='data:image/jpeg;base64,'+(await readFile('assets/tyrol.jpg')).toString('base64')
const external='/*! '+(await read(sdk+'LICENSE'))+' */\nconst sdk={};(function(exports){'+await read(sdk+'lib/index.js')+'})(sdk);'
const escape=s=>s.replaceAll('</script','<\\/script')
const soundtrack=name=>'data:audio/wav;base64,'+music(name).toString('base64')
const bgm=soundtrack('feed')
const {BgmConfig}=JSON.parse(await read('tools/douyin/feed-fields.json'))
const clips=Object.fromEntries(cues.map(name=>[name,'data:audio/wav;base64,'+wav(name).toString('base64')]))
for(const {clip} of scores){
  clips[clip]=soundtrack(clip)
}
const html=(await read('tools/douyin/preview.html'))
  .replace('/*SDK*/',()=>escape(external)).replace('/*GAMES*/',()=>escape(codes))
  .replace('/*BGM*/',()=>bgm)
  .replace('/*LANDING_BGM*/',()=>JSON.stringify(BgmConfig.landing_behavior))
  .replace('/*SKY*/',()=>sky)
  .replace('/*SOUNDS*/',()=>JSON.stringify(clips))
await writeFile('demo/three-peaks-douyin.html',html)
