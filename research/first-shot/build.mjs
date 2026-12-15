// Run from the project root. Only the standalone experiment gets the still camera.
import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'

const dir='research/first-shot/'
const entry='    renderer.clear()'
const experiment={
  name:'finish-camera',
  setup(builder){
    // Keep the approach marker during play and omit it from the photograph.
    builder.onLoad({filter:/[/\\]src[/\\]flight-art\.mjs$/},async ({path})=>{
      const source=await readFile(path,'utf8')
      return {contents:source.replace('base.visible=dist<104','base.visible=!r.portrait&&dist<104')}
    })
    builder.onLoad({filter:/[/\\]src[/\\]view\.mjs$/},async ({path})=>{
      const source=await readFile(path,'utf8')
      if(source.split(entry).length!==2)throw Error('请检查取景机位')
      return {contents:source.replace(entry,`    if(ui.still)ui.still(lens)
${entry}`)}
    })
  }
}
const bundle=await build({entryPoints:[dir+'run.mjs'],format:'iife',minify:true,bundle:true,write:false,
  loader:{'.jpg':'dataurl'},target:'es2020',define:{__MINITOOL__:'false'},plugins:[experiment]})
const template=await readFile(dir+'frame.html','utf8')
const license=await readFile('node_modules/three/LICENSE','utf8')
await writeFile('research/松岭首拍.html',template.replace('/*GAME*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))+'\n<!-- Three.js\n'+license+' -->')
