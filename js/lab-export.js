import {names} from './legacy-core.js'
import {abilities} from './abilities.js'
import {roster} from './lab-engine.js'

function quote(value){
 const raw=typeof value==='object'&&value!==null?JSON.stringify(value):String(value??'')
 return '"'+raw.replaceAll('"','""')+'"'
}

// One row per side and matchup. Keep zero-use commands visible across runs.
export function csv(report){
 const {gameVersion,labVersion,rules,options,runs}=report
 const columns=new Set()
 const records=[]
 runs.forEach(({ai,rows,averages},index)=>{
  for(const row of rows)row.players.forEach((p,i)=>{
   const id=row.characters[i]
   const record={gameVersion,labVersion,seed:options.seed,limit:options.limit,
    grid:options.grid,enabled:options.enabled,run:runs.length===2&&!index?'baseline':'configured',
    p1:roster[row.characters[0]],p2:roster[row.characters[1]],side:i+1,
    p1Skills:row.loadouts?.[0],p2Skills:row.loadouts?.[1],
    games:row.games,wins:p.wins,losses:p.losses,draws:row.draws,capped:row.capped,
    winRate:p.winRate,characterAverage:averages?.[id-1],maxStreak:p.maxStreak,
    meanTurns:row.meanTurns,meanRounds:row.meanRounds,actions:row.actions,rules,ai}
   row.byRound.forEach((round,j)=>{
    record['R'+(j+1)+'.wins']=round.wins[i]
    record['R'+(j+1)+'.losses']=round.wins[1-i]
    record['R'+(j+1)+'.draws']=round.draws
    record['R'+(j+1)+'.rate']=round.rates[i]
   })
   const skills=row.loadouts?.[i]??[]
   for(const key of [...names.keys(),...skills.filter(k=>abilities[k].type==='active')]){
    const command=p.commands[key]
    const prefix=(names[key]??abilities[key].name)+'.'
    record[prefix+'uses']=command?.uses??0
    record[prefix+'rate']=command?.rate??0
    record[prefix+'meanDamage']=command?.meanDamage
    if(key===0||key===1)record[prefix+'successRate']=command?.successRate
   }
   for(const key of skills){
    record[key+'.activations']=p.skills[key]?.uses??0
    record[key+'.successRate']=p.skills[key]?.successRate
   }
   for(const key of Object.keys(record))columns.add(key)
   records.push(record)
  })
 })
 const header=[...columns]
 return '\uFEFF'+[header,...records.map(r=>header.map(k=>r[k]))].map(line=>line.map(quote).join(',')).join('\r\n')
}
