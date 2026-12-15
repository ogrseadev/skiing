"""Exercise the self-contained local preview, with networking disabled."""
from pathlib import Path
from playwright.sync_api import sync_playwright
dest=Path('out/douyin-check')
dest.mkdir(exist_ok=True,parents=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
    errors=[]
    def error(e):
        errors.append(str(e))
        print(str(e)[:300],flush=True)
    page.on('pageerror',error)
    page.on('console',lambda m:error(m.text) if m.type in ['error','warning'] and 'GPU stall' not in m.text else None)
    page.route('https://**/*',lambda route:route.abort())
    page.goto(Path('demo/three-peaks-douyin.html').resolve().as_uri())
    # Expose the live physics state in this test page only. Leave the source
    # of the collision, the signal path and the animation loop intact.
    game=page.evaluate('raceGame.toString()')
    page.add_script_tag(content=game.replace('panel = menu(ctx);',
        'panel = menu(ctx); window.testRun = {game, ground};'))
    def shot(name):
        page.screenshot(path=str(dest/('preview-'+name+'.png')))
    shot('card')
    page.tap('#music')
    page.wait_for_function('bgm.currentTime>0.1')
    assert 17 < page.evaluate('bgm.duration') < 18
    # A playing flag alone doesn't prove that decoding produces audio. Tap
    # each preview output before the speakers and check the PCM signal too.
    page.evaluate("""async () => {
        const ctx=new AudioContext(), original=createClip
        await ctx.resume()
        // A short hit can end between browser frames under software rendering.
        // Measure PCM on the audio thread, independent of animation callbacks.
        const source=`
          class Peak extends AudioWorkletProcessor {
            process(inputs,outputs) {
              const input=inputs[0], output=outputs[0]
              if(!input.length)return true
              let peak=0
              for(let i=0;i<output.length;i++){
                const samples=input[i]||input[0]
                output[i].set(samples)
                if(!this.sent)for(const v of samples)peak=Math.max(peak,Math.abs(v))
              }
              if(peak>.001){this.sent=true;this.port.postMessage({peak,at:currentTime})}
              return true
            }
          }
          registerProcessor('peak',Peak)
        `
        await ctx.audioWorklet.addModule('data:text/javascript,'+encodeURIComponent(source))
        window.peaks={}
        window.audioTimes={}
        createClip=name=>{
            const player=original(name)
            const meter=new AudioWorkletNode(ctx,'peak',{outputChannelCount:[2]})
            const times=audioTimes[name]={}
            const play=player.play.bind(player)
            player.play=()=>{
                times.request??=ctx.currentTime
                return play()
            }
            meter.port.onmessage=e=>{
                peaks[name]=e.data.peak
                times.firstSignal=e.data.at
            }
            ctx.createMediaElementSource(player).connect(meter).connect(ctx.destination)
            return player
        }
    }""")
    page.evaluate("""() => {
        window.trackEvents=[]
        for(const type of ['pause','play','volumechange'])bgm.addEventListener(type,()=>trackEvents.push(type))
    }""")
    page.tap('#trial')
    page.wait_for_timeout(1600)
    shot('again')
    for w,h in [(390,844),(320,568)]:
        page.set_viewport_size(dict(width=w,height=h))
        # First run with the track playing, second with a deliberate pause.
        if w==320:
            page.evaluate('trackEvents.length=0')
            page.tap('#music')
            page.wait_for_function('bgm.paused && trackEvents.includes("pause")')
        page.evaluate('trackEvents.length=0')
        page.tap('#enter')
        page.wait_for_function("document.querySelector('#status').hidden || document.querySelector('#status').innerText.includes('无法')")
        assert page.is_hidden('#status'),errors
        box=page.locator('#hud').bounding_box()
        page.touchscreen.tap(w/2,box['y']+box['height']/2+151*min(w/360,box['height']/470,1.5))
        shot('home-'+str(w))
        assert page.evaluate('bgm.paused')
        events=page.evaluate('trackEvents.slice()')
        assert events==(['pause'] if w==390 else []),events
        s=min((box['height']-14)/600,w/354,1.5)
        W,H=(box['height']-14)/s,w/s
        def tap(x,y):
            page.touchscreen.tap(w-y*s,box['y']+x*s)
        def playing(name):
            page.wait_for_function("""name => {
                const songs=[...players.entries()].filter(([,p])=>p.loop&&!p.paused)
                return bgm.paused && songs.length===1 && songs[0][0]===name && songs[0][1].currentTime>0
            }""",arg=name,timeout=6000)
        playing('pine')
        if w==390:
            for i,name in [(1,'cloud'),(2,'canyon'),(0,'pine')]:
                tap(146,H/2-74+47*i)
                playing(name)
            tap(W-202,32)
            assert page.evaluate('players.get("pine").paused')
            tap(W-202,32)
            playing('pine')
            tap(W-202,82)
            assert page.evaluate("JSON.parse(localStorage.getItem('ski-preview-v1')).effectsOff")
            tap(W-202,82)
            page.wait_for_function('players.get("ember")?.currentTime>0')
            playing('pine')
            # The host can pause audio without hiding the page. Start must
            # recover this in the tap, without restarting a healthy track.
            page.evaluate('players.get("pine").pause()')
        tap(146,H/2+136)
        if w==390:
            playing('pine')
            page.evaluate("""() => {
                window.raceTrack=players.get('pine')
                window.raceEvents=[]
                for(const type of ['pause','play','volumechange','seeking'])
                    raceTrack.addEventListener(type,()=>raceEvents.push(type))
            }""")
            # A real dash through the game input and event queue.
            gain=page.evaluate('raceTrack.volume')
            at=page.evaluate('raceTrack.currentTime')
            tap(W-44,H-99)
            page.wait_for_function('players.get("dash")?.ended',timeout=8000)
            playing('pine')
            assert page.evaluate('raceTrack.volume')==gain>0
            assert page.evaluate('raceTrack.currentTime')>at
            assert page.evaluate('raceEvents.slice()')==[]
            page.wait_for_function("""['pine','cloud','canyon','ember','dash'].every(k=>peaks[k]>.001)""",timeout=6000)
            page.evaluate("""() => {
                const {game,ground}=testRun
                const {r}=game.state
                const log=r.map.objects.find(o=>o.kind==='log')
                const wood=players.get('splinter')
                if(!wood.paused||wood.readyState<2)throw Error('impact not prepared')
                const play=wood.play.bind(wood)
                wood.play=()=>{
                    window.hit={at:r.time,collision:r.crash,bumps:r.bumps}
                    return play()
                }
                const s=log.s-6
                Object.assign(r,{s,x:log.x,y:ground(r.map,s),speed:20,cursor:r.map.objects.indexOf(log),
                    checks:r.map.gates.filter(g=>g[0]<s).map(()=>({hit:true})),hits:2})
            }""")
            try:
                page.wait_for_function('peaks.splinter>.001',timeout=8000)
            except Exception:
                print(page.evaluate("""() => {
                    const {r}=testRun.game.state,p=players.get('splinter')
                    return [window.hit,r.s,r.x,r.bumps,r.events.slice(-3),p.paused,p.currentTime,peaks]
                }"""),flush=True)
                raise
            hit=page.evaluate('hit')
            print('Log contact and play request in simulation seconds',hit,flush=True)
            print('Browser audio clock in seconds',page.evaluate('audioTimes.splinter'),flush=True)
            assert hit['bumps']==1 and abs(hit['at']-hit['collision'])<=1/60+1e-8,hit
            size=page.evaluate("""() => {
                const gl=renderer.getContext(),hud=$('hud')
                return [devicePixelRatio,gl.drawingBufferWidth,gl.drawingBufferHeight,hud.width,hud.height]
            }""")
            print('1x display after impact [DPR, WebGL, HUD]',size,flush=True)
            assert size[0]==1 and size[1:3]==size[3:],size
            playing('pine')
            assert page.evaluate('raceTrack.volume')==gain and page.evaluate('raceEvents.slice()')==[]
            print('Non-silent browser output',page.evaluate('peaks'),flush=True)
            print('All three tracks play individually. Dash and log left music uninterrupted at gain',gain,flush=True)
            page.evaluate('app.hide()')
            assert page.evaluate('[...players.values()].every(p=>p.paused)')
            page.evaluate('app.show()')
            playing('pine')
            shot('paused')
            tap(W/2+156,H/2-134)
            assert page.evaluate('raceTrack.paused')
            tap(W/2+156,H/2-134)
            playing('pine')
            tap(W/2,H/2+129)
            page.set_viewport_size(dict(width=844,height=390))
            page.wait_for_timeout(500)
            playing('pine')
            shot('turned')
            page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(300)
        shot('race-'+str(w))
        assert page.evaluate('bgm.paused')
        page.tap('#back')
        assert page.evaluate('players.size')==0
        assert page.evaluate('bgm.paused')==(w==320)
    b.close()
    assert not errors
    print('Local preview passed')
