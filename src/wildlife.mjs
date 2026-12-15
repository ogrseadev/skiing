import * as T from 'three'
import {group,mesh,box,rng} from './primitives.mjs'
import {combine} from './batch.mjs'
import {feet,footfall,isDeer} from './encounters.mjs'
import {joint} from './rig.mjs'
import {incline} from './surface.mjs'
import {surface,pelt,interpolate} from './sculpt.mjs'

const tau=2*Math.PI,ink=0x10141c,ice=0xf7f4ed
const v=(...xyz)=>new T.Vector3(...xyz)
const blend=(from,to,t)=>new T.Color(from).lerp(new T.Color(to),Math.min(1,Math.max(0,t)))
const silver=0x748192,graphite=0x222c3a,russet=0xb87338
const oval=new T.SphereGeometry(1,20,12)
function detail(p,x,y,z,w,h,d,color){
  const o=mesh(p,oval,color,x,y,z)
  o.scale.set(w,h,d)
  return o
}
function eyes(head,d,deer,husky,mat){
  const socket=group(head,d*(deer?.13:.083),deer?.038:.031,deer?-.244:-.221)
  socket.rotation.y=-d*(deer?.89:.62)
  socket.rotation.z=d*(deer?.09:.225)
  const h=deer?.026:.02
  // A shaded lid sits across the top of the cornea. Keep the glint within the pupil.
  detail(socket,0,.002,.002,h*1.68,h*1.2,.018,ink)
  detail(socket,-d*.004,-.001,-.009,h*1.21,h*.85,.015,husky?0x3993bd:deer?0x5e3626:0xbb7430)
  detail(socket,-d*.006,-.002,-.016,h*.91,h*.8,.011,husky?0xbdeaf8:0x975422)
  detail(socket,-d*.01,0,-.022,h*.71,h*.79,.008,0x060811)
  detail(socket,-.01*d-.005,.006,-.03,.005,.005,.002,0xffffff)
  detail(socket,-.01*d+.006,-.007,-.029,.002,.002,.001,0xb9d5db)
  detail(socket,0,.02,-.006,h*1.57,h*.31,.01,deer?0x472f22:0x16151e)
  combine(socket,mat)
}
function dog(torso,head,tail,husky,mat,lite){
  const body=pelt(torso,mat),face=pelt(head,mat),plume=pelt(tail,mat)
  const rnd=rng(701),edge=()=>rnd()*.024-.012
  const ears=[]
  const coat=husky?silver:russet,light=husky?ice:0xefba74,dark=husky?graphite:0x241d20
  const rough=()=>.84+.26*rnd()
  // Deep brisket, rising flank, loin, croup. Sweep in the direction of the coat.
  body([[0,.015,-.504,.003,.003],[0,-.012,-.459,.096,.14],[0,-.013,-.37,.165,.224],
    [0,-.009,-.259,.185,.243],[0,.004,-.105,.164,.21],[0,.035,.095,.132,.161],
    [0,.046,.205,.134,.147],[0,.034,.307,.148,.153],[0,.04,.393,.115,.115],[0,.068,.459,.004,.004]],
    ({y,z})=>{
      const line=y+edge()-.035*Math.cos(10*z)
      const c=blend(light,coat,(line+.125)*14)
      return c.lerp(new T.Color(dark),T.MathUtils.smoothstep(line,husky?-.052:-.115,.122)).multiplyScalar(rough())
    },lite?3:6,lite?20:40,.03)
  // Throat and ruff, from the skull down to the breast.
  body([[0,.38,-.468,.076,.079],[0,.296,-.449,.155,.15],[0,.204,-.394,.185,.179],
    [0,.101,-.36,.198,.19],[0,.024,-.342,.184,.168],[0,-.129,-.35,.108,.094],[0,-.204,-.35,.008,.008]],
    ({z,y},t,x,b)=>{
      const side=b+edge()*5+.16*Math.sin(12*y)
      return blend(light,coat,(side+.38)*2.8).lerp(new T.Color(dark),Math.max(0,side)*.83).multiplyScalar(rough())
    },lite?3:7,lite?24:44,.047)
  const red=husky?0xd81730:0xff6817
  const band=(p,rows)=>p(rows,(_,t)=>new T.Color(t<.18||t>.82?0x731829:Math.abs(t-.39)<.052?0xffcf83:red),5,36)
  band(body,[[0,.233,-.409,.189,.189],[0,.212,-.398,.195,.198],[0,.188,-.385,.201,.204],[0,.168,-.376,.2,.201]])
  band(body,[[0,.024,-.035,.161,.198],[0,.026,-.011,.164,.201],[0,.027,.013,.161,.196],[0,.028,.038,.156,.186]])
  for(const d of [-1,1]){
    const web=[[.17,.186,-.334],[.19,.132,-.303],[.19,.096,-.259],[.18,.079,-.16],[.161,.071,-.089],[.156,.054,.003]]
    body(web.map(([x,y,z])=>[d*x,y,z,.021,.027]),red)
    body(web.map(([x,y,z])=>[d*(x+.021),y,z,.004,.006]),0xfac47b)
    body([[.117*d,.135,-.526,.02],[.095*d,.063,-.525,.021],[.053*d,-.026,-.518,.02],[0,-.076,-.515,.021]],red)
    if(d===1)body([[0,-.067,-.514,.021],[0,-.119,-.471,.023],[0,-.189,-.422,.023],[0,-.247,-.336,.022],[0,-.237,-.219,.019]],red)
    const buckle=box(torso,d*.159,.054,.002,.019,.064,.066,ink)
    buckle.rotation.z=d*.15
    box(torso,d*.17,.054,.002,.007,.032,.052,0xd2be84)
  }
  detail(torso,0,-.066,-.53,.034,.028,.009,ink)
  detail(torso,0,.073,-.554,.012,.028,.009,ink)
  detail(torso,0,.041,-.553,.035,.035,.012,0xe19e32)
  detail(torso,0,.041,-.565,.027,.027,.006,0xffdd85)
  detail(torso,0,.041,-.571,.011,.01,.003,0x9b4122)
  if(!husky){
    body([[0,.038,-.205,.132,.19],[0,.037,-.166,.179,.205],[0,.026,-.06,.186,.203],[0,.039,.118,.167,.171],[0,.033,.146,.123,.151]],red)
    for(const d of [-1,1]){
      box(torso,.184*d,.055,-.055,.012,.107,.033,ice)
      box(torso,.184*d,.055,-.055,.014,.033,.108,ice)
    }
    box(torso,0,.234,-.056,.13,.023,.148,ink)
    box(torso,0,.248,-.056,.105,.01,.033,ice)
    box(torso,0,.249,-.056,.033,.01,.104,ice)
  }
  // One continuous brush with a taper and pale tip, arched clear of the back.
  plume(husky?[[0,0,-.063,.041],[0,.03,.031,.067],[0,.082,.136,.083],
    [0,.18,.222,.091],[0,.305,.214,.099],[0,.378,.131,.093],
    [.021,.385,.02,.076],[.046,.349,-.063,.042],[.063,.312,-.113,.001]]:
    [[0,.02,-.05,.061],[0,-.021,.088,.079],[0,-.162,.245,.087],[0,-.285,.415,.084],
    [0,-.3,.534,.057],[0,-.249,.655,.001]],
    (p,t,x,b)=>blend(dark,husky?ice:russet,husky?t*1.59-b*.61+.07:.6-.58*b-.64*t).multiplyScalar(rough()),
    lite?3:6,lite?16:28,.045)
  const snout=husky?-.319:-.362
  // The mask, brows and centre blaze are dyed into a single skull surface.
  face([[0,-.041,snout,.014,.016],[0,-.044,snout+.023,.061,.044],
    [0,-.041,snout+.082,.079,.054],[0,-.031,-.21,.087,.069],[0,.003,-.17,.12,.119],
    [0,.016,-.112,.149,.153],[0,.016,-.036,.172,.175],[0,.021,.065,.144,.141],[0,.029,.143,.019,.023]],
    ({x,y,z})=>{
      const u=Math.abs(x),a=y+edge()*.41
      const brow=Math.hypot((u-.086)*27,(a-.079-.11*(u-.09))*58)
      const blaze=.013+.012*Math.exp(-((a-.05)**2)*184)
      const bridge=(blaze-u)*102+Math.max(0,.056-a)*33
      const cheeks=(-a-.006+.016*Math.cos(u*36+1))*61
      const muzzle=(-z-.232-Math.max(0,a+.011)*.88)*62
      const white=husky?Math.max(bridge,cheeks,muzzle,(1-brow)*1.55):
        Math.max((1-brow)*1.55,(-a-.014)*23)*T.MathUtils.smoothstep(z,-.292,-.196)
      const base=blend(dark,coat,Math.max(0,(z+.114)*4))
      return base.lerp(new T.Color(light),T.MathUtils.clamp(white,0,1)).multiplyScalar(rough())
    },lite?5:10,lite?32:68,.013)
  // Lower jaw, mouth opening and a short curved tongue.
  face([[0,-.108,snout+.026,.008,.008],[0,-.113,snout+.057,.047,.019],[0,-.103,-.199,.08,.03],[0,-.075,-.101,.097,.046]],husky?ice:ink)
  face([[0,-.088,snout+.017,.01,.006],[0,-.092,snout+.061,.062,.014],[0,-.081,-.193,.085,.018],[0,-.066,-.146,.084,.004]],ink)
  face([[0,-.098,snout+.101,.044,.013],[0,-.1,snout+.036,.031,.01],[0,-.12,snout+.009,.026,.009],[0,-.138,snout+.008,.019,.007],[0,-.142,snout+.009,.001,.001]],(_,t,x)=>blend(0xae394e,0xf87e87,t-.37*Math.exp(-x*x*24)))
  detail(head,0,-.024,snout+.008,.048,.032,.03,ink)
  for(const d of [-1,1]){
    detail(head,d*.022,-.024,snout-.016,.012,.008,.006,0x06070a)
    detail(head,.017*d,-.007,snout-.014,.014,.004,.003,0x353946)
    face([[d*.075,-.086,snout+.101,.004],[d*.082,-.072,-.193,.003],[d*.101,-.059,-.165,.001]],ink)
    for(let i=0;i<3;i++)detail(head,d*(.061+.007*i),-.058-.005*(i%2),snout+.044+.018*i,.003,.003,.003,0x756969)
    for(let j=0;j<2;j++){
      const y=.021-j*.033
      face([[.117*d,y,-.125,.027],[.134*d,y-.015,-.098,.039],[.149*d,y-.037,-.056,.03],[.166*d,y-.077,-.004,.001]],
        (p,t)=>blend(j===0?dark:light,light,t),3,12,.022)
    }
    eyes(head,d,false,husky,mat)
    const ear=group(head,d*.101,.115,.002)
    ear.rotation.z=-d*(husky?.31:.19)
    ear.rotation.y=-.29*d
    ears.push(ear)
    const h=husky?.181:.226
    pelt(ear,mat)([[0,-.049,0,.081,.048],[0,.022,0,.079,.047],[0,.085,.002,.058,.036],
      [0,h-.028,-.007,.027,.017],[0,h,-.019,.002,.002]],
      (_,t,x,b)=>{
        const inner=T.MathUtils.smoothstep(b,.57,.86)*T.MathUtils.smoothstep(t,.21,.53)*(1-T.MathUtils.smoothstep(t,.78,.91))
        return blend(dark,coat,t*.32).lerp(blend(0x85494a,0xedbb9f,.25+.72*x*x+.3*t),inner)
      },6,28,.015)
    combine(ear,mat)
  }
  return (t,p,run)=>{
    for(const [i,o] of ears.entries()){
      const twitch=Math.max(0,Math.sin(2.81*t+3*i))**14
      o.rotation.x=.08+.17*twitch+run*(.14+.092*Math.sin(p-.63))
      o.rotation.y=(1-2*i)*(.29+.26*twitch)
    }
  }
}

function reindeer(torso,head,tail,adult,mat,lite){
  const body=pelt(torso,mat),face=pelt(head,mat)
  const dark=adult?0x583d30:0x8a4727,coat=adult?0x9d7351:0xcb8144,bib=0xf4e8d1
  const rnd=rng(931),grain=()=>.82+.31*rnd()
  body([[0,.026,-.65,.005,.005],[0,.014,-.59,.147,.2],[0,0,-.43,.259,.365],
    [0,-.019,-.225,.285,.351],[0,-.017,-.024,.26,.324],[0,.026,.208,.217,.269],
    [0,.062,.445,.226,.27],[0,.063,.582,.193,.221],[0,.05,.704,.003,.003]],
    ({y,z})=>{
      const rump=(z-.595-.39*y)*11,belly=(-y-.186-z*.12)*9
      const patch=adult?0:(Math.cos(z*47+Math.sin(y*34)*1.55)+Math.cos(81*(y+.04*Math.sin(4*z)))-1.32)*2
      const c=blend(coat,dark,(y+.047)*2.97)
      const pale=Math.max(belly,rump,Math.abs(y-.116)<.073&&Math.abs(z)<.436?patch:0)
      return c.lerp(new T.Color(bib),T.MathUtils.clamp(pale,0,1)).multiplyScalar(grain())
    },lite?4:7,lite?28:52,.027)
  body([[0,.747,-.842,.092,.106],[0,.642,-.804,.154,.167],[0,.53,-.736,.183,.198],
    [0,.318,-.642,.214,.233],[0,.147,-.541,.243,.282],[0,-.065,-.451,.242,.239],[0,-.287,-.399,.091,.102]],
    (p,t,x,b)=>blend(dark,adult?bib:coat,.1-b*1.17+.165*Math.sin(7*t)).multiplyScalar(grain()),5,28,.044)
  pelt(tail,mat)([[0,.016,-.067,.045],[0,-.019,.022,.061],[0,-.127,.086,.058],[0,-.203,.097,.001]],
    (p,t,x,b)=>blend(dark,bib,1.92*t-.48-.57*b),4,14,.033)
  face([[0,-.108,-.504,.006,.004],[0,-.112,-.471,.077,.064],[0,-.105,-.377,.111,.098],
    [0,-.058,-.267,.122,.126],[0,.004,-.174,.163,.173],[0,.032,-.047,.169,.181],
    [0,.029,.061,.143,.151],[0,.01,.149,.002,.002]],
    ({y,z},t,x,b)=>blend(dark,coat,t).lerp(new T.Color(bib),T.MathUtils.clamp(Math.max((-b-.45)*1.55,(-z-.396)*10),0,1)).multiplyScalar(grain()),5,32,.014)
  detail(head,0,-.095,-.476,.078,.048,.042,0x342926)
  detail(head,0,-.069,-.502,.041,.007,.01,0x5c4a44)
  for(const d of [-1,1]){
    detail(head,d*.049,-.094,-.506,.014,.011,.009,ink)
    face([[d*.001,-.151,-.501,.0045],[d*.06,-.156,-.466,.005],[d*.095,-.146,-.422,.004],[d*.109,-.123,-.372,.001]],0x3e2921)
    face([[d*.092,.081,-.274,.003],[d*.125,.089,-.237,.009],[d*.155,.087,-.155,.008],[d*.165,.071,-.117,.002]],0xb08360)
    face([[d*.107,.01,-.243,.008],[d*.133,-.002,-.205,.012],[d*.156,.006,-.153,.002]],0xb88a62)
    eyes(head,d,true,false,mat)
    face([[.099*d,.086,-.013,.042,.045],[.188*d,.122,.017,.079,.045],
      [.29*d,.189,.04,.068,.039],[.374*d,.263,.054,.002,.002]],
      (p,t,x,b)=>blend(dark,bib,b>.66&&t>.23&&t<.9?.85:.16),6,20,.015)
    if(!adult)continue
    const branch=path=>face(path.map(([x,y,z,r])=>[x*d,y,z,r*1.13,r]),(p,t,x,b)=>blend(0x644026,0xffe6b1,.12+t*t+.075*Math.cos(15*x+8*b+t*6)),5,lite?10:18)
    branch([[.084,.145,.02,.042],[.163,.307,.024,.039],[.221,.416,.151,.033],[.293,.534,.317,.031],
      [.421,.71,.327,.027],[.458,.845,.208,.021],[.447,.92,.031,.002]])
    branch([[.16,.293,.024,.027],[.186,.375,-.123,.023],[.157,.408,-.29,.018],[.139,.493,-.368,.002]])
    branch([[.187,.375,-.123,.016],[.232,.49,-.185,.013],[.239,.544,-.26,.001]])
    branch([[.293,.534,.317,.022],[.291,.675,.214,.018],[.254,.753,.105,.002]])
    branch([[.419,.71,.327,.024],[.554,.818,.203,.018],[.572,.899,.106,.002]])
    branch([[.458,.845,.208,.016],[.401,.931,.183,.012],[.378,1.018,.146,.002]])
  }
}
function limb(root,material,{front,side,offset},slot,lite){
  const deer=isDeer(slot),husky=slot==='husky',adult=slot==='stag'
  const coat=deer?(adult?0x906447:0xc58346):husky?silver:russet
  const sock=deer?0x4d352b:husky?ice:0xe2a862
  const paw=group(root)
  if(deer){
    for(const d of [-1,1])detail(paw,d*.028,.002,-.028,.029,.048,.084,0x30282a).rotation.x=-.16
  }else{
    detail(paw,0,.009,-.008,.059,.051,.063,sock)
    for(const d of [-1.5,-.5,.5,1.5]){
      const z=-.068+.015*Math.abs(d)
      detail(paw,d*.025,-.004,z,.019,.032,.046,sock)
      if(!lite)detail(paw,d*.025,-.018,z-.042,.006,.006,.01,0x514746)
    }
  }
  combine(paw,material)
  const anchor=v(side*(deer?.164:.112),.018,(front?-1:1)*(deer?.43:.285))
  const bend=v(.075*side,0,front?1:-1)
  const scale=deer?1.28:1,bulk=front?1.01:1.12
  const parts=lite?1:3
  const skin=surface(root,material,13*parts+1,lite?10:16,(_,t,x,b)=>{
    const c=blend(coat,sock,(t-(front?.27:.38))*6+.24*b)
    if(deer)c.lerp(new T.Color(0xd3b796),T.MathUtils.smoothstep(t,.83,.92)*(1-T.MathUtils.smoothstep(t,.92,1)))
    if(!deer)c.lerp(new T.Color(husky?graphite:0x533523),.87*(1-T.MathUtils.smoothstep(t,0,.31)))
    return c.multiplyScalar(.89+.075*x*side+.046*Math.sin(31*x+15*t)+.033*Math.cos(56*x+63*t))
  })
  skin.o.frustumCulled=false
  skin.o.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  let first=true
  return (torso,a)=>{
    const step=footfall(a.phase+offset,slot),lift=step.lift*a.moving
    const hip=anchor.clone().applyQuaternion(torso.quaternion).add(torso.position)
    const foot=paw.position.copy(anchor)
    foot.z+=step.z*a.moving+(front?-.024:.048)
    foot.y=.042+(deer?.278:front?.207:.17)*lift
    paw.rotation.x=-(deer?.56:.75)*lift
    // Shoulder blades glide under the fur. The pastern pivots at the paw
    // while the two larger bones retain their own lengths.
    const swing=step.z*a.moving
    hip.z+=swing*(front?.27:.2)
    const pastern=deer?.26:front?.138:.163
    const rake=(front?.04:deer?.32:.46)+.38*lift-(deer?.82:1.22)*swing
    const hock=foot.clone()
    hock.y+=pastern*Math.cos(rake)
    hock.z+=pastern*Math.sin(rake)
    const upper=deer?(front?.355:.407):(front?.211:.244)
    const lower=deer?(front?.41:.428):(front?.258:.251)
    const delta=hip.z-hock.z
    const ceiling=hock.y+Math.sqrt(Math.max(.015,(upper+lower-.006)**2-delta**2))
    const soft=Math.max(0,.044-Math.abs(ceiling-hip.y))
    hip.y=Math.min(hip.y,ceiling)-soft**2/.176
    const knee=joint(hip,hock,bend,upper,lower)
    const row=(a,b,t,w,depth=w)=>[...a.clone().lerp(b,t),scale*w,scale*depth]
    const rows=[
      [hip.x*.48,torso.position.y+.115,anchor.z,.009,.009],
      [hip.x*.77,hip.y+.063,hip.z-.21*swing,.064*bulk*scale,.083*bulk*scale],
      row(hip,knee,0,.072*bulk,.103*bulk),row(hip,knee,.33,.069*bulk,.094*bulk),
      row(hip,knee,.65,.064*bulk,.088*bulk),row(hip,knee,.91,.052,.065),
      row(knee,hock,.08,.049,.058),row(knee,hock,.36,.04,.044),
      row(knee,hock,.79,.031,.036),row(knee,hock,1,.036,.044),
      row(hock,foot,.21,.032,.035),row(hock,foot,.61,.029,.038),
      row(hock,foot,.93,.041,.043),row(hock,foot,1,.03)]
    skin.shape(parts===1?rows:interpolate(rows,parts),first)
    first=false
  }
}
export function wildlife(root,slot,lite=false){
  const deer=isDeer(slot),adult=slot==='stag',husky=slot==='husky'
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.97})
  const torso=group(root)
  const head=deer?group(torso,0,.689,-.838):group(torso,0,.318,-.465)
  const tail=deer?group(torso,0,.148,.623):group(torso,0,.092,.36)
  const twitch=deer?reindeer(torso,head,tail,adult,mat,lite):dog(torso,head,tail,husky,mat,lite)
  for(const segment of [torso,head,tail])combine(segment,mat)
  const legs=feet.map(foot=>limb(root,mat,foot,slot,lite))
  return (r,a,d,t)=>{
    root.scale.setScalar(d.scale)
    root.position.set(a.x,a.y,-a.s)
    root.rotation.set(incline(r.map,a.s),-a.yaw,0)
    const p=a.phase*tau,run=a.moving,breath=Math.sin(2.8*t+d.offset*.12)
    torso.position.y=(deer?1.02:.604)+.012*breath*(1-run)-.039*Math.cos(2*p-1.15)*run
    torso.rotation.x=.073*run*Math.cos(p)
    twitch?.(t,p,run)
    torso.rotation.z=.035*run*Math.sin(p)
    const glance=Math.sin(1.84*t+.3*d.offset)
    const toward=-d.side
    head.rotation.set(.064*breath-.064*run*Math.cos(p-.47),.18*glance*(1-run)+toward*(.18*run-.57*(1-run))+.059*run*Math.sin(3.1*t),.08*glance*(1-run)-.022*run*Math.sin(p))
    head.position.y=(deer?.689:.318)+run*.019*Math.cos(2*p-1.83)
    tail.rotation.y=(deer?.14:husky?.39:.31)*Math.sin(8.2*t+.24*p)
    tail.rotation.x=deer?.14*breath:husky?.21*run:.14*breath-.3*run
    for(const leg of legs)leg(torso,a)
  }
}
