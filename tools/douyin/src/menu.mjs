import {brushes} from './paint.mjs'
import {maps} from '../../../src/maps.mjs'
import {clock} from '../../../src/race.mjs'
import {edition,blessings,hasSeal} from '../../../src/festival.mjs'
import {options} from '../../../src/kit.mjs'
import {trickName} from '../../../src/freestyle.mjs'
import {canJump,approach} from '../../../src/jumps.mjs'
import {scores} from './mix.mjs'

const ink='#102e50',white='#ffffff',gold='#ffce66',orange='#f34416',glass='rgba(9,37,67,.88)'
const stars=record=>record.stars.map(s=>s?'★':'☆').join('')+(record.master?' S':'')
const layout=({width,height,right,bottom})=>Math.min((width-right)/600,(height-bottom)/354,1.5)
export function menu(c){
  const {box,text,disk,gradient}=brushes(c)
  let targets=[],scale
  function draw(state,screen,musicBlocked=false){
    const {r,ui,records,album,summary,photo,warning,steer,brake}=state
    const {width:w,height:h,bottom,right}=screen
    const i=r.map.id,profile=records[i],m=ui.mode
    const music=state.musicOff?'配乐 · 关':musicBlocked?'重试配乐':'♫ '+scores[i].title
    const effects=state.effectsOff?'音效 · 关':'音效 · 开'
    targets=[]
    scale=layout(screen)
    const H=(h-bottom)/scale,W=(w-right)/scale,X=W/2,Y=H/2
    c.save()
    c.scale(c.canvas.width/w*scale,c.canvas.height/h*scale)
    function label(s,y,n=15,col=white,bold=700){
      text(s,X,y,n,col,bold,'center',426)
    }
    function button(key,s,x,y,b,a,color=glass,fg=white,n=16){
      targets.push({key,x,y,b,a})
      box(x-b/2,y-a/2,b,a,Math.min(14,a/2),color)
      if(s)text(s,x,y+1,n,fg,800,'center',b-10)
    }
    function side(){
      const shade=c.createLinearGradient(0,0,Math.min(408,W*.62),0)
      shade.addColorStop(0,'#061b39fa');shade.addColorStop(.67,'#09294ae6');shade.addColorStop(1,'#09294a00')
      c.fillStyle=shade;c.fillRect(0,0,W,H+bottom/scale)
    }
    if(m==='running'&&!r.finished){
      button('pause','Ⅱ',W-35,30,46,42,glass,white,19)
      const x=74,y=H-70
      disk(x,y,57,'rgba(10,42,72,.63)')
      text('‹',x-42,y,28,white);text('›',x+42,y,28,white)
      disk(x+steer*37,y,25,white)
      text('转向',x+steer*37,y,14,ink)
      targets.push({key:'steer',x,y,b:148,a:136})
      const air=r.air,active=r.dashEnd>r.time
      button('trick',r.mode==='auto'?'花式 · 自动':trickName(r),W-125,y-29,82,50,glass,white,14)
      button('dash',active?(r.dashEnd-r.time).toFixed(1)+' 秒':'冲刺 ×'+r.charges,W-44,y-29,70,50,
        active?'#7140d7':r.charges&&!air?'#6130b6':'#536885',white,14)
      button('brake','减速',W-125,y+29,82,55,brake?'#078eae':glass)
      button('jump',canJump(r)?approach(r)?.go?'现在跳':'跳跃':air?'腾空':'准备',W-44,y+29,70,55,
        canJump(r)?approach(r)?.go?'#f24413':'#006fa1':'#536885')
    }else if(m==='ready'){
      side()
      text(edition,22,Y-153,13,gold,700,'left')
      text('三峰滑雪',19,Y-121,33,white,900,'left')
      button('music',music,W-202,32,114,43)
      button('effects',effects,W-202,82,114,41)
      button('gear','换装 · '+options.board[r.kit.board],W-74,32,124,43)
      if(album[i])button('photo','本章留影',W-74,82,124,41)
      maps.forEach((map,j)=>{
        const y=Y-74+j*47,selected=i===j
        button('map'+j,'',146,y,252,42,selected?'#f7fbff':'#234870')
        text('0'+(j+1),43,y,13,selected?'#c03508':'#a2c5e8')
        text(map.name,66,y,17,selected?ink:white,900,'left')
        text(stars(records[j])+(hasSeal(records[j])?' '+blessings[j]+'印':''),259,y,14,selected?'#b8400d':gold,800,'right')
      })
      text(r.map.finish+' 米  ·  '+r.map.challenge+(profile.best?'  ·  最佳 '+clock(profile.best):''),21,Y+66,14,white,700,'left',255)
      text(warning||['指针进橙区，点雪道起跳','对准跳台，腾空穿过金环','沿绿线绕行，或跳起拿时晶'][i],21,Y+89,14,'#b8e6ff',600,'left',260)
      button('start','出发  ›',146,Y+136,252,50,orange,white,21)
    }else if(m==='gear'){
      side()
      text('雪场换装',20,Y-145,25,white,900,'left')
      button('turn','转身',W-61,32,96,44)
      button('inspect',['看近景','看雪板','看全身'][ui.inspect],W-61,85,96,44)
      const titles=['滑手','外衣','配色','雪板','雪迹']
      Object.keys(options).forEach((key,j)=>{
        const y=Y-101+44*j
        button(key,'',146,y,252,40,'#244c73')
        text(titles[j],35,y,14,'#c3e2ff',700,'left')
        text(options[key][r.kit[key]]+'   ›',254,y,16,white,800,'right',165)
      })
      text('完成章节任务解锁雪迹',146,Y+103,13,gold)
      button('home','取消',62,Y+140,85,43)
      button('save','保存装扮',193,Y+140,158,43,orange)
    }else if(m==='photo'){
      c.fillStyle=gradient(H-90,H,'#09254400','#092544db','#071f3a')
      c.fillRect(0,H-90,w/scale,90+bottom/scale)
      label(photo.label,H-48,21,gold);label(photo.detail,H-21)
      button('close','返回',56,32,85,44)
      text('可截图留念',W-60,H-22,13)
    }else if(m==='finish'||m==='paused'){
      const done=m==='finish'
      box(X-227,Y-163,454,326,22,'rgba(6,33,62,.96)')
      label(done?(summary.newBest?'刷新个人最佳':r.map.name+' · 完赛'):'已暂停',Y-136,21,gold)
      label(done?summary.time:clock(r.time+r.penalty),Y-100,31)
      if(done){
        summary.goals.forEach((g,k)=>label((g.ok?'★ ':'☆ ')+g.text,Y-67+k*21,15,g.ok?gold:'#d3e3ef'))
        label('过门 '+r.hits+'/'+r.map.gates.length+'   罚时 '+r.penalty+' 秒   花式 '+r.stylePoints+' 分',Y)
        label(summary.hint,Y+22,14,'#acf0f5')
        label(warning||summary.greeting,Y+43,14,gold)
        button('photo','看留影',X-137,Y+80,128,42,'#21496d')
        button('home','选雪道',X,Y+80,128,42,'#21496d')
        button('next',i===2?'回松岭':'下一章',X+137,Y+80,128,42,'#21496d')
      }else{
        button('music',music,X+156,Y-134,114,40,'#21496d')
        button('effects',effects,X-156,Y-134,114,40,'#21496d')
        label('左手滑动转向，右手按住减速',Y-52,17)
        label('点花式切换动作，点跳跃或冲刺',Y-24,17)
        label(r.map.tip,Y+9,15,gold)
        label('漏门罚时 2 秒，穿过四道数字灯门得印',Y+38,14)
        button('home','选雪道',X-103,Y+80,196,42,'#21496d')
        button('start','重新出发',X+103,Y+80,196,42,'#21496d')
      }
      button(done?'start':'resume',done?'再滑一次':'继续滑行',X,Y+129,402,44,orange,white,18)
    }
    c.restore()
  }
  return {
    draw,scale:layout,
    axis:x=>(x/scale-74)/44,
    hit(x,y){
      const a=x/scale,b=y/scale
      return targets.find(t=>Math.abs(t.x-a)<=t.b/2&&Math.abs(t.y-b)<=t.a/2)?.key
    }
  }
}
