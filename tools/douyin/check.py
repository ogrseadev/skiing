"""Offline smoke test of the exported games, using the real scoped SDK and simulated Canvas nodes."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
output=Path('out/douyin-check')
output.mkdir(exist_ok=True,parents=True)
sdk=Path('tools/douyin/node_modules/@open-dy/threejs/lib/index.js').read_text()
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=390,height=750))
    errors=[]
    def error(e):
        errors.append(str(e))
        print(str(e)[:500],flush=True)
    page.on('pageerror',error)
    page.on('console',lambda m:error(m.text) if m.type=='error' else None)
    page.route('**/*',lambda route:route.abort())
    page.set_content('<style>*{margin:0}canvas{position:absolute;inset:0;width:100%;height:100%}</style><canvas id="world"></canvas><canvas id="hud"></canvas>')
    def inject(side):
        path=('opencard/' if side=='trial' else '')+'src/game/index.js'
        code=(Path('out/douyin-adapter')/path).read_text()
        page.add_script_tag(content=code.replace('export function createGame','window.'+side+' = function'))
    def shot(name):
        page.screenshot(path=str(output/(name+'.png')))
    inject('trial')
    for height in (436,300):
        page.set_viewport_size(dict(width=343,height=height))
        page.evaluate('''() => {
          window.card=trial({canvas:hud,width:innerWidth,height:innerHeight,dpr:2})
        }''')
        shot('card-'+str(height))
        # A second trial taps the middle of the golden interval.
        if height==300:
            page.wait_for_timeout(695)
        page.evaluate('card.tap()')
        page.wait_for_timeout(1620)
        shot('result-'+str(height))
        page.evaluate('card.dispose()')
    if sys.argv[1:]==['--feed']:
        browser.close()
        assert not errors,errors[:1]
        raise SystemExit(0)
    page.set_viewport_size(dict(width=390,height=750))
    inject('landing')
    page.add_script_tag(content='window.sdk={};(function(exports){'+sdk+'})(sdk);')
    page.evaluate('''async () => {
      const canvas=world
      canvas.requestAnimationFrame=window.requestAnimationFrame.bind(window)
      canvas.cancelAnimationFrame=window.cancelAnimationFrame.bind(window)
      canvas.createImage=()=>new Image()
      const api={getSystemInfoSync:()=>({pixelRatio:2})}
      const THREE=sdk.createScopedThreejs(canvas,{api,displaySize:{width:390,height:750}})
      const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
      window.release=()=>{app.dispose();renderer.dispose();THREE.dispose()}
      window.press=(x,y,id=1)=>app.touch("down",[{x,y,id}])
      window.app=await landing({canvas,hud,THREE,renderer,createSurface:()=>document.createElement("canvas"),
        dpr:2,width:390,height:750,bottom:20,alive:()=>true,failed:e=>console.error(e.stack),
        read:()=>null,save:data=>{window.saved=data}})
    }''')
    # Portrait host inputs map onto the player's landscape view.
    page.evaluate('''() => {
      const s=390/354
      window.tap=(x,y,id=1)=>press(390-y*s,x*s,id)
    }''')
    # The stage must not start after a missed tap, backgrounding or a timeout.
    page.evaluate('window.promptImage=hud.toDataURL()')
    page.evaluate('tap(146,313);app.hide();app.show()')
    page.wait_for_timeout(1900)
    assert page.evaluate('hud.toDataURL()===promptImage')
    shot('portrait-blocked')
    page.evaluate('press(195,539)')
    assert page.evaluate('hud.toDataURL()!==promptImage')
    shot('home')
    page.evaluate('tap(730*354/390-74,32)')
    shot('gear')
    page.evaluate('tap(146,76);tap(193,317)')
    assert page.evaluate('saved.kit.rider')==1
    for i,y in enumerate((103,150,197)):
        page.evaluate('tap(146,%d)'%y)
        shot('chapter-'+str(i+1))
        page.evaluate('tap(146,313);tap(103,284);tap(537,313,2)')
        page.wait_for_timeout(450)
        shot('race-'+str(i+1))
        page.evaluate('app.hide();app.show()')
        assert page.evaluate('hud.toDataURL()!==promptImage')
        shot('pause')
        page.evaluate('tap(228,257)')
    page.set_viewport_size(dict(width=750,height=390))
    page.evaluate('app.resize(750,390,0)')
    shot('wide')
    page.evaluate('press(163,344)')
    shot('wide-race')
    page.evaluate('release()')
    browser.close()
    assert not errors,errors[:1]
    print('SDK + simulated Canvas smoke test passed')
