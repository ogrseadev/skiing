// Stage author-owned pages only. The scaffold, project IDs, platform assets,
// routing, build scripts and the real landing link belong to the CLI project.
import {readFile,writeFile,mkdir,copyFile,access} from 'node:fs/promises'
import {dirname,join} from 'node:path'
const json=async file=>JSON.parse(await readFile(file,'utf8'))
const root='douyin'
await access(root+'/.dycard/project.json')
const file=root+'/feed/feed-card.json'
const feed=await json(file)
if(feed.RecommendReasonPrefix+feed.RecommendReasonSuffix!=='三峰滑雪'&&feed.RecommendReasonPrefix!=='初始')
  throw Error('请核对已绑定的兴趣卡，当前标题与三峰滑雪不符')
if(feed.ContentInfoList[0].PageIndex!=='pages/index/index')throw Error('请核对草稿落地页路径')
for(const path of ['DESIGN.md','opencard/card-data/local-data.ts',
  ...['src','opencard/src'].flatMap(src=>['game/index.js','game/index.d.ts','pages/index/index.config.ts','pages/index/index.tsx'].map(p=>src+'/'+p))]){
  const to=join(root,path)
  await mkdir(dirname(to),{recursive:true})
  await copyFile(join('out/douyin-adapter',path),to)
}
for(const src of ['src','opencard/src']){
  await writeFile(join(root,src,'game/assets.json'),'{}\n',{flag:'wx'}).catch(err=>{if(err.code!=='EEXIST')throw err})
}
const css=root+'/opencard/src/pages/index/index.css'
const base=(await readFile(css,'utf8')).split('/* Three Peaks */')[0].trimEnd()
await writeFile(css,base+'\n\n/* Three Peaks */\n'+await readFile('tools/douyin/card/ski.css','utf8'))
const schemaPath=root+'/feed/custom-card-schema.json'
const schema=await json(schemaPath)
if(!schema.properties.BgmConfig){
  const reference=await json(root+'/.agents/skills/douyin-interest-card-generate/templates/taro/feed/custom-card-schema.json')
  schema.properties.BgmConfig=reference.properties.BgmConfig
  await writeFile(schemaPath,JSON.stringify(schema,null,2)+'\n')
}
await writeFile(file,JSON.stringify({...feed,...await json('tools/douyin/feed-fields.json')},null,2)+'\n')
