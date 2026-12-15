import {brushes} from './paint.mjs'

// Draw the prompt upright on the HUD before enabling landscape controls.
export function promptLayout(width,height){
  const scale=Math.min(width/360,height/470,1.5)
  const x=width/2,y=height/2
  return {scale,x,y,hit:(px,py)=>Math.abs(px-x)<=128*scale&&Math.abs(py-y-151*scale)<=29*scale}
}
export function drawGripPrompt(ctx,screen){
  const w=screen.height,h=screen.width
  const {x,y,scale}=promptLayout(w,h)
  const {box,text,poly,disk,gradient}=brushes(ctx)
  ctx.save()
  ctx.setTransform(ctx.canvas.height/w,0,0,ctx.canvas.width/h,0,0)
  ctx.fillStyle=gradient(0,h,'#0a335b','#184c80','#081e3e')
  ctx.fillRect(0,0,w,h)
  for(let i=0;i<72;i++)disk((i*113.5)%w,(i*79.3)%h,.6+i%3*.36,'#caedff55')
  ctx.translate(x,y);ctx.scale(scale,scale)
  text('三峰滑雪',0,-177,17,'#b5dbff',800)
  // Counterclockwise arrow and a phone with its earpiece on the left.
  ctx.beginPath();ctx.arc(0,-50,84,-.78,-2.41,true)
  ctx.lineCap='round';ctx.lineWidth=6;ctx.strokeStyle='#ffd165';ctx.stroke()
  poly('#ffd165',-72,-94,-61,-118,-46,-102)
  box(-111,-79,222,113,20,'#d1edff')
  box(-106,-74,212,103,16,'#071b36')
  ctx.save()
  box(-101,-69,202,93,12,gradient(-69,24,'#2656a4','#e695ae','#fff6cb'))
  ctx.clip()
  disk(57,-42,16,'#ffe78d')
  for(const [cx,cy,r] of [[-64,-43,63],[62,-27,50],[-6,-54,74]]){
    poly('#697ec0',cx-r,12,cx,cy,cx+r,12)
    poly('#f3faff',cx-r*.58,cy+(12-cy)*.58,cx,cy,cx+r*.31,cy+(12-cy)*.31,cx+4,cy+13,cx-5,cy+25,cx-10,cy+19)
  }
  poly('#f5faff',-105,5,-30,-11,44,1,107,-8,107,30,-105,30)
  for(const d of [-1,1]){
    const sx=32*d
    box(sx,-22,3,32,1,'#d72731')
    poly('#fa4530',sx,-22,sx+16,-20,sx+16,-10,sx,-12)
  }
  box(-103,-39,9,32,4,'#071b36')
  ctx.restore()
  text('请横握手机',0,70,27,'#ffffff',900)
  text('向左转 90°，让手机顶部朝左',0,105,16,'#d5ebff',600)
  box(-128,124,256,54,22,'#fa4819')
  text('已横握，进入雪场',0,151,18,'#ffffff',800)
  ctx.restore()
}
