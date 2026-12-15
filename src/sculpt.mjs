import * as T from 'three'
import {mesh,rng} from './primitives.mjs'

// Cross sections follow the centre line, carrying their local X axis through
// each bend. Stations contain x, y, z, width radius, depth radius.
export function interpolate(rows,steps){
  const samples=[]
  for(let i=0;i<rows.length-1;i++){
    const a=rows[Math.max(i-1,0)],b=rows[i],c=rows[i+1],d=rows[Math.min(i+2,rows.length-1)]
    for(let k=0;k<steps;k++){
      const t=k/steps
      samples.push(b.map((n,j)=>n+t*.5*(c[j]-a[j]+t*(2*a[j]-5*n+4*c[j]-d[j]+t*(3*(n-c[j])+d[j]-a[j])))))
    }
  }
  return [...samples,rows[rows.length-1]]
}
export function surface(parent,material,n,sides,paint){
  const g=new T.BufferGeometry(),index=[]
  const positions=new T.BufferAttribute(new Float32Array(n*sides*3),3)
  const colors=new T.BufferAttribute(new Float32Array(n*sides*3),3)
  const circle=Array.from({length:sides},(_,j)=>[Math.cos(j*2*Math.PI/sides),Math.sin(j*2*Math.PI/sides)])
  for(let i=1;i<n;i++)for(let j=0;j<sides;j++){
    const a=(i-1)*sides+j,b=(i-1)*sides+(j+1)%sides
    index.push(a,b,a+sides,b,b+sides,a+sides)
  }
  g.setAttribute('position',positions);g.setAttribute('color',colors);g.setIndex(index)
  const o=mesh(parent,g,material)
  o.castShadow=true
  const axis=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),p=new T.Vector3()
  function shape(rows,dye=false){
    u.set(1,0,0)
    for(let i=0;i<n;i++){
      const a=rows[Math.max(0,i-1)],b=rows[Math.min(n-1,i+1)]
      axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if(Math.abs(axis.dot(u))>.999)u.set(0,0,1)
      v.crossVectors(axis,u).normalize();u.crossVectors(v,axis)
      const [x,y,z,w,h=w]=rows[i]
      for(let j=0;j<sides;j++){
        const [cx,cy]=circle[j],idx=i*sides+j
        p.set(x,y,z).addScaledVector(u,cx*Math.max(.0001,w)).addScaledVector(v,cy*Math.max(.0001,h))
        positions.setXYZ(idx,p.x,p.y,p.z)
        if(dye){
          const c=paint(p,i/(n-1),cx,cy)
          colors.setXYZ(idx,c.r,c.g,c.b)
        }
      }
    }
    positions.needsUpdate=true;g.computeVertexNormals()
  }
  return {o,shape}
}

// Tapered guard hairs grow along the grain. Build only once, in the same
// indexed mesh as the undercoat, so they deform with the head and tail.
export function pelt(parent,mat){
  const random=rng(639)
  return function sculpt(rows,paint,steps=4,sides=24,hair=0){
    const stations=interpolate(rows,steps)
    const {o,shape}=surface(parent,mat,stations.length,sides,typeof paint==='function'?paint:()=>new T.Color(paint))
    shape(stations,true)
    if(!hair)return o
    const g=o.geometry,{position,normal,color}=g.attributes
    const v=new T.Vector3(),w=new T.Vector3(),flow=new T.Vector3(),side=new T.Vector3(),c=new T.Color()
    const indices=Array.from(g.index.array),points=Array.from(position.array)
    const normals=Array.from(normal.array),colors=Array.from(color.array)
    for(let i=sides;i<position.count-2*sides;i++){
      const along=random(),around=random(),j=i%sides===sides-1?i-sides+1:i+1
      v.fromBufferAttribute(position,i);w.fromBufferAttribute(normal,i)
      flow.fromBufferAttribute(position,i+sides).sub(v)
      side.fromBufferAttribute(position,j).sub(v)
      v.addScaledVector(flow,along).addScaledVector(side,around)
      flow.normalize().addScaledVector(w,.39+random()*.5).addScaledVector(side.normalize(),random()*.56-.28)
      flow.normalize().multiplyScalar(hair*(.35+random()*.7))
      side.crossVectors(flow,w).normalize().multiplyScalar(hair*(.06+random()*.13))
      c.fromBufferAttribute(color,i).multiplyScalar(.69+random()*.55)
      const k=points.length/3
      v.addScaledVector(w,-hair*.078)
      points.push(...v.clone().add(side),...v.clone().sub(side),...v.add(flow))
      normals.push(...w,...w,...w)
      colors.push(...c,...c,...c.multiplyScalar(1.27))
      indices.push(k+1,k,k+2)
    }
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices)
    return o
  }
}
