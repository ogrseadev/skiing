"""Reproduce a portrait host that aspect-fits the WebGL backing store."""
from pathlib import Path
from playwright.sync_api import sync_playwright

out=Path('out/douyin-check/rotation')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=360,height=800),has_touch=True,is_mobile=True,device_scale_factor=2)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://**/*',lambda route:route.abort())
    page.goto(Path('demo/three-peaks-douyin.html').resolve().as_uri())
    page.add_style_tag(content='nav{height:97px} #world{object-fit:contain} #stage{background:#0a335b}')
    page.tap('#enter')
    page.wait_for_function('!!app')
    def dimensions():
        return page.evaluate('''() => {
          const a=rect('world'),b=rect('hud'),gl=renderer.getContext()
          return [a.width,a.height,gl.drawingBufferWidth,gl.drawingBufferHeight,
            b.width,b.height,$('hud').width,$('hud').height]
        }''')
    first=dimensions()
    def shot(label):
        page.screenshot(path=str(out/(label+'.png')))
    print('First frame [layout, WebGL, layout, HUD]',first,flush=True)
    shot('prompt')
    page.touchscreen.tap(180,600)
    shot('home')
    page.touchscreen.tap(42,246)
    page.wait_for_timeout(350)
    shot('start')
    riding=dimensions()
    print('Race',riding,flush=True)
    assert first==[360,703,720,1406]*2,first
    # Adaptive resolution can lower WebGL density, but must retain the
    # stage aspect. Exercise each direction transition on the same canvas.
    for w,h in [(800,360),(360,800)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(200)
        now=dimensions()
        print('Resize',now,flush=True)
        assert now[0:2]==now[4:6]==[w,h-97],now
        for a,b,c,d in [riding[:4],now[:4],now[4:]]:
            assert abs(c*b-d*a)<=max(a,b),(a,b,c,d)
    assert not errors,errors
    browser.close()
