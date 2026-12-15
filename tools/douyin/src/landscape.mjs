export function screenDensity(width,height,dpr){
  // Native 3x for a 360 × 703 card. Limit the cost of both MSAA and
  // the single-sample fallback target on larger phones and tablets.
  return Math.min(dpr||2,3,Math.sqrt(2_300_000/(width*height)),2560/Math.max(width,height))
}

// React to sustained overload without trading clarity for an isolated stall
// or a host that simply schedules callbacks at a steady 30 Hz.
export function raceBudget(dpr){
  // A 1x host has no surplus pixels. Upscaling a smaller buffer there
  // visibly blurs the skier without relieving much fragment work.
  const levels=dpr>2.5?[1,.88,.78,.67]:[1,.88,.78]
  const scales=levels.filter(scale=>scale===1||scale*(dpr||2)>=1)
  let level=0,elapsed=0,count=0,misses=0,stable=0
  return {
    get scale(){return scales[level]},
    sample(dt){
      if(scales.length===1||!(dt>0&&dt<=.12))return false
      elapsed+=dt
      count++
      if(dt>.035)misses++
      if(elapsed<.55||count<6)return false
      const fps=count/elapsed,old=level
      stable=fps>53&&!misses?stable+elapsed:0
      if(fps<38&&misses>=count*.25){
        level=Math.min(scales.length-1,level+(fps<21?2:1))
      }else if(stable>=7)level=Math.max(0,level-1)
      elapsed=count=misses=0
      if(old===level)return false
      stable=0
      return true
    }
  }
}

// Keep the host canvases untransformed. The player turns the phone left, so
// the scene and HUD rotate clockwise in the portrait container.
export function viewport(w,h,bottom=0){
  const rotated=w<h
  return {
    rotated,width:rotated?h:w,height:rotated?w:h,
    right:rotated?bottom:0,bottom:rotated?0:bottom,
    point:rotated?({x,y,id})=>({id,x:y,y:w-x}):p=>p
  }
}

// Rotate clip coordinates after the camera projection. Both perspective
// passes (panorama and course) see the landscape aspect. FXAA stays in
// framebuffer coordinates and the gate marker keeps its unrotated camera.
export function landscapeHost({renderer,hud,THREE}){
  const turn=new THREE.Matrix4().makeRotationZ(-Math.PI/2)
  const projection=new THREE.Matrix4()
  let rotated=false,shift=0,ratio=1
  const gpu={
    getContext:()=>renderer.getContext(),
    domElement:renderer.domElement,
    shadowMap:renderer.shadowMap,
    set autoClear(value){renderer.autoClear=value},
    setSize(w,h){
      const width=rotated?h:w,height=rotated?w:h
      // setPixelRatio also resizes the canvas. Apply both changes in one
      // allocation when the SDK exposes the combined operation.
      if(renderer.setDrawingBufferSize)renderer.setDrawingBufferSize(width,height,ratio)
      else{
        renderer.setPixelRatio(ratio)
        renderer.setSize(width,height,false)
      }
    },
    setRenderTarget:target=>renderer.setRenderTarget(target),
    clear:()=>renderer.clear(),clearDepth:()=>renderer.clearDepth(),
    render(scene,camera){
      if(!camera.isPerspectiveCamera)return renderer.render(scene,camera)
      // Both cameras rebuild their projections each frame. Leave the framing
      // shift in place for the gate marker, undo only the display rotation.
      if(shift){
        camera.projectionMatrix.elements[8]+=shift/camera.aspect
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      }
      if(!rotated)return renderer.render(scene,camera)
      projection.copy(camera.projectionMatrix)
      camera.projectionMatrix.premultiply(turn)
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      try{renderer.render(scene,camera)}
      finally{
        camera.projectionMatrix.copy(projection)
        camera.projectionMatrixInverse.copy(projection).invert()
      }
    }
  }
  // The shared HUD reads ctx.canvas dimensions. Expose the logical dimensions
  // while drawing directly into the native 2D canvas, with no pixel copies.
  const native=hud.getContext('2d'),methods=new Map()
  const overlay={width:0,height:0,getContext:()=>ctx}
  const ctx=new Proxy({},{
    get(_,key){
      if(key==='canvas')return overlay
      if(methods.has(key))return methods.get(key)
      const value=native[key]
      if(typeof value!=='function')return value
      methods.set(key,value.bind(native))
      return methods.get(key)
    },
    set(_,key,value){native[key]=value;return true}
  })
  return {gpu,overlay,ctx,
    centerStart(seconds){
      // Follow the opening move from the off-centre menu to the chase view.
      const p=Math.max(0,Math.min(1,(seconds-.55)/2.53))
      shift=.56*(1-p*p*(3-2*p))
    },
    // The WebGL backing store must have the host aspect from the FIRST
    // setSize. A native aspect-fit canvas letterboxes a transposed buffer.
    resize(screen,view,density,quality){
      rotated=screen.rotated
      const {width,height}=screen
      ratio=density*quality
      view.resize(width,height,Math.round(width*density),Math.round(height*density))
      const w=rotated?overlay.height:overlay.width,h=rotated?overlay.width:overlay.height
      if(hud.width!==w)hud.width=w
      if(hud.height!==h)hud.height=h
      if(rotated)native.setTransform(0,1,-1,0,w,0)
      else native.setTransform(1,0,0,1,0,0)
    }
  }
}
