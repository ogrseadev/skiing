// Keep the mini-tool sandbox separate from the standalone browser build.
export const mini=typeof __MINITOOL__!=='undefined'&&__MINITOOL__
const saveName='alpine-progress-v4'
export async function platform(host=window,embedded=mini){
  const sdk=host.xhs?.miniTool
  let version=0
  const readVersion=o=>{
    const n=Number(o?.miniToolEnv?.buildVersion)
    return Number.isSafeInteger(n)&&n>0?Math.floor(n/1000):0
  }
  if(embedded){
    version=readVersion(host.xhs?.launchOptions)
    if(!version&&typeof sdk?.getLaunchOptions==='function'){
      try{version=readVersion(await sdk.getLaunchOptions())}catch{}
    }
  }
  let usable=false
  async function load(){
    const json=mini||embedded?(await sdk.getStorage({key:saveName})).data:host.localStorage.getItem(saveName)
    const data=json===null||json===''?[]:JSON.parse(json)
    if(!Array.isArray(data))throw Error('Bad save')
    usable=true
    return data
  }
  return {
    async load(){
      if(embedded&&(version<9460||typeof sdk?.getStorage!=='function'||typeof sdk?.setStorage!=='function'))throw Error('No storage')
      return load()
    },
    async store(items){
      if(!usable)return false
      try{
        const data=JSON.stringify(items)
        if(mini||embedded)await sdk.setStorage({key:saveName,data})
        else host.localStorage.setItem(saveName,data)
        return true
      }catch{usable=false;return false}
    },
    async insets(){
      if(!embedded)return null
      if(version>=9490&&typeof sdk?.getWindowInfo==='function'){
        try{
          const w=await sdk.getWindowInfo(),buttons=w.menuButtons||{}
          const top=Math.max(w.safeArea?.top||0,...Object.keys(buttons).map(key=>buttons[key]?.bottom||0))
          return {top,bottom:Math.max(0,w.windowHeight-(w.safeArea?.bottom||w.windowHeight)),left:Math.max(w.safeArea?.left||0,w.gestureArea?.right||0),right:Math.max(0,(w.windowWidth||0)-(w.safeArea?.right||w.windowWidth||0))}
        }catch{}
      }
      return {top:47,bottom:12,left:16}
    }
  }
}
