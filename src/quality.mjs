// The first getContext call fixes WebGL antialiasing for the life of the canvas.
export const graphicsOptions=light=>({
  antialias:true,alpha:false,powerPreference:light?'default':'high-performance'
})

// Keep the HUD in the same coordinates as the world. Bound both framebuffer
// area (especially on phones with high DPR) and the longest texture dimension.
export function drawingSize(w,h,dpr,light){
  const pixels=light?2_050_000:5_850_000
  const ratio=Math.min(Math.max(2,dpr||1),light?2.6:2.25,
    Math.sqrt(pixels/(w*h)),(light?2560:4096)/Math.max(w,h))
  return [w,h].map(v=>Math.max(1,Math.round(v*ratio)))
}

// Require two consistently slow windows to give up resolution. Never turn
// off edge sampling, alter game time or resize during a single loading hitch.
export function frameBudget(scales=[1,.88,.78]){
  let level=0,count=0,seconds=0,slow=0,fast=0
  return {
    get scale(){return scales[level]},
    sample(dt){
      if(!(dt>0&&dt<=.12))return false
      seconds+=dt
      count++
      if(seconds<1.25)return false
      const fps=count/seconds,old=level
      slow=fps<27?slow+1:0
      fast=fps>52?fast+1:0
      if(slow>=2)level=Math.min(scales.length-1,level+1)
      if(fast>=6)level=Math.max(0,level-1)
      seconds=count=0
      if(old===level)return false
      slow=fast=0
      return true
    }
  }
}
