import {portrait,channel,plait} from './portrait.mjs'
import {interpolate} from './sculpt.mjs'
import * as T from 'three'
import {group,mesh,texture,ball,box,rod,tube,rng} from './primitives.mjs'
import {palette,festiveColor} from './kit.mjs'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const dark=0x112138,snow=0xf4f4ee
const rounded=(p,x,y,z,w,h,d,r,color)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),color,x,y,z)

// Cut the jacket as a continuous shell with a UV seam under the front zip.
function tailoring(p,rows,mat,segments=40) {
  const pos=[],uv=[],idx=[]
  const bottom=rows[0][0],span=rows[rows.length-1][0]-bottom
  rows=interpolate(rows.map(([y,w,d,z=0])=>[y,w,d,z]),segments>=64?4:2)
  for(const [j,[y,w,d,z=0]] of rows.entries()){
    for(let i=0;i<=segments;i++){
      const u=i/segments,theta=u*2*Math.PI
      const height=(y-bottom)/span
      const wrinkle=Math.exp(-((height-.27)**2)*19)
      const shoulder=Math.exp(-((height-.77)**2)*45)
      const seam=Math.cos(theta*2)
      const pleat=1+.012*Math.sin(9*theta+y*12)+wrinkle*(.031*Math.cos(73*y+2.5*Math.cos(theta*3+.7))
        +.013*Math.sin(134*y+2*Math.sin(theta*4)))+shoulder*.017*Math.cos(93*y+2.1*seam)
        +.004*Math.sin(21*theta+y*35)
      const hem=bottom<0?.054*Math.max(0,Math.cos(theta))**2*Math.max(0,1-height/.38)**2:0
      pos.push(Math.sin(theta)*w*pleat,y+hem,z-Math.cos(theta)*d*pleat)
      uv.push(1-u,height)
      if(j&&i){
        const k=j*(segments+1)+i
        idx.push(k-segments-2,k-1,k,k-segments-2,k,k-segments-1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  return mesh(p,g,mat)
}
function print(c,kit){
  const w=c.canvas.width,h=c.canvas.height
  c.save();c.scale(w/1024,h/512)
  const [,base,highlight,shadow]=palette[kit.color]
  const hex=n=>'#'+n.toString(16).padStart(6,'0')
  const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  function path(points,width,color,dash=[]){
    c.beginPath();c.setLineDash(dash)
    for(const [x,y] of points)c.lineTo(x,y)
    c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  const navy='#11243c', white='#f4f7ee'
  fill(0,0,1024,512,hex(base))
  fill(0,0,1024,132,hex(shadow))
  fill(0,121,1024,10,hex(highlight))
  fill(0,431,1024,81,kit.jacket===2?navy:hex(shadow))
  fill(0,447,1024,9,white)
  fill(0,464,1024,6,hex(highlight))
  for(const side of [-1,1]){
    const x=side===1?0:1024
    const seam=[[x+side*213,120],[x+side*148,243],[x+side*177,433]]
    path(seam,13,hex(shadow));path(seam,2,'#ffffffba',[6,4])
    const pocket=[[x+side*85,389],[x+side*125,292]]
    path(pocket,17,navy);path(pocket,3,white,[3,3])
    fill(x+side*124-4,291,9,29,hex(highlight))
    fill(x-10,0,20,512,navy)
    for(let k=0;k<512;k+=9)fill(x-5,k,10,3,'#adbbca')
  }
  for(const y of [116,136,424,476])path([[0,y],[1024,y]],1.4,'#ffffff7d',[4,3])
  for(const x of [20,1004])path([[x,0],[x,512]],2,'#0c0d27aa',[6,2])
  for(const d of [-1,1]){
    const x=d>0?0:1024
    const p=[[x+d*50,210],[x+d*140,232]]
    path(p,10,hex(shadow));path(p,3,white,[2,3])
    fill(x+50*d-3,208,6,17,hex(highlight))
  }
  // Sewn alpine crest and double rows of topstitching on the yoke.
  for(const d of [-1,1]){
    const pathYoke=[[512+d*86,65],[512+d*149,94],[512+d*210,189],[512+d*192,292],[512+d*152,422]]
    path(pathYoke,7,'#061a3d55')
    path(pathYoke,1.7,'#fff5e9a0',[4,4])
  }
  path([[43,176],[67,149],[82,162],[97,142],[122,176],[43,176]],6,white)
  path([[79,174],[97,154],[106,166]],3,white)
  for(let k=0;k<3;k++)fill(54,187+k*6,57-10*k,2.4,white)
  if(kit.jacket===0){
    fill(393,165,238,208,navy)
    fill(396,168,232,202,white)
    fill(396,168,232,42,navy)
    c.textAlign='center';c.fillStyle=white;c.font='900 26px Arial'
    c.fillText('A L P I N E',512,200)
    c.fillStyle=navy;c.font='italic 900 144px Arial';c.fillText(['07','21','35'][kit.rider],510,341)
    for(const i of [405,615])for(const j of [178,359])fill(i,j,5,5,'#a0b0b9')
  }
  if(kit.jacket===2){
    for(const [y,color,size] of [[234,white,42],[295,hex(highlight),22]])path([[319,y],[512,y+93],[705,y]],size,color)
  }
  if(kit.color===festiveColor){
    // Gold embroidery on the jacket, with the paper-cut diamond centred on the back.
    const gold='#ffcf70'
    if(kit.jacket===0)fill(385,154,254,226,hex(base))
    for(const d of [-1,1]){
      const x=512+174*d
      path([[512+242*d,131],[x,155],[x-d*33,195]],7,gold)
      for(let j=0;j<3;j++){
        c.strokeStyle=gold;c.lineWidth=4;c.beginPath()
        c.arc(x,369,22+13*j,Math.PI,Math.PI*2);c.stroke()
      }
      path([[x+50*d,369],[x-77*d,369],[x-96*d,389],[x-145*d,389]],4,gold)
    }
    if(kit.jacket===0){
      c.save();c.translate(512,251);c.scale(.96,.86);c.rotate(Math.PI/4)
      c.fillStyle='#8b1026';c.fillRect(-83,-83,166,166)
      c.strokeStyle=gold;c.lineWidth=6;c.strokeRect(-84,-84,168,168)
      c.lineWidth=2;c.strokeRect(-75,-75,150,150);c.restore()
      c.fillStyle=gold;c.font='bold 115px "Kaiti SC","KaiTi","Songti SC",serif'
      c.textAlign='center';c.textBaseline='middle';c.fillText('福',512,254)
    }
    for(const y of [441,462])fill(0,y,1024,6,gold)
  }
  // Stitched panels, subtle fabric grain and quilted folds stay in one map.
  c.restore()
  const rnd=rng(1245),data=c.getImageData(0,0,w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,dx=x*1024/w,dy=y*512/h
    const fold=Math.cos(dy*.072+3.8*Math.sin(.018*dx)+.3*Math.cos(dy*.19))
    const tint=(rnd()-.5)*17+((y+x)%4===0?6:-1)+fold*(dy>300?11:5)
    for(let j=0;j<3;j++)data.data[i+j]+=tint
  }
  c.putImageData(data,0,0)
}
function visor(head,sky){
  // Use the same panorama as the mountains. The reflected direction, tint
  // and highlight change as the player turns their head in the fitting room.
  const glass=sky?new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{peaks:{value:sky}},
    vertexShader:`
      #include <common>
      varying vec3 ray;
      varying vec2 lens;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        ray=inverseTransformDirection(reflect(normalize(eye.xyz),normalize(normalMatrix*normal)),viewMatrix);
        lens=uv;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec3 ray;
      varying vec2 lens;
      uniform sampler2D peaks;
      void main(){
        vec3 d=normalize(ray);
        vec2 st=vec2(.58+atan(d.x,-d.z)/3.5,clamp(.63+d.y*.78,.06,.99));
        vec3 sky=texture2D(peaks,st).rgb;
        float t=smoothstep(.18,.66,lens.y);
        vec3 coating=mix(vec3(.68,.118,.065),vec3(.025,.58,.85),t);
        vec3 hue=coating*(sky*1.64+.19)+sky*.15;
        hue+=vec3(1.,.7,.19)*exp(-abs(lens.y-.42)*16.)*.68;
        hue*=.55+.45*sin(lens.x*3.14159);
        hue+=.17*smoothstep(.95,.99,lens.y);
        gl_FragColor=vec4(hue,1.);
        #include <colorspace_fragment>
      }`
  }):new T.MeshBasicMaterial({color:0x46c5d6,side:T.DoubleSide})
  for(const frame of [true,false]){
    const geo=new T.PlaneGeometry(1,1,36,14),p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)*2,y=p.getY(i)*2,u=x*1.23
      const notch=.028*Math.exp(-x*x*42)*(1-y)*.5
      const k=frame?1.085:1
      p.setXYZ(i,Math.sin(u)*.199*k,.015+notch+.078*y*k*Math.pow(1-.91*x**6,.32),-.033-.2*Math.cos(u)+(frame?.008:0)+.014*y*y)
    }
    geo.computeVertexNormals()
    mesh(head,geo,frame?new T.MeshStandardMaterial({side:T.DoubleSide,color:dark}):glass)
  }
}
export function outerwear(suit,shell,accent,trim,hero,sky) {
  const width=hero?2048:1024
  const fabric=texture(width,width/2,()=>{})
  fabric.anisotropy=hero?8:2
  const coat=new T.MeshStandardMaterial({map:fabric,roughness:.78,side:T.DoubleSide})
  tailoring(suit,[
    [-.055,.148,.117],[-.04,.19,.145],[.006,.196,.143],[.043,.201,.149],[.057,.191,.137],
    [.086,.205,.153],[.113,.193,.151],[.159,.18,.141],[.223,.174,.134],[.286,.189,.141],
    [.355,.203,.151],[.412,.217,.152],[.46,.212,.139],[.49,.187,.124],[.518,.145,.106],[.537,.086,.089]
  ],coat,hero?72:32)
  const outfits=[group(suit),group(suit),group(suit)]
  const pack=outfits[1]
  rounded(pack,0,.26,.189,.301,.395,.153,.062,0x112239)
  rounded(pack,0,.294,.239,.264,.314,.114,.04,0x325871)
  rounded(pack,0,.19,.291,.246,.179,.059,.028,0x20394d)
  box(pack,0,.195,.324,.107,.029,.007,snow)
  box(pack,0,.195,.325,.029,.107,.007,snow)
  rod(pack,[-.16,.426,.227],[.16,.426,.227],.067,trim)
  for(const d of [-1,1]){
    rod(pack,[d*.137,.469,-.115],[d*.16,.118,-.109],.026,dark)
    rod(pack,[d*.125,.481,-.117],[d*.125,.46,.193],.033,dark)
    rod(pack,[.084*d,.426,.227],[.113*d,.426,.227],.071,dark)
    rounded(pack,d*.129,.271,.273,.019,.277,.024,.008,accent)
    rounded(pack,d*.129,.269,.284,.029,.031,.011,.004,0xcad3dc)
  }
  const scarf=group(outfits[2],-.086,.526,.12)
  rounded(scarf,0,-.155,.041,.078,.345,.033,.014,trim).rotation.x=-.34
  for(const h of [0,.03])box(scarf,0,-.28+h,.104,.078,.015,.01,snow).rotation.x=-.34
  // A folded hood drapes over the shoulder blades, leaving room for the helmet.
  tailoring(suit,[[.415,.108,.078,.087],[.432,.166,.134,.068],[.463,.186,.158,.048],
    [.495,.183,.158,.023],[.54,.148,.131,.009],[.554,.112,.111,.008]],shell)
  tailoring(suit,[[.51,.168,.151,.012],[.516,.172,.154,.014],[.524,.162,.147,.014]],trim)
  if(hero){
    for(const d of [-1,1]){
      rod(suit,[d*.083,.505,-.124],[d*.092,.383,-.135],.004,dark)
      rounded(suit,d*.092,.392,-.137,.015,.034,.014,.006,accent)
    }
    rounded(suit,0,.391,-.158,.016,.063,.012,.005,0xbdc7cf)
    rounded(suit,0,.391,-.166,.008,.031,.006,.003,dark)
  }
  tube(suit,0,.56,0,.089,.115,.126,dark)
  const head=group(suit,0,.681,-.009)
  head.scale.setScalar(.763)
  const complexion=portrait(head,hero)
  tailoring(suit,[[.526,.117,.112],[.54,.126,.111],[.553,.12,.101],[.567,.107,.097]],dark)
  if(hero)for(let i=0;i<4;i++)tube(suit,0,.545+i*.005,0,.117-i*.003,.12-i*.003,.003,0x344557,40)
  for(const d of [-1,1]){
    rod(head,[d*.149,-.069,-.016],[d*.088,-.182,-.056],.015,dark)
    rod(head,[d*.088,-.182,-.056],[0,-.197,-.07],.014,dark)
  }
  const helmets=[group(head),group(head),group(head)]
  for(const i of [0,2]){
    const color=i===2?0xfa762b:snow
    const hat=helmets[i]
    const resin=new T.MeshStandardMaterial({color,roughness:.34,metalness:.14})
    const cap=mesh(hat,new T.SphereGeometry(1,hero?56:22,hero?32:14,0,Math.PI*2,0,1.84),resin,0,.058,0)
    cap.scale.set(.185,.165,.206)
    const brim=ball(hat,0,.086,-.121,.18,.024,.12,resin)
    brim.rotation.x=-.086
    if(hero){
      for(const d of [-1,1]){
        // Raised channels and dark intake slots follow the moulded helmet.
        for(const [x,z,w,length] of [[.062,.083,.023,.075],[.096,.069,.018,.067],[.061,-.068,.02,.08],[.119,.116,.018,.044]]){
          channel(hat,x*d,z,w,length)
        }
      }
      rounded(hat,0,.076,.204,.056,.043,.012,.005,trim)
      for(const d of [-1,1])rod(hat,[0,.086,.212],[d*.014,.069,.212],.0033,snow)
    }
    if(i) for(const d of [-1,1]){
      const ear=group(hat,.122*d,.193,.02)
      ear.rotation.z=-d*.42
      tube(ear,0,0,0,.009,.089,.163,dark,5)
      tube(ear,0,-.022,0,.004,.093,.12,color,5)
    }
  }
  const knit=helmets[1]
  ball(knit,0,.085,.003,.18,.168,.193,accent)
  tube(knit,0,.113,.006,.188,.193,.075,shell,36)
  tube(knit,0,.113,.006,.19,.196,.013,snow,36)
  if(hero)for(let i=0;i<64;i++){
    const a=i*Math.PI/32
    rod(knit,[.19*Math.sin(a),.079,.006+.19*Math.cos(a)],[.183*Math.sin(a),.148,.006+.183*Math.cos(a)],.006,trim)
  }
  ball(knit,0,.259,.02,.071,.076,.07,snow)
  for(const d of [-1,1]){
    if(hero)plait(knit,d,accent)
    else for(let i=0;i<6;i++)ball(knit,d*(.132+.007*(i%2)),-.052-.042*i,.108+.017*i,.042,.053,.042,i===5?accent:0x462826)
    ball(head,.143*d,-.054,.014,.037,.08,.069,0x253951)
    ball(head,.169*d,-.057,.014,.011,.048,.047,0x122038)
  }
  tube(head,0,.014,.003,.188,.188,.057,dark,36).scale.z=1.096
  rounded(head,0,.012,.208,.094,.037,.012,.005,accent)
  if(hero){
    for(const y of [-.009,.038])tube(head,0,y,.003,.189,.189,.004,trim,54).scale.z=1.097
    for(const d of [-1,1]){
      const pad=rounded(head,d*.185,.016,-.014,.019,.068,.084,.009,0x253c53)
      pad.rotation.x=.16
      for(let i=-1;i<2;i++)rounded(head,d*.195,.017,i*.014-.015,.005,.032,.008,.002,accent).rotation.x=.36
      rounded(head,.032*d,.012,.216,.008,.033,.007,.002,0x303038)
    }
    rounded(head,0,.007,.22,.036,.067,.013,.005,0x15243b)
    rounded(head,0,.015,.228,.018,.012,.005,.002,0x98a5ae)

  }
  visor(head,sky)
  return {head,scarf,update(kit){
    complexion(kit.rider)
    print(fabric.image.getContext('2d'),kit);fabric.needsUpdate=true
    helmets.forEach((g,i)=>g.visible=kit.rider===i)
    outfits.forEach((g,i)=>g.visible=kit.jacket===i)
  }}
}
