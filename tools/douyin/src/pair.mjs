// Original cut-paper illustration. Feet, tails, scarf and poles are articulated
// independently so the runners can land at different times.
import {brushes} from './paint.mjs'

const white='#fffdfa',ink='#101d40',gold='#ffe167'
export function pair(c){
  const {disk,poly,box,gradient}=brushes(c)
  function line(color,size,...p){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=size;c.stroke()
  }
  function oval(color,x,y,w,h,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);disk(0,0,1,color);c.restore()
  }
  function spark(x,y,r,color){
    poly(color,x,y-r,x+r*.24,y-r*.25,x+r*.82,y,x+r*.24,y+r*.25,x,y+r,x-r*.24,y+r*.25,x-r*.82,y,x-r*.24,y-r*.25)
  }
  function mountain(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s)
    poly('#425698',-150,108,-92,58,-75,54,-37,20,-24,19,0,0,22,22,36,24,66,52,79,51,159,117)
    poly('#a6bef0',0,0,22,22,36,24,66,52,40,37,57,67,39,55,91,115,-68,113,-37,66,-28,40,-45,48)
    poly('#fff0dc',-92,58,-75,54,-37,20,-24,19,0,0,22,22,4,10,17,32,1,20,-14,40,-13,28,-38,46,-21,23,-37,38,-38,30)
    poly('#6e79bb',2,29,21,43,39,77,10,53,-4,71,-33,83,-9,53)
    poly('#f9aec3',23,23,36,24,66,52,79,51,119,85,79,57,61,64,67,58,35,29)
    c.restore()
  }
  function ridge(h,base,time){
    c.fillStyle=gradient(0,base,'#122356','#4059bc','#f191ad','#ffce82')
    c.fillRect(0,0,344,h)
    const sy=base*.48
    disk(269,sy,56,'#ffb59b44');disk(269,sy,44,'#ffca9166')
    disk(269,sy,35,gradient(sy-35,sy+35,'#fffbc4','#ffb649'))
    for(let i=0;i<7;i++){
      const x=350-((i*98+time*8)%440),y=sy+i*6
      poly('#ffc6bfa6',x-80,y,x+17,y-5,x+47,y)
    }
    mountain(272,base-91,.94);mountain(177,base-114,1.17);mountain(57,base-98,1.02)
    for(let layer=0;layer<2;layer++){
      const col=layer?'#1a3663':'#40518b'
      for(let j=0;j<18;j++){
        const x=370-((j*23+time*(17+layer*39))%414)
        const y=base-28+x*.14+layer*6,z=17+(j*19%28)+layer*13
        poly(col,x-z*.42,y+9,x-z*.21,y-z*.4,x-z*.31,y-z*.35,x,y-z,x+z*.3,y-z*.35,x+z*.2,y-z*.4,x+z*.44,y+10)
        poly('#cee4fc',x-z*.21,y-z*.5,x,y-z,x+z*.15,y-z*.65,x,y-z*.79)
      }
    }
    c.fillStyle=gradient(base-32,h,'#ffefde','#d1f1ff','#7ab1e4','#5665ad')
    c.beginPath();c.moveTo(0,base-46);c.lineTo(344,base+1);c.lineTo(344,h);c.lineTo(0,h);c.closePath();c.fill()
    for(let i=0;i<15;i++){
      const x=394-((i*99+time*338)%520),y=base-28+x*.14+i%6*8
      poly(i%3?'#ffffffaa':'#779ae655',x-92,y-10,x+12,y,x+53,y+11)
    }
  }
  function skier(t,lift,bend){
    const bob=Math.sin(t*8)*2+9*bend,knee=6*bend+5*lift
    c.save();c.rotate(.126-lift*.15)
    line(ink,5,-81,-2,55,-2,74,-11)
    line('#ff8523',3,-81,-4,55,-4,74,-13)
    line(ink,17,-10,-46+bob,27+knee,-36,10,-9)
    line('#354979',6,-9,-50+bob,28+knee,-40)
    line('#ff652e',8,8,-8,24,-8)
    line(ink,3,43,-54+bob,-57,-12)
    line('#ab143b',17,15,-70+bob,35,-46+bob,49,-54+bob)
    disk(51,-55+bob,9,ink)
    line(ink,21,-2,-46+bob,-31-knee,-33,-14,-6)
    line('#324274',12,-2,-48+bob,-31-knee,-35,-20,-17)
    line('#6375a1',3,-6,-54+bob,-32-knee,-40)
    line(white,10,-22,-9,-15,-3,-5,-3)
    line('#ff481d',7,-23,-4,-4,-4)
    line(ink,6,-95,5,55,5,83,-5)
    line('#ff4524',4,-95,2,55,2,83,-8)
    c.translate(0,bob)
    c.rotate(bend*.13)
    const flutter=Math.cos(t*13)*6
    poly('#ff831e',16,-82,-20,-94,-54,-87,-90,-88+flutter,-79,-80+flutter,-85,-73+flutter,-55,-76,-18,-82,16,-71)
    line(gold,4,11,-81,-22,-92,-51,-84,-76,-85+flutter)
    line('#ad1137',36,-8,-47,14,-72)
    line('#fa253a',29,-13,-53,14,-75)
    line('#ffb932',4,5,-78,-22,-52)
    line('#ff5730',19,6,-70,-17,-63,-43,-47)
    line('#fff9c9',6,-32,-59,-27,-51)
    line(ink,3,-43,-47,-110,-4);line('#ea4436',3,-79,-24,-105,-7)
    disk(-46,-46,10,ink);line('#384772',4,-51,-50,-47,-52)
    line(gold,10,13,-79,33,-75)
    disk(26,-98,25,ink);disk(24,-100,23,'#b6d7f3');disk(26,-103,21,white)
    poly('#ee3134',9,-116,18,-122,29,-124,15,-107)
    line(ink,7,5,-98,28,-103)
    box(20,-109,37,22,10,ink);box(25,-106,30,14,7,gradient(-106,-92,'#ff6022','#ffde38'))
    line(white,3,39,-104,33,-97);line(white,2,45,-104,41,-100)
    disk(17,-92,8,ink);disk(17,-92,4,'#51678d')
    c.restore()
  }
  function husky(t,lift){
    const gait=Math.sin(t*16),stride=lift>.1?1:gait
    const bob=Math.cos(t*32)*2.5
    c.save();c.translate(0,bob);c.rotate(.07-.16*lift)
    for(const side of [-1,1]){
      const col=side===1?'#3d4d74':ink
      for(const dir of [-1,1]){
        const x=dir*(21+side*stride*17),y=-7-(side*stride+1)*3-lift*11
        line(col,13,dir*17,-35,x*.92,-21,x,y)
        line(side===1?white:'#adc7e7',10,x,y-5,x+5,y)
      }
      if(side===1)break
      line('#334465',15,-24,-37,-44,-38,-58,-54+gait*4,-50,-67+gait*5)
      line(white,10,-58,-55+gait*4,-52,-64+gait*5,-45,-63+gait*5)
      oval(ink,0,-35,37,20,-.11);oval('#435372',0,-37,35,17,-.1)
      oval(white,4,-28,30,12,-.2)
      poly('#f72339',21,-54,-5,-62,-30,-60,-50,-73+gait*5,-44,-62,-50,-58+gait*4,-31,-48,-10,-51,20,-39)
      line('#fc3441',11,12,-52,20,-40,38,-37)
      disk(33,-34,5,'#ffb621');disk(34,-35,2,gold)
    }
    c.translate(29,-64)
    c.rotate(.1*Math.sin(t*6))
    poly(ink,-24,-5,-25,-39,-2,-21,11,-22,27,-39,28,-4)
    poly('#ffa8a2',-20,-13,-21,-30,-8,-19,19,-19,24,-30,24,-12)
    oval(ink,1,-2,29,26)
    oval('#39496a',0,-6,26,21)
    poly(white,-24,3,-15,-15,-3,-5,5,-17,14,-4,25,-13,34,6,23,19,6,23,-28,12,-19,10)
    oval(white,9,7,23,16)
    oval(ink,12,12,12,8)
    oval('#ff616e',14,18,6,7+gait*1.6,-.13)
    oval(white,14,6,15,6)
    for(const x of [-3,23]){
      oval(ink,x,-2,4.4,6);disk(x,-1,3,'#1c88bc');disk(x+1,-3,1.8,white)
    }
    oval(ink,13,4,6,4.3);disk(12,3,1,'#89abc9')
    oval('#ffafa5',-11,6,5,2)
    c.restore()
  }
  function draw(h,time,lift,dogLift,bend,win){
    const base=h-137
    const headroom=base+18-(h<350?57:76)
    // Reserve the top of the measured arc for the helmet, even in short cards.
    const scale=Math.min(1.1,Math.max(.31,headroom/193))
    c.save()
    // Compact cards have less sky, but the same tappable area and hand positions.
    const y=base+18
    ridge(h,y,time)
    for(let i=0;i<42;i++){
      const x=344-(i*71+time*(23+i%3*48))%344,py=72+(i*83+time*22)%(y-37)
      disk(x,py,.6+i%4*.4,'#ffffffbf')
    }
    for(const [x,a] of [[98,lift],[258,dogLift]]){
      const ground=y+(x-104)*.14
      oval('#4966b966',x,ground+3,scale*(x===98?84:56),6,.13)
      c.save();c.translate(x,ground-a*scale*39);c.scale(scale,scale)
      if(x===98)skier(time,a,bend)
      else {c.scale(.94,.94);husky(time,a)}
      c.restore()
      for(let i=0;i<18;i++){
        const k=(i*.173+time*1.48)%1
        disk(x-(24+82*k)*scale,ground-k*(i%7*11+4)*scale,4*(1-k),white)
      }
    }
    if(win)for(let i=0;i<16;i++)spark(8+i*22,85+(i*87)%(y-68),5+i%4*2,i%2?gold:white)
    c.restore()
  }
  return draw
}
