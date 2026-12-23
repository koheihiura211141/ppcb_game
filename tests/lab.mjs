import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
globalThis.fetch=async url=>({json:async()=>JSON.parse((await readFile(url,'utf8')).trim())})
const {simulate,summary,run,step,ids,roster}=await import('../js/lab-engine.js')
const {resolve,legal,rules}=await import('../js/battle-engine.js')
const {createMatch,resetRound,play}=await import('../js/ability-match.js')
const {rngSeed}=await import('../js/ai-engine.js')
const {kits}=await import('../js/abilities.js')
const {csv}=await import('../js/lab-export.js')
assert.throws(()=>step(null,[4,0,4,0],[2,0]))
for(let c=0;c<=rules.maxCharge;c++)for(let f=0;f<=rules.maxCharge;f++)
 for(const a of legal(c))for(const b of legal(f)){
  const s=[4,c,4,f]
  assert.deepEqual(step(null,s,[a,b]),resolve(s,a,b))
 }
assert.deepEqual(step(null,[4,4,4,0],[4,1]).s,[4,0,1,0])
assert.deepEqual(step(null,[4,1,4,0],[2,1]).s,[4,0,4,0])
const m=createMatch('free',4,true,kits[1]),copy=structuredClone(m)
let s=resetRound(m,[0,0]).s
resetRound(copy,[0,0])
const r=rngSeed(100),t=rngSeed(100)
for(const cmds of [[0,0],['surprise',0],[0,1]]){
 const normal=play(m,s,cmds,r)
 assert.deepEqual(step(copy,s,cmds,t),normal)
 assert.deepEqual(copy,m)
 s=normal.s
}
const stats=summary()
const setup={characters:[1,1],limit:10}
assert.deepEqual(simulate(stats,setup,r,i=>[i%5===4?4:0,0]),{score:[2,0],winner:0,turns:10})
simulate(stats,setup,r,()=>[1,1])
assert.equal(stats.capped,1)
assert.equal(stats.players[0].maxStreak,1)
for(const enabled of [false,true]){
 const opts={enabled,grid:true,count:100,limit:300,seed:99}
 const result=run(opts,()=>{})
 assert.deepEqual(run(opts,()=>{}),result)
 assert.equal(result.rows.length,49)
 const output=csv({gameVersion:'test',labVersion:1,rules,options:opts,runs:[{...result,ai:{noise:0.05}}]})
 assert.equal(output.split('\r\n').length,99)
 assert.ok(output.includes('"seed"')&&output.includes('""noise""'))
 for(const row of result.rows){
  for(const p of row.players){
   assert.equal(p.wins+p.losses+row.draws+row.capped,100)
   assert.equal(Object.values(p.commands).reduce((n,c)=>n+c.uses,0),row.actions)
  }
 }
}
const scripted=summary()
const recorded=[[0,0],['surprise',0],[0,1]]
simulate(scripted,{...setup,characters:[1,4],loadouts:[kits[1],kits[4]],limit:3},rngSeed(100),i=>recorded[i])
assert.equal(scripted.players[0].skills.surprise.success,1)
assert.equal(scripted.players[0].commands.surprise.damage,1)
assert.equal(scripted.players[0].commands[0].success,2)
assert.equal(scripted.capped,1)
console.log('PASS',ids.map(i=>roster[i]))

