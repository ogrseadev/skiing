"""Offline interest-card replay. Probe only an in-memory copy of the generated game."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,json,sys

out=Path('out/douyin-check/perf')
out.mkdir(parents=True,exist_ok=True)
name=sys.argv[1] if len(sys.argv)>1 else 'after'
bundle=Path(sys.argv[2]) if len(sys.argv)>2 else Path('out/douyin-adapter/src/game/index.js')
code=bundle.read_text().replace('export function createGame','window.landing = function')
code=code.replace('panel = menu(ctx);', '''
panel = menu(ctx);
window.probe = {game,draw,view,ground,active:()=>active.id,
  sample:dt=>{if(budget.sample(Math.min(.12,dt)))buffers()}}
''')
for fn in ['snowMap','forest','piste','canyonMaterial','courseArt','adventure','festivalArt','start','setMap','alpine']:
    code=code.replace('function '+fn+'(','''function %s(...a){
        let begin=performance.now()
        try{return _%s(...a)}finally{times.%s=(times.%s||0)+performance.now()-begin}
      }
      function _%s('''%((fn,)*5),1)
sdk=Path('tools/douyin/node_modules/@open-dy/threejs/lib/index.js').read_text()
sky='data:image/jpeg;base64,'+base64.b64encode(Path('assets/tyrol.jpg').read_bytes()).decode()
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':703,'height':360},device_scale_factor=3)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:450]) if m.type=='error' else None)
    page.route("**/*",lambda route:route.abort())
    page.set_content('<style>*{margin:0}canvas{position:absolute;top:360px;left:0;width:360px;height:703px;transform-origin:0 0;transform:rotate(-90deg)}</style><canvas id="world"></canvas><canvas id="hud"></canvas>')
    page.add_script_tag(content='window.sdk={};(function(exports){'+sdk+'})(sdk);')
    page.add_script_tag(content=code)
    result=page.evaluate('''async ([panorama,antialias]) => {
      const canvas=world
      canvas.requestAnimationFrame=window.requestAnimationFrame.bind(window)
      canvas.cancelAnimationFrame=window.cancelAnimationFrame.bind(window)
      canvas.createImage=()=>new Image()
      // The SDK asks the native canvas for a context without passing the
      // renderer options. Force a real single-sample context for this case.
      if(!antialias)canvas.getContext('webgl2',{antialias:false})
      const api={getSystemInfoSync:()=>({pixelRatio:3})}
      const THREE=sdk.createScopedThreejs(canvas,{api,displaySize:{width:360,height:703}})
      const renderer=new THREE.WebGLRenderer({antialias,preserveDrawingBuffer:true})
      const gl=renderer.getContext()
      renderer.info.autoReset=false
      renderer.setAnimationLoop=fn=>window.next=fn
      window.times={}
      window.ren=renderer
      window.tap=(x,y)=>app.touch('down',[{id:1,x:360-y*360/354,y:x*360/354}])
      window.stats=()=>({times,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],hud:[hud.width,hud.height],
        samples:gl.getParameter(gl.SAMPLES),memory:{...ren.info.memory},render:{...ren.info.render}})
      const t0=performance.now()
      window.app=await landing({canvas,hud,THREE,renderer,panorama,createSurface:()=>document.createElement('canvas'),
        dpr:3,width:360,height:703,bottom:14,alive:()=>true,failed:e=>console.error(e.stack),
        read:()=>null,save:()=>{}})
      app.touch('down',[{id:1,x:180,y:503}])
      return {mountToMenu:performance.now()-t0,...stats()}
    }''',[sky,'fxaa' not in name])
    rows=[]
    print(result,flush=True)
    if 'fxaa' in name: assert result['samples']<=1,result
    def shot(s,clip=None):
        page.screenshot(path=str(out/(name+'-'+s+'.png')),clip=clip)
    if name.startswith('motion-'):
        motion=page.evaluate(Path('tools/douyin/motion.js').read_text(),
            dict(frames=48,adaptive=name.endswith('-dynamic')))
        print(motion['metrics'],flush=True)
        shot('finish')
        (out/(name+'.json')).write_text(json.dumps(motion,indent=2))
        page.evaluate("app.dispose()")
        assert not errors,errors[:2]
        browser.close()
        raise SystemExit(0)
    if 'fxaa' not in name:
        for i in [1,2,0,1,2,0]:
            page.evaluate("ren.getContext().readPixels(0,0,1,1,6408,5121,new Uint8Array(4))")
            row=page.evaluate('''async i=>{
                window.times={};ren.info.reset()
                const t0=performance.now()
                tap(146,103+47*i)
                const input=performance.now()-t0
                let frames=0
                while((probe.game.state.r.map.id!==i||!ren.info.render.calls)&&frames++<60){
                    await new Promise(requestAnimationFrame)
                    next()
                }
                if(probe.active()!==i||!ren.info.render.calls)throw Error('chapter mismatch')
                return {id:i,input,submitted:performance.now()-t0,frames,...stats()}
            }''',i)
            print(i,row['input'],row['submitted'],row['times'],row['memory'],flush=True)
            rows.append(row)
            if len(rows)<=3: shot('map'+str(i+1))
    race=page.evaluate('''() => {
        tap(146,313)
        const {r,ui}=probe.game.state
        if(ui.mode!=='running'||r.map.id!==0)throw Error('failed to start')
        const gate=r.map.gates[5]
        Object.assign(r,{s:387,speed:20,x:gate[1],y:probe.ground(r.map,387),time:28.95})
        ui.t=r.time
        ren.info.reset()
        probe.draw()
        return stats()
    }''')
    print('race',race,flush=True)
    shot('gate')
    shot('rider',dict(x=275,y=99,width=153,height=216))
    if name!='before':
        assert race['buffer']==race['hud']==[1080,2109]
        if rows:
            assert all(not row['times'].get('alpine') for row in rows[2:])
            assert rows[2]['memory']==rows[-1]['memory']
        # Tap two chapters and start before the next animation callback.
        # Ensure no intermediate scene is constructed and no stale timer
        # or animation from the previous run leaks into the new chapter.
        rapid=page.evaluate('''() => {
            tap(642,30)
            tap(236,257)
            if(probe.game.state.ui.mode!=='ready')throw Error('home')
            window.times={}
            ren.info.reset()
            tap(146,150)
            tap(146,197)
            if(ren.info.render.calls||probe.game.state.r.map.id!==2)throw Error('selection')
            tap(146,313)
            const {r,ui}=probe.game.state
            return [probe.active(),r.map.id,r.s,ui.mode,ren.info.render.calls>0]
        }''')
        print('rapid switch',rapid,flush=True)
        assert rapid==[2,2,0,'running',True]
        shot('rapid')
    end=page.evaluate("app.dispose();({...ren.info.memory})")
    print('after disposal',end,flush=True)
    (out/(name+'.json')).write_text(json.dumps(dict(menu=result,changes=rows,race=race,disposed=end),indent=2))
    browser.close()
    assert end==dict(geometries=0,textures=0)
    assert not errors,errors[:2]
