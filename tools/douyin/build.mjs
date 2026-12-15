import {build,transform} from 'esbuild'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import * as three from 'three'
import {cues,wav} from './sounds.mjs'

// Export an overlay, never a fabricated platform project. No IDs or credentials.
const dest=resolve('out/douyin-adapter')
const tools='tools/douyin'
const shell=tools+'/node_modules/@open-dy/interest-card-cli/card-skills/douyin-interest-card-generate/templates/fragments/opencard'
const license=await readFile('node_modules/three/LICENSE','utf8')+'\nThree Peaks Skiing\n'+await readFile('LICENSE','utf8')
for(const side of ['landing','card']){
  const dir=join(dest,side==='card'?'opencard/src/game':'src/game')
  await mkdir(dir,{recursive:true})
  const result=await build({
    entryPoints:['tools/douyin/src/'+side+'.mjs'],format:'iife',globalName:'gameModule',
    write:false,bundle:true,target:'es2020',charset:'utf8',treeShaking:true,
    define:{'document.createElement':'host.createSurface',matchMedia:'undefined'},
    plugins:[{name:'douyin-canvas',setup(b){
      b.onResolve({filter:/^three$/},()=>({path:'scope',namespace:'runtime'}))
      b.onResolve({filter:/tyrol\.jpg$/},()=>({path:'sky',namespace:'runtime'}))
      b.onLoad({filter:/.*/,namespace:'runtime'},({path})=>({
        contents:path==='sky'?'export default host.panorama':
          Object.keys(three).map(key=>'export const '+key+'=scope.'+key).join('\n')
      }))
    }}]
  })
  const code=result.outputFiles[0].text
  if(/\b(document|window|localStorage|indexedDB|WebAssembly|eval)\b|new Function\(/.test(code))
    throw Error('Browser-only dependency in '+side)
  const js='/*! Three.js\n'+license+'*/\n'+
    '// Generated from the Three Peaks game sources. One isolated instance per mount.\n'+
    'export function createGame(host) {\n'+(side==='card'?'':'const scope=host.THREE\n')+
    code+'\nreturn gameModule.mount(host)\n}\n'
  await writeFile(join(dir,'index.js'),js)
  await copyFile('tools/douyin/'+side+'/game.d.ts',join(dir,'index.d.ts'))
  await writeFile(join(dir,'assets.json'),'{}\n')
  const page=join(dir,'../pages/index')
  await mkdir(page,{recursive:true})
  for(const filename of ['index.config.ts','index.tsx']){
    const input=join(tools,side,filename)
    await transform(await readFile(input,'utf8'),{loader:'tsx',sourcefile:input})
    await copyFile(input,join(page,filename))
  }
  if(side==='card'){
    const base=await readFile(join(shell,'src/pages/index/index.css'),'utf8')
    await writeFile(join(page,'index.css'),base+await readFile(join(tools,side,'ski.css'),'utf8'))
  }
  console.log(side,Buffer.byteLength(js),'bytes')
}
await mkdir(join(dest,'opencard/card-data'),{recursive:true})
await copyFile(tools+'/card/local-data.ts',join(dest,'opencard/card-data/local-data.ts'))
await copyFile(tools+'/DESIGN.md',join(dest,'DESIGN.md'))
const assets='out/douyin-assets'
await mkdir(assets,{recursive:true})
await copyFile('assets/tyrol.jpg',join(assets,'tyrol.jpg'))
for(const cue of cues)await writeFile(join(assets,cue+'.wav'),wav(cue))
await import('./preview.mjs')
