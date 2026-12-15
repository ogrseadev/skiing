"""Run with Playwright and headless Chromium installed."""
from playwright.sync_api import sync_playwright
from zipfile import ZipFile
import sys
from mimetypes import guess_type

with sync_playwright() as p, ZipFile('demo/three-peaks-xhs.zip') as package:
    browser=p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
    page.set_default_timeout(45000)
    page.on('pageerror',lambda e:print(e))
    def serve(route):
        name=route.request.url.removeprefix('https://game.test/')
        if name not in package.namelist():
            return route.abort()
        route.fulfill(body=package.read(name),content_type=guess_type(name)[0])
    page.route('**/*',serve)
    page.on('console',lambda m:print(m.text[:240],flush=True) if m.type=='error' else None)
    page.goto('https://game.test/index.html')
    page.wait_for_function("document.querySelector('#loading').hidden||!document.querySelector('#retry').hidden")
    assert page.is_hidden('#loading'),page.inner_text('#status')
    def check(ids):
        for selector in ids.split():
            item=page.locator(selector)
            assert item.is_visible(),selector
            assert item.evaluate('''e=>{
              const b=e.getBoundingClientRect()
              return b.left>=0 && b.right<=innerWidth && b.top>=0 && b.bottom<=innerHeight &&
                e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
            }'''),(selector,item.bounding_box())
    cdp=page.context.new_cdp_session(page)
    def point(selector,identifier,offset=0):
        box=page.locator(selector).bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        if w<h:
            y+=offset
        else:
            x+=offset
        return dict(x=x,y=y,id=identifier)
    def send(action,*points):
        cdp.send('Input.dispatchTouchEvent',dict(type='touch'+action,touchPoints=list(points)))
    assert page.locator('#watch').count()==0
    for w,h in [(320,568),(844,390),(390,844),(640,360)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_function(f'document.body.offsetWidth==={max(w,h)} && document.body.offsetHeight==={min(w,h)}')
        print(page.evaluate('[innerWidth,innerHeight,visualViewport.scale,document.body.offsetWidth,document.body.offsetHeight]'),flush=True)
        check('#go #book #outfit #routes>button:nth-child(3)')
        page.tap('#book')
        check('#closeBook #leaves>button:nth-child(3)')
        assert page.locator('#poster').is_hidden()
        assert page.locator('.leaf.empty').count()==3
        page.tap('#closeBook')
        page.tap('#outfit')
        check('#rotate #inspect')
        for title in ['看雪板','看全身','看近景']:
            page.tap('#inspect')
            assert page.inner_text('#inspect')==title
        page.tap('#rotate')
        page.tap('#cancelLook')
        page.tap('#go')
        check('#style #hop #dash #brake #stick #pause')
        assert page.eval_on_selector('#world','e=>e.width>e.height')
        assert page.eval_on_selector_all('#pad button','''buttons=>buttons.length===4 && buttons.every(b=>
            b.offsetHeight===b.offsetWidth && getComputedStyle(b).borderRadius==='50%')''')
        if (w,h) in [(844,390),(320,568)]:
            if '--capture' in sys.argv:
                page.screenshot(path='demo/mobile-'+str(w)+'.png')
            assert page.evaluate('visualViewport.scale')>=.99
            center=point('#stick',1)
            right=point('#stick',1,55)
            brake=point('#brake',2)
            send('Start',center)
            send('Move',right)
            page.wait_for_selector('#stick[aria-valuenow="100"]')
            send('Start',right,brake)
            page.wait_for_selector('#brake.held')
            send('Move',point('#stick',1,-60),brake)
            page.wait_for_selector('#stick[aria-valuenow="-100"]')
            send('End')
            page.wait_for_selector('#stick[aria-valuenow="0"]')
            assert not page.locator('#brake.held').count()
        label=page.inner_text('#trickLabel')
        page.tap('#style')
        assert page.inner_text('#trickLabel')!=label
        page.tap('#pause')
        page.tap('#back')
        print(w,h,'ok',flush=True)
    browser.close()
