// Small metal and rubber inserts share a draw call per articulated assembly.
import * as T from 'three'
import {mesh,group,rod,ball,box,texture} from './primitives.mjs'
import {combine} from './batch.mjs'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const rubber=0x111e30,titanium=0xb8c9d2,graphite=0x384858
function curve(p,list,r,material){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(list.map(x=>new T.Vector3(...x))),list.length*3,r,6,false),material)
}
function pad(p,x,y,z,w,h,d,r,c){
  return mesh(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
}
function strap(parent,rows,color){
  const pos=[],indices=[]
  const n=18
  for(let j=0;j<=n;j++){
    const a=(j/n-.5)*Math.PI*.94
    for(const [z,w,y,height] of rows)pos.push(w*Math.sin(a),y+height*Math.cos(a),z)
    if(j)for(let k=1;k<rows.length;k++){
      const i=j*rows.length+k,p=i-rows.length
      indices.push(p-1,p,i,i,i-1,p-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  mesh(parent,geo,color)
}
export function fastenings(boot,hand,pole,side,accent){
  const snow=group(boot),alpine=group(boot),fixed=group(boot)
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.37,metalness:.39,side:T.DoubleSide})
  const webbing=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,side:T.DoubleSide})
  for(const d of [-1,1]){
    pad(fixed,d*.063,.121,-.041,.016,.037,.285,.006,rubber)
    pad(fixed,d*.067,.134,-.049,.013,.007,.258,.003,titanium)
    for(let j=0;j<6;j++)box(fixed,d*.061,.099,-.149+j*.048,.02,.011,.022,graphite)
    // Wrap-around heel cup, heel pivot, toe bail and spring release on skis.
    pad(alpine,.043*d,.144,.131,.024,.077,.075,.01,titanium).rotation.x=-.33
    rod(alpine,[d*.053,.097,.16],[d*.053,.159,.09],.01,rubber)
    pad(alpine,.047*d,.11,-.189,.023,.049,.091,.01,graphite).rotation.x=.16
    ball(alpine,d*.058,.132,.134,.007,.011,.011,rubber)
    pad(snow,d*.072,.139,.007,.016,.084,.21,.008,graphite)
    curve(snow,[[.078*d,.125,-.064],[.087*d,.15,.033],[.084*d,.21,.086],[.039*d,.29,.102]],.013,rubber)
    ball(snow,.091*d,.16,.05,.012,.013,.013,titanium)
    for(const [z,h] of [[-.125,.198],[-.038,.254]]){
      pad(snow,.078*d,h-.03,z,.023,.039,.049,.006,titanium).rotation.x=-.35
      pad(snow,.091*d,h-.024,z,.006,.024,.032,.002,rubber)
    }
  }
  pad(snow,0,.232,.094,.143,.191,.031,.015,rubber).rotation.x=-.13
  pad(snow,0,.239,.112,.113,.134,.017,.008,graphite).rotation.x=-.13
  strap(snow,[[-.165,.075,.134,.06],[-.147,.076,.14,.077],[-.115,.076,.14,.081],[-.096,.075,.13,.074]],rubber)
  strap(snow,[[-.091,.081,.146,.09],[-.069,.091,.151,.12],[-.036,.091,.16,.13],[-.006,.086,.186,.107]],rubber)
  strap(snow,[[-.074,.09,.151,.123],[-.052,.091,.158,.131]],accent)
  for(const z of [-.179,-.129,-.087]){
    strap(alpine,[[z,.073,.142,.068],[z+.018,.073,.144,.071]],graphite)
    pad(alpine,side*.057,.19,z,.025,.019,.03,.006,titanium)
  }
  pad(alpine,0,.103,-.208,.105,.034,.055,.009,titanium)
  // Reinforced glove knuckles and a strap arcing back around the wrist.
  const mitt=group(hand),shaft=group(pole)
  for(let i=0;i<4;i++)pad(mitt,side*.037,.048-i*.029,-.045,.034,.025,.064,.011,0x394957)
  for(const d of [-1,1])curve(mitt,[[side*.048,-.053,d*.042],[side*.057,-.007,d*.034],[side*.046,.052,d*.04]],.0028,titanium)
  curve(shaft,[[0,.064,-.03],[side*.078,.071,.015],[side*.052,.016,.093],[.002,-.044,.081],[0,.025,-.017]],.008,rubber)
  const end=[side*.153,-.97,.72],at=k=>end.map(n=>n*k)
  for(const t of [.13,.18,.43,.47,.82,.97])rod(shaft,at(t),at(t+.014),.0105,titanium)
  rod(shaft,at(.52),at(.862),.0095,graphite)
  for(const part of [fixed,alpine,shaft])combine(part,metal)
  for(const part of [snow,mitt])combine(part,webbing)
  pad(snow,0,.244,.124,.043,.115,.01,.004,accent).rotation.x=-.13
  return board=>{snow.visible=board;alpine.visible=!board}
}

// A curved topsheet, cut to the same sidecut and rocker as the physical board.
export function laminate(parent,rows,board,accent){
  const length=rows[rows.length-1][0]-rows[0][0]
  const g=new T.BufferGeometry(),p=[],uv=[],idx=[]
  const w=board?256:128
  const ink=texture(w,1536,(c,w,h)=>{
    c.scale(w/256,h/1536)
    c.fillStyle='#112639';c.fillRect(0,0,256,1536)
    for(const d of [0,1]){
      c.save()
      if(d){c.translate(256,1536);c.rotate(Math.PI)}
      for(let i=0;i<8;i++){
        c.beginPath()
        c.moveTo(0,67+i*55);c.lineTo(154,18+i*54);c.lineTo(256,86+i*60)
        c.lineWidth=i===3?54:i%2?7:26
        c.strokeStyle=['#294963','#cce9ec','#82bfc8','#fdfbf1'][i%4];c.stroke()
      }
      c.fillStyle='#112337';c.fillRect(20,91,216,75)
      c.font='italic 900 53px Arial';c.textAlign='center';c.fillStyle='#fff9eb'
      c.fillText(d?'RIDGE':'PEAK',128,149)
      c.restore()
    }
    for(const x of [5,245]){c.fillStyle='#dbe9e4';c.fillRect(x,0,5,1536)}
    c.fillStyle='#fffbec';c.textAlign='center';c.font='900 78px Arial';c.fillText('Ⅲ',128,798)
  })
  for(const [i,[z,width,y]] of rows.entries()){
    for(const d of [-1,1]){
      p.push(d*width*.93,y,z);uv.push(d*.5+.5,1-(z-rows[0][0])/length)
    }
    if(i){const j=i*2;idx.push(j-2,j,j+1,j-2,j+1,j-1)}
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  mesh(parent,g,new T.MeshStandardMaterial({map:ink,metalness:.17,roughness:.32,side:T.DoubleSide}))
  for(const d of [-1,1]){
    const edge=rows.map(([z,width,y])=>new T.Vector3(d*width*.965,y-.008,z))
    mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(edge),54,board?.006:.0038,6,false),accent)
  }
}
