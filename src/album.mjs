import {maps} from './maps.mjs'
import {mini} from './platform.mjs'
import {year} from './festival.mjs'

const $=id=>document.getElementById(id)
const short=['松岭','云海','暮雪']
const empty=['和哈士奇一起出发','沿箭头飞越金环','穿过风雪抵达灯塔']

// One image per map. Never send JPEGs through the race save transaction.
export function makeAlbum(){
  const pages=[null,null,null],slots=[],book=$('album')
  const prefix='three-peaks-photo-'+year+'-'
  let active=-1,previousFocus,sessionOnly=mini,selected=null
  function persist(i){
    if(__MINITOOL__)return
    try{localStorage.setItem(prefix+i,JSON.stringify(pages[i]))}
    catch{sessionOnly=true}
  }
  function update(){
    const count=pages.filter(Boolean).length
    $('bookCount').textContent=count+'/3'
    $('albumCount').textContent=count+' / 3'
    $('albumHint').textContent=(sessionOnly?'本次游玩保留照片':'每章保留最佳一张')+'，'+(mini?'点开大图可截图留念':count===3?'可以保存三峰长图':'集齐三张可保存长图')
    $('poster').hidden=mini||count<3
    for(const [i,slot] of slots.entries()){
      const photo=pages[i]
      slot.classList.toggle('empty',!photo)
      const img=slot.querySelector('img')
      img.hidden=!photo
      if(photo)img.src=photo.src
      slot.querySelector('small').textContent=photo?photo.label:empty[i]
      slot.querySelector('em').textContent=photo?'查看照片':'去滑这章'
    }
  }
  function enter(){
    if(book.hidden){
      previousFocus=document.activeElement
      book.hidden=false
      for(const id of ['home','actions','dialog'])$(id).inert=true
    }
    $('closeBook').focus({preventScroll:true})
  }
  function open(){
    enter()
    active=-1;selected=null
    $('albumGrid').hidden=false;$('large').hidden=true
    $('bookTitle').textContent='三峰纪念册'
    $('closeBook').textContent='返回'
    update()
  }
  function close(){
    book.hidden=true
    for(const id of ['home','actions','dialog'])$(id).inert=false
    previousFocus?.focus({preventScroll:true})
  }
  function enlarge(i,photo=pages[i]){
    if(!photo)return
    enter()
    active=i;selected=photo
    $('albumGrid').hidden=true;$('large').hidden=false
    $('bookTitle').textContent=maps[i].name+' · '+photo.label
    $('closeBook').textContent='关闭'
    $('largeImage').src=photo.src
    $('largeImage').alt=photo.label
    $('descriptor').textContent=photo.detail
    $('keepPic').hidden=photo===pages[i]
    $('download').hidden=mini
  }
  function add(i,photo){
    const keep=!pages[i]||photo.rank>=pages[i].rank
    if(keep){pages[i]=photo;persist(i);update()}
    $('shotImg').src=photo.src
    $('shotImg').alt=photo.label
    $('shotName').textContent=photo.label
    $('shotMeta').textContent=photo.detail
    $('shotStamp').textContent=short[i]
    $('print').classList.toggle('dusk',i===2)
    $('photoAction').textContent=mini?'放大照片':'查看原图'
    $('print').onclick=()=>enlarge(i,photo)
    $('print').hidden=false
  }
  for(const [i,map] of maps.entries()){
    if(!__MINITOOL__){
      try{
        const item=JSON.parse(localStorage.getItem(prefix+i))
        if(item&&typeof item.src==='string'&&item.src.startsWith('data:image/jpeg;base64,')&&Number.isFinite(item.rank)
          &&typeof item.label==='string'&&typeof item.detail==='string')pages[i]=item
      }catch{sessionOnly=true}
    }
    const slot=document.createElement('button')
    slot.className='leaf'
    const frame=document.createElement('span'),img=new Image()
    img.alt='';frame.append(img)
    const title=document.createElement('b'),desc=document.createElement('small'),action=document.createElement('em')
    title.textContent=map.name
    frame.dataset.number='0'+(i+1)
    slot.append(frame,title,desc,action)
    slot.onclick=()=>{
      if(pages[i])enlarge(i)
      else{close();$('route'+i).click()}
    }
    $('leaves').append(slot)
    slots.push(slot)
  }
  $('book').onclick=$('resultBook').onclick=$('allPics').onclick=open
  $('closeBook').onclick=close
  $('keepPic').onclick=()=>{
    pages[active]=selected
    persist(active)
    $('keepPic').hidden=true
    $('descriptor').textContent='已收进纪念册'
    update()
  }
  if(!__MINITOOL__){
    $('download').onclick=()=>saveImage(selected.src,'三峰滑雪-'+maps[active].name)
    $('poster').onclick=async()=>{
      const button=$('poster')
      button.disabled=true
      try{
        const images=slots.map(slot=>slot.querySelector('img'))
        await Promise.all(images.map(img=>img.decode()))
        saveImage(triptych(pages,images),'三峰滑雪-'+year+'-旅行纪念册')
      }catch{$('albumHint').textContent='长图生成失败，可单独查看每张照片'}
      finally{button.disabled=false}
    }
  }
  update()
  return {add,close,open,complete:()=>pages.every(Boolean),visible:()=>!book.hidden}
}
function saveImage(src,title){
  const link=document.createElement('a')
  link.href=src;link.download=title+'.jpg'
  document.body.appendChild(link);link.click();link.remove()
}
function triptych(pages,images){
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=2136
  const c=canvas.getContext('2d')
  function text(str,x,y,size,color,align='left'){
    c.font='800 '+size+'px Arial,"PingFang SC","Microsoft YaHei",sans-serif'
    c.fillStyle=color;c.textAlign=align;c.fillText(str,x,y)
  }
  c.fillStyle='#fffaf0';c.fillRect(0,0,1080,2136)
  c.fillStyle='#142d44';c.fillRect(0,0,1080,139)
  text('三峰滑雪',56,93,62,'#ffffff')
  text(year+'   /   新春灯会',1024,87,31,'#ffe0a1','right')
  for(const [i,p] of pages.entries()){
    const y=179+i*649
    c.drawImage(images[i],60,y,960,560)
    text('0'+(i+1),60,y+617,33,'#c6282c')
    text(maps[i].name,120,y+617,36,'#0c324d')
    text(p.detail,1020,y+616,29,'#466180','right')
  }
  return canvas.toDataURL('image/jpeg',.94)
}
