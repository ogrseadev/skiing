// A clockwise turn maps the host's top edge to the game's left edge.
export function landscape(width,height,{top=0,bottom=0,left=0,right=0}={}){
  const turn=height>width
  const w=turn?height:width,h=turn?width:height
  const edges=turn?{left:top,right:bottom,top:right,bottom:left}:{left,right,top,bottom}
  return {turn,w,h,...edges}
}
