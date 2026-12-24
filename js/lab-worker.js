import {run} from './lab-engine.js'
import {defaults,configure,setConfiguration} from './legacy-core.js'
import {rules} from './battle-engine.js'

self.onmessage=async ({data})=>{
 try{
  const {config,compare,...options}=data
  const source=await fetch('../sw.js',{cache:'no-store'}).then(r=>r.text())
  const gameVersion=source.match(/const version\s*=\s*['"]([^'"]+)/)?.[1]
  if(!gameVersion)throw Error('ゲームのビルド番号を取得できません')
  const size=options.count*(options.grid?49:1)
  let last=0
  const runs=(compare?[defaults,config]:[config]).map((ai,index)=>{
   if(ai.depth!==defaults.depth||ai.iterations!==defaults.iterations)configure(ai)
   else setConfiguration(ai)
   return {ai,...run(options,n=>{
    if(performance.now()-last>120){
     last=performance.now()
     postMessage({progress:(size*index+n)/(size*(compare?2:1))})
    }
   })}
  })
  postMessage({report:{gameVersion,labVersion:1,rules,options,runs}})
 }catch(e){postMessage({error:e.message})}
}
postMessage({ready:true})
