// Render an actual run for the feed's landscape backdrop. No HUD or UI.
import {makeView} from '../../src/view.mjs'
import {start,pilot,tick,selectMap} from '../../src/race.mjs'
import {demoJump} from '../../src/jumps.mjs'
import {kitFor,festiveColor} from '../../src/kit.mjs'
async function draw(){
  const world=document.querySelector('canvas')
  selectMap(2)
  const view=await makeView(world,document.createElement('canvas'))
  const r=start(undefined,kitFor({color:festiveColor}))
  view.resize(2560,1440)
  while(r.s<339){demoJump(r);tick(r,pilot(r))}
  view.draw(r,{mode:'running',t:r.time,demo:true})
  const jpg=world.toDataURL('image/jpeg',.95)
  view.dispose()
  return jpg
}
window.renderBackdrop=draw
