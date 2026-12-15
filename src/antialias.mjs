import * as T from 'three'
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js'

// The browser may grant a single-sample WebGL buffer despite antialias:true.
// Only in that case render into a texture and smooth edges before the HUD.
export function edgeFilter(renderer){
  const gl=renderer.getContext()
  if(gl.getParameter(gl.SAMPLES)>1)return null
  const scene=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const image=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace})
  const mat=new T.ShaderMaterial({...FXAAShader,uniforms:T.UniformsUtils.clone(FXAAShader.uniforms),
    fragmentShader:FXAAShader.fragmentShader.replace('resolution.xy, vUv );','resolution.xy, vUv );\n#include <colorspace_fragment>\n'),
    depthTest:false,depthWrite:false})
  mat.uniforms.tDiffuse.value=image.texture
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
  return {
    dispose(){image.dispose();mat.dispose();scene.children[0].geometry.dispose()},
    begin(){
      const {width,height}=renderer.domElement
      image.setSize(width,height)
      mat.uniforms.resolution.value.set(1/width,1/height)
      renderer.setRenderTarget(image)
    },
    finish(){
      renderer.setRenderTarget(null)
      renderer.render(scene,lens)
    }
  }
}
