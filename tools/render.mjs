import {createServer} from 'node:http'
import {build} from 'esbuild'
import {readFile,mkdir,writeFile,mkdtemp,stat} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync,spawn} from 'node:child_process'
import {soundtrack} from './soundtrack.mjs'
const dir=await mkdtemp(join(tmpdir(),'pineridge-'))
const frames=new Set()
const pack=join(dir,'test-mini')
function extract(){
  execFileSync('unzip',['-oq','demo/three-peaks-xhs.zip','-d',pack])
}
extract()
let origin='',renderCode
const server=createServer(async(req,res)=>{
  const reply=(s,body='',type='text/plain')=>{
    res.writeHead(s,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'})
    res.end(body)
  }
  try{
    if(req.headers.host!==origin.slice(7))return reply(403)
    if(req.method==='GET'&&req.url==='/')return reply(200,await readFile('demo/index.html'),'text/html')
    if(req.method==='GET'&&['/mini/','/mini/app.js','/mini/assets/tyrol.jpg'].includes(req.url)){
      if(req.url==='/mini/')extract()
      const path=req.url.slice(6)||'index.html'
      res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:")
      return reply(200,await readFile(join(pack,path)),path.endsWith('.jpg')?'image/jpeg':path.endsWith('.js')?'text/javascript':'text/html')
    }
    if(req.method==='GET'&&req.url==='/study'){
      const code=(await build({entryPoints:['tools/study.mjs'],format:'iife',loader:{'.jpg':'dataurl'},bundle:true,write:false,minify:true})).outputFiles[0].text
      return reply(200,'<!doctype html><meta charset=utf-8><title>模型与雪迹检查</title><style>body{margin:0}canvas{width:100%;display:block}</style><canvas></canvas><script>'+code+'</script>','text/html')
    }
    if(req.method==='GET'&&req.url==='/record'){
      renderCode=(await build({entryPoints:['tools/capture.mjs'],format:'iife',loader:{'.jpg':'dataurl'},bundle:true,write:false,minify:true})).outputFiles[0].text
      return reply(200,'<!doctype html><meta charset=utf-8><title>松岭回转 · 导出</title><style>body{background:#122436;color:white;font:18px sans-serif}canvas{width:min(100%,1150px);display:block;margin:0 auto 8px}button{padding:8px}</style><canvas></canvas><button>录制全程和原速精华</button> <output>准备就绪</output><script src="/capture.js"></script>','text/html')
    }
    if(req.method==='GET'&&req.url==='/capture.js')return reply(200,renderCode,'text/javascript')
    if(req.method!=='POST'||req.headers.origin!==origin)return reply(404)
    const m=req.url.match(/^\/(frame|complete|real)\/(\d{1,4})$/)
    if(!m)return reply(400)
    const n=Number(m[2])
    if(m[1]==='frame'){
      if(req.headers['content-type']!=='image/jpeg'||Number(req.headers['content-length'])>3000000)return reply(400)
      const parts=[];let size=0
      for await (const chunk of req) {size+=chunk.length;if(size>3000000)return reply(413);parts.push(chunk)}
      const jpeg=Buffer.concat(parts)
      if(jpeg[0]!==255||jpeg[1]!==216)return reply(400)
      await writeFile(join(dir,n+'.jpg'),jpeg)
      frames.add(n)
      if(n%60===0)console.log(n,'frames')
      return reply(200)
    }
    if(!n||!Array.from({length:n},(_,i)=>frames.has(i)).every(Boolean))return reply(409)
    await writeFile(join(dir,'sound.f32'),soundtrack(n,m[1]==='real'))
    const ffmpeg=spawn('ffmpeg',['-loglevel','error','-y','-framerate','30','-i',join(dir,'%d.jpg'),'-f','f32le','-ar','48000','-ac','2','-i',join(dir,'sound.f32'),'-frames:v',String(n),'-t',String(n/30),'-c:v','libx264','-preset','fast','-crf','19','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-c:a','aac','-b:a','192k',m[1]==='real'?'demo/highlights.mp4':'demo/three-peaks.mp4'],{stdio:'inherit'})
    ffmpeg.on('exit',code=>{console.log('Encoded',n,code);reply(code===0?200:500)})
    ffmpeg.on('error',()=>reply(500))
  }catch(e){console.error(e);reply(500)}
})
server.listen(0,'127.0.0.1',()=>{origin='http://127.0.0.1:'+server.address().port;console.log('Preview',origin,'Recording',origin+'/record','Mini',origin+'/mini/','Frames',dir)})
