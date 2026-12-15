import {build} from 'esbuild'
import {readFile,writeFile,mkdir,mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
const license=await readFile('node_modules/three/LICENSE','utf8')+'\nThree Peaks Skiing\n'+await readFile('LICENSE','utf8')
const css=await readFile('src/album.css','utf8')
const page=(await readFile('src/shell.html','utf8')).replace('</style>',css+'\n</style>')+'\n<!-- Three.js\n'+license+' -->'
await mkdir('demo',{recursive:true})
const entry='<script>/*BUNDLE*/</script>'
const common={entryPoints:['src/play.mjs'],format:'iife',minify:true,bundle:true,write:false}
const result=await build({...common,loader:{'.jpg':'dataurl'},target:'es2020',define:{__MINITOOL__:'false'}})
const code=result.outputFiles[0].text.replaceAll('</script','<\\/script')
await writeFile('demo/index.html',page.replace(entry,()=>'<script>'+code+'</script>'))
const dir=await mkdtemp(join(tmpdir(),'peaks-pack-'))
const mini=await build({...common,loader:{'.jpg':'file'},assetNames:'assets/[name]',entryNames:'app',outdir:dir,target:['es2017','chrome61'],define:{__MINITOOL__:'true'}})
for(const file of mini.outputFiles){
  await mkdir(join(dir,'assets'),{recursive:true})
  await writeFile(file.path,file.contents)
}
// CSS media queries still see the host viewport after the game rotates.
// Compile a second stylesheet with axes exchanged for portrait hosts.
function horizontalShell(html){
  return html.replace('<html lang="zh-CN">','<html lang="zh-CN" class="mini">')
    .replace(/<style>([\s\S]*?)<\/style>/,(_,css)=>{
      const turned=css.replace(/(max|min)-(width|height):/g,(_,limit,axis)=>limit+'-'+(axis==='width'?'height':'width')+':')
        .replace(/(max|min)-aspect-ratio:(\d+)\/(\d+)/g,(_,limit,x,y)=>(limit==='max'?'min':'max')+'-aspect-ratio:'+y+'/'+x)
        .replace(/v[wh]\b/g,unit=>unit==='vw'?'vh':'vw')
      return '<style media="(orientation:landscape)">'+css+'</style><style media="(orientation:portrait)">'+turned+'</style>'
    })
}
const shell=horizontalShell(page).replace(entry,'<script src="./app.js"></script>')
await writeFile(join(dir,'index.html'),shell)
const app=await readFile(join(dir,'app.js'),'utf8')
if(/\beval\(|new Function\(|\bWebAssembly\b/.test(app)||/<script>|\son\w+=/i.test(shell))throw Error('Incompatible JS')
execFileSync('zip',['-q','-X',join(dir,'mini.zip'),'index.html','app.js','assets/tyrol.jpg'],{cwd:dir})
await writeFile('demo/three-peaks-xhs.zip',await readFile(join(dir,'mini.zip')))
console.log('Web + local mini tool candidate built')
