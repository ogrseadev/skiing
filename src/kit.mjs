// All riders and both disciplines are available on the first run.
export const palette=[
  ['日落橙',0xff5016,0xff9136,0xbd2615],['海湾蓝',0x1265e0,0x30beff,0x133d97],
  ['蔷薇粉',0xe41967,0xff7996,0x912058],['松石绿',0x009d91,0x57eac9,0x005c63],
  ['暮光紫',0x8841ce,0xc18aff,0x51168e],['向日黄',0xffb800,0xffdf52,0xde5a10],
  ['新春红',0xcf1428,0xffc65a,0x820f24]
]
export const options={
  rider:['阿峻','小满','栗子'],
  jacket:['竞速服','探险装','学院风'],
  color:palette.map(p=>p[0]),
  board:['双板','单板'],
  trail:['粉雪','流金','青焰','极光']
}
export function kitFor(input,awards=[false,false,false]){
  const kit={}
  for(const [key,list] of Object.entries(options)){
    const n=input?.[key]
    kit[key]=Number.isInteger(n)&&n>=0&&n<list.length?n:0
  }
  if(kit.trail&&!awards[kit.trail-1])kit.trail=0
  return kit
}
export const festiveColor=palette.length-1
export const demoKits=[
  {rider:0,jacket:0,color:festiveColor,board:0,trail:0},
  {rider:1,jacket:2,color:2,board:1,trail:1},
  {rider:2,jacket:1,color:5,board:0,trail:2}
]
