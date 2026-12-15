// Replay the same two physics steps per animation callback. Measure actual
// browser intervals separately from the simulation clock and JS submission.
async ({frames,adaptive})=>{
  const {game,draw,ground}=probe
  tap(146,313)
  const {r,ui}=game.state
  const o=r.map.objects.find(o=>o.kind==='log')
  const s=150
  Object.assign(r,{s,x:o.x,y:ground(r.map,s),time:10,speed:20,cursor:r.map.objects.indexOf(o),
    checks:r.map.gates.filter(g=>g[0]<s).map(()=>({hit:true})),hits:2})
  ui.t=r.time
  const tick=()=>new Promise(requestAnimationFrame)
  const rows=[]
  let last=0
  for(let i=-5;i<frames;i++){
    await tick()
    ren.info.reset()
    const now=performance.now()
    if(adaptive&&i>=0)probe.sample((now-last)/1000)
    const t0=performance.now()
    game.update(1/30)
    const physics=performance.now()-t0
    draw()
    if(i>=0)rows.push({dt:now-last,submit:performance.now()-now,physics,s:r.s,bumps:r.bumps,
      calls:ren.info.render.calls,triangles:ren.info.render.triangles,buffer:[world.width,world.height]})
    last=now
  }
  if(!r.bumps)throw Error('missed obstacle')
  const mean=k=>rows.reduce((v,f)=>v+f[k],0)/rows.length
  const pct=(k,p)=>rows.map(f=>f[k]).sort((a,b)=>a-b)[Math.ceil(p*frames)-1]
  const metrics={frames,calls:mean('calls'),triangles:mean('triangles'),peak:pct('triangles',1),
    median:pct('dt',.5),p95:pct('dt',.95),submit95:pct('submit',.95),physics95:pct('physics',.95),
    collision:rows.findIndex(f=>f.bumps),buffer:stats().buffer,hud:stats().hud}
  return {metrics,rows}
}
