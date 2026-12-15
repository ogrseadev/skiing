// All coordinates are logical pixels. Only the outer transform depends on DPR.
export function brushes(c) {
  function box(x,y,w,h,r,color) {
    r=Math.min(r,w/2,h/2)
    c.beginPath()
    c.moveTo(x+r,y)
    c.arcTo(x+w,y,x+w,y+h,r)
    c.arcTo(x+w,y+h,x,y+h,r)
    c.arcTo(x,y+h,x,y,r)
    c.arcTo(x,y,x+w,y,r)
    c.closePath()
    c.fillStyle=color
    c.fill()
  }
  function text(value,x,y,size,fill='#fff',weight=700,align='center',limit) {
    c.font=weight+' '+size+'px sans-serif'
    c.textAlign=align
    c.textBaseline='middle'
    c.fillStyle=fill
    if(limit&&c.measureText(value).width>limit)c.font=weight+' '+Math.floor(size*limit/c.measureText(value).width)+'px sans-serif'
    c.fillText(value,x,y)
  }
  function poly(fill,...p){
    c.beginPath()
    c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    c.closePath()
    c.fillStyle=fill
    c.fill()
  }
  function disk(x,y,r,fill){
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fillStyle=fill
    c.fill()
  }
  function gradient(y,y2,...colors){
    const g=c.createLinearGradient(0,y,0,y2)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  return {box,text,poly,disk,gradient}
}
