import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
globalThis.fetch=url=>({then:fn=>fn({json:async()=>JSON.parse((await readFile(url,'utf8')).trim())})})
const {createMatch,resetRound,play,status}=await import('../js/ability-match.js')
const {ai,simulateOne,record,flip,end,rngSeed,resolve,legal}=await import('../js/legacy-core.js')
const {choose}=await import('../js/ability-ai.js')
const {kits,abilities}=await import('../js/abilities.js')
assert.equal(Object.keys(abilities).length,41)
const free=id=>createMatch('free',id,true)
// A cached pre-ability rule file must still produce a usable second turn.
const fetchCurrent=globalThis.fetch
globalThis.fetch=async url=>{
 const data=await fetchCurrent(url).then(r=>r.json())
 delete data.abilityMaxCharge
 return {json:async()=>data}
}
try{
 const {rules}=await import('../js/battle-engine.js?legacy-rules')
 assert.equal(rules.abilityMaxCharge,10)
}finally{globalThis.fetch=fetchCurrent}
{
 const chris=free(6)
 const initial=resetRound(chris,[0,0]).s
 const rng=rngSeed(6)
 const first=choose(6,flip(initial),0,[],rng,chris[1])
 const result=play(chris,initial,[0,first.a],rng)
 assert.equal(result.s[1],1)
 assert.doesNotThrow(()=>choose(6,flip(result.s),0,[],rng,chris[1]))
}
{
 const chris=free(6)
 resetRound(chris,[0,0])
 const respond=(c,f,hist,roll)=>choose(6,[4,c,4,f],0,hist,()=>roll,chris[1]).a
 const guards=Array(3).fill({band:1,a:1})
 const loop=[{band:0,a:0},{band:1,a:1},{band:0,a:0},{band:1,a:1}]
 assert.equal(respond(2,1,guards,.199),0)
 assert.equal(respond(2,1,guards,.2),1)
 assert.equal(respond(1,4,[],.199),0)
 assert.equal(respond(1,4,[],.2),1)
 assert.equal(respond(4,3,loop,.199),4)
 assert.equal(respond(4,3,loop,.2),0)
 chris[1].locked=1
 assert.notEqual(respond(1,4,loop.concat(guards),.199),0)
}
{
 const game=free(7)
 resetRound(game,[0,0])
 const respond=(actions,roll,c=1,roundTurns=actions.length)=>{
  game[1].turn=roundTurns+1
  const hist=actions.map(a=>({a,band:a===0?0:1}))
  return choose(7,[4,c,4,1],0,hist,()=>roll,game[1],game[0]).a
 }
 const twice=[0,2,0,2,0],three=[0,2,...twice]
 assert.equal(respond([0,2,0],.1),'steal')
 assert.equal(respond(twice,.099),1)
 assert.equal(respond(twice,.1),2)
 assert.equal(respond(twice,.199),2)
 assert.equal(respond(twice,.2),'steal')
 assert.equal(respond(three,.349),2)
 assert.equal(respond(three,.35),'steal')
 assert.equal(respond(three,.1,0),1)
 assert.equal(respond([...three,1,0,2,0],.1),'steal')
 assert.equal(respond([...three,0],.1),'steal')
 assert.equal(respond(three,.1,1,3),'steal')
 assert.equal(respond(three,.25,1,5),'steal')
}
let m
function setup(id,loss=0){
 m=free(id)
 return resetRound(m,[loss,0],loss?1:null).s
}
const turn=(a,b,s=[4,2,4,2],chance=0)=>play(m,s,[a,b],()=>chance)
const ok=(key,c=5,f=5)=>status(m[1],key,c,f).ok
assert.deepEqual(setup(1),[4,0,4,0])
assert(!ok('surprise',0,0))
assert.equal(turn(0,'surprise',[4,1,4,0]).x,1)
assert(!ok('surprise'))
assert.equal(resetRound(m,[1,0],1).s[3],1)
assert(ok('surprise'))
setup(2)
assert.equal(turn(1,2).s[3],1)
assert(!ok('pierce'))
turn(1,2)
assert(!ok('pierce',0))
assert.deepEqual(turn(1,'pierce').s,[3,1,4,2])
assert(!ok('pierce'))
setup(3)
assert(!ok('counter',1))
assert.deepEqual(turn(4,'counter',[4,5,4,2]).s,[1,0,4,0])
assert.deepEqual(turn(2,'counter').s,[4,1,3,0])
assert.equal(turn(2,1).s[3],2)
assert.deepEqual(turn(4,1,[4,4,4,2]).s,[4,0,2,3])
assert.equal(turn(4,0,[4,4,4,2]).y,4)
setup(4)
assert(!ok('gamble',1,0)&&!ok('gamble',0))
assert.equal(turn(0,'gamble').s[3],4)
resetRound(m,[0,1],0)
assert(!ok('gamble'))
setup(4)
assert.deepEqual(turn(2,'gamble').s,[4,1,1,1])
setup(4,1)
assert.deepEqual(turn(2,'gamble').s,[4,1,1,4])
assert.equal(turn(0,0).s[3],4)
assert.equal(turn(0,0,undefined,.5).s[3],3)
assert.equal(turn(2,0).s[3],0)
assert.equal(turn(2,0,undefined,.5).s[3],1)
setup(4)
assert.equal(turn(0,0).s[3],3)
setup(5)
assert(!ok('smash',2))
assert.throws(()=>turn(0,'smash'))
assert.deepEqual(turn(0,'smash',[4,0,4,3]).s,[1,0,4,0])
assert(!ok('smash'))
assert.equal(turn(1,3).x,1)
assert.equal(turn(1,2).x,0)
assert.equal(turn(4,1,[4,5,3,2]).s[2],1)
assert.equal(turn(2,0,[4,2,1,2]).s[2],0)
setup(5)
assert.equal(turn(4,0,[4,5,4,2]).s[2],0)
for(const [a,b] of [[0,2],[1,0],[2,1],[3,1],[4,1]]){
 setup(6)
 assert.throws(()=>turn(0,'analyze'))
 for(let i=10;i>0;i--){
  if(i===5)resetRound(m,[1,0])
  assert.equal(status(m[1],'analyze',5,5).cooldown,i)
  assert(!ok('analyze'))
  turn(1,1)
 }
 assert(!ok('analyze',0))
 assert.equal(turn(a,'analyze',[4,5,4,1]).actions[1],b)
 for(let i=0;i<9;i++){assert(!ok('analyze'));turn(1,1)}
 assert(ok('analyze'))
}
setup(6)
assert.equal(turn(2,1,[4,2,3,2]).s[2],3)
assert.equal(turn(2,1,[4,2,3,2]).s[2],4)
assert.equal(turn(0,2).x,2)
assert.equal(turn(0,2).x,1)
assert.equal(turn(0,2,[2,2,4,2]).x,2)
assert.equal(setup(7)[2],4)
assert(!ok('steal',0))
assert(!ok('steal',1,0))
assert.deepEqual(turn(0,'steal').s,[4,1,4,3])
assert.deepEqual(turn(2,'steal').s,[4,1,4,2])
assert.deepEqual(turn(2,'steal').s,[4,1,3,1])
assert.equal(resetRound(m,[1,0],1).s[2],7)
assert.equal(resetRound(m,[1,1],0).s[2],7)
for(const mode of ['通常モード','tutorial'])assert.equal(createMatch(mode,7,true),null)
assert.equal(createMatch('free',7,false),null)
assert.equal(createMatch('ローグライトモード',7,false)[0].ids.size,0)
assert(createMatch('ローグライトモード',7,false,['iron'])[0].ids.has('iron'))
setup(4);turn(0,'gamble');setup(4);assert(ok('gamble'))
// Multiple learned skills share a match but retain independent limits.
m=createMatch('ローグライトモード',1,false,['grit','denial','surprise','smash','siege','iron'])
resetRound(m,[0,0])
assert.equal(turn(0,3,[1,3,4,2]).x,0)
assert.equal(turn(0,3,[1,3,4,2]).s[0],1)
assert.equal(turn(0,3,[1,3,4,2]).s[0],0)
turn(1,2)
assert.deepEqual(turn(1,2,[2,1,4,1]).s,[3,2,4,0])
assert.equal(turn('smash',0,[2,3,4,0]).y,4)
assert.equal(turn('surprise',0,[2,0,4,1]).y,1)
assert.throws(()=>turn('surprise',0))
setup(0)
assert.deepEqual(turn(0,0,[4,9,4,10]).s,[4,9,4,10])
assert.deepEqual(turn(0,2,[4,7,4,1]).s,[3,6,4,0])
setup(4)
assert.deepEqual(turn(0,0,[4,5,4,5]).s,[4,5,4,5])
assert.deepEqual(turn(0,0,[4,5,4,5]).s,[4,5,4,6])
assert.deepEqual(turn(0,0,[4,5,4,10]).s,[4,5,4,10])
setup(0)
assert.deepEqual(turn(4,4,[4,10,4,8]).s,[4,0,2,0])
for(let c=0;c<=5;c++)for(let f=0;f<=5;f++)for(const a of legal(c))for(const b of legal(f)){
 const state=[4,c,4,f]
 setup(0)
 const expected=resolve(state,a,b).s
 assert.deepEqual(turn(a,b,state).s,expected)
 for(let id=1;id<=7;id++)assert.deepEqual(choose(id,state,0,[],rngSeed(9)),ai(id,state,0,[],rngSeed(9)))
}
console.log('PASS abilities, mode gates, base commands and AI')
function battle(id,rng,counts,opponent){
 const game=free(id),wins=[0,0],ha=[],hb=[]
 let loser,turns=0
 while(!wins.includes(2)){
  let {s,events}=resetRound(game,wins,loser)
  counts.events+=events.length
  for(let t=1;t<=100;t++){
   // Replay the original opponent policy on the closest supported HP and charge.
   const view=[s[0],Math.min(5,s[1]),Math.min(4,s[2]),Math.min(5,s[3])]
   const a=ai(opponent,view,wins[1],ha,rng).a
   const b=choose(id,flip(s),wins[0],hb,rng,game[1]).a
   const r=play(game,s,[a,b],rng)
   if(typeof b==='string')counts.active++
   counts.events+=r.events.length
   record(ha,flip(s),r.actions[1]);record(hb,s,a)
   s=r.s;turns++
   assert(s[1]>=0&&s[3]>=0&&s[1]<=10&&s[3]<=10)
   if(end(s)!==null){loser=s[0]===0?0:1;wins[1-loser]++;break}
   if(t===100)return {winner:-1,turns}
  }
 }
 return {winner:wins.indexOf(2),turns}
}
for(let id=1;id<kits.length;id++)for(const enabled of [false,true]){
 const counts={active:0,events:0}
 let wins=0,total=0,draws=0
 for(let n=1;n<=350;n++){
  const rng=rngSeed(n*7919)
  const opponent=1+n%7
  const r=enabled?battle(id,rng,counts,opponent):simulateOne(opponent,id,rng)
  wins+=Number(r.winner===1);draws+=Number(r.winner===-1);total+=r.turns
 }
 console.log(id,enabled,wins,draws,(total/350).toFixed(2),counts.active,counts.events)
}
