import {foothills} from './foothills.mjs'
import * as T from 'three'
import photo from '../assets/tyrol.jpg'
import {mesh} from './primitives.mjs'
import {active,clamp} from './race.mjs'

// A distant arc in world space, behind the rolling slopes and the lift.
// Its rocky ridges sit several kilometres away. Use the same camera as the race.
export async function panorama(light=false,texture) {
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(54,1,100,72000)
  const map=texture||await new T.TextureLoader().loadAsync(photo)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  map.wrapS=T.MirroredRepeatWrapping
  const geometry=new T.PlaneGeometry(1,1,400,56)
  const {position,uv}=geometry.attributes
  for(let k=0;k<position.count;k++){
    // Keep the original forward framing. Extend the panorama around both
    // shoulders for the side camera and fade the outer ridges into mist.
    const bearing=(uv.getX(k)-.5)*Math.PI*2
    const x=.575+bearing/2.91,v=uv.getY(k)
    uv.setX(k,x)
    const elevation=.444-(1-v)*1.15+Math.max(0,v-.89)*6.5
    const distance=12800-3400*Math.exp(-(((x-.715)/.075)**2))
    position.setXYZ(k,Math.sin(bearing)*distance,Math.tan(elevation)*distance,-Math.cos(bearing)*distance)
  }
  const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide})
  const weather={value:0}
  mat.onBeforeCompile=program=>{
    program.uniforms.weather=weather
    program.fragmentShader='uniform float weather;\n'+program.fragmentShader
    program.fragmentShader=program.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float horizon = 1.0-smoothstep(0.325,0.515,vMapUv.y);
      vec3 c = diffuseColor.rgb;
      vec3 fog=vec3(0.62,0.745,0.88);
      if(weather>1.5){
        float bands=smoothstep(0.52,0.82,vMapUv.y);
        c=c*mix(vec3(.44,.41,.65),vec3(.068,.14,.39),bands)+vec3(.026,.02,.066);
        c+=vec3(.26,.05,.022)*exp(-pow(abs(vMapUv.y-.57)*11.,2.))*pow(c.r+.07,0.65);
        fog=vec3(.231,.319,.571);
      }else if(weather>.5){
        vec2 uv=(vMapUv-vec2(.61,.685))*vec2(2.91,1.15);
        float r=length(uv);
        c=c*vec3(1.27,.925,.65)+vec3(.09,.026,.036);
        c+=vec3(.82,.35,.09)*exp(-r*6.)+vec3(1.,.86,.44)*(1.-smoothstep(.026,.03,r));
        fog=vec3(.953,.695,.52);
      }
      float edge=smoothstep(0.,.32,max(-vMapUv.x,vMapUv.x-1.));
      diffuseColor.rgb=mix(c,fog,.046+.954*max(horizon,edge));
    `)
  }
  mesh(scene,geometry,mat)
  scene.background=new T.Color(0xcedeef)
  const ridge=foothills(scene,light,map)
  const draw=(renderer,lens)=>{
    weather.value=active.id
    scene.rotation.y=active.id===1?.36:active.id===2?.16:0
    ridge(lens,active.id,scene.rotation.y)
    camera.position.copy(lens.position)
    camera.quaternion.copy(lens.quaternion)
    camera.aspect=clamp(lens.aspect,.45,2.52)
    camera.fov=lens.fov
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
    renderer.clearDepth()
  }
  return {draw,map,scene}
}
