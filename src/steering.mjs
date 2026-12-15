// Only lateral displacement steers. Vertical thumb drift should not weaken a turn.
export function steeringAxis(x,y,bounds,turned){
  const offset=turned?y-bounds.top-bounds.height/2:x-bounds.left-bounds.width/2
  const travel=bounds.width*.31
  const displacement=Math.max(-travel,Math.min(travel,offset))
  const dead=travel*.12
  const steer=Math.abs(displacement)<=dead?0:Math.sign(displacement)*(Math.abs(displacement)-dead)/(travel-dead)
  return {displacement,steer}
}

export function joystick(base){
  const thumb=base.querySelector('span')
  let owner=null,bounds,turned,value=0
  function reset(){
    owner=null
    value=0
    base.classList.remove('held')
    thumb.style.transform=''
    base.setAttribute('aria-valuenow','0')
  }
  function move(e){
    if(owner!==e.pointerId)return
    const {displacement,steer}=steeringAxis(e.clientX,e.clientY,bounds,turned)
    value=steer
    thumb.style.transform='translateX('+displacement+'px)'
    base.setAttribute('aria-valuenow',String(Math.round(value*100)))
  }
  base.addEventListener('pointerdown',e=>{
    if(owner!==null||e.button!==0)return
    e.preventDefault()
    base.setPointerCapture(e.pointerId)
    owner=e.pointerId
    bounds=base.getBoundingClientRect()
    turned=document.documentElement.classList.contains('turned')
    base.classList.add('held')
    move(e)
  })
  base.addEventListener('pointermove',move)
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    base.addEventListener(name,e=>{if(owner===e.pointerId)reset()})
  }
  return {reset,get value(){return value}}
}
