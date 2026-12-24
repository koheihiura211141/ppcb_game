import assert from 'node:assert/strict'
import {trackMatch,trophyStore,trophies,grades} from '../js/trophies.js'
import {readFile} from 'node:fs/promises'
globalThis.fetch=async url=>({json:async()=>JSON.parse(await readFile(url,'utf8'))})
const {createMatch,resetRound,play}=await import('../js/ability-match.js')
const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v},'panpan-settings':'old'}
const store=trophyStore(storage)
assert.equal(store.earned.size,0)
assert.deepEqual(grades.map((_,g)=>trophies.filter(t=>t.grade===g).length),[13,10,6,1])
const rogue={mode:'ローグライトモード',owned:[null,'rewind',null]}
function battle(enemy,options={},save=store){
 const t=trackMatch(save,{enemy,abilitiesEnabled:true,...options})
 const act=(a,b=0,y=0,x=0,h=4,e=4)=>t.turn([h,0,e,0],[a,b],{s:[h-x,0,Math.max(0,e-y),0],x,y},4)
 const win=()=>{t.round(1,[1,0],0);t.reset();t.round(1,[2,0],0)}
 const ids=()=>t.drain().map(t=>t.id)
 return {...t,act,win,ids}
}
const repeat=(n,f)=>{for(let i=0;i<n;i++)f()}
let t=battle(2,{full:true,run:rogue})
repeat(5,()=>t.act(1,2))
repeat(3,()=>t.act(2,0,1))
t.win()
assert.deepEqual(t.ids(),[1,2,17,20,3,10,6,7])
t.win()
assert.deepEqual(t.ids(),[])
t=battle(1,{run:rogue})
t.act(2,0,1);t.act(3,0,2);t.act(0,4,0,3);t.act(4,0,8)
t.win()
assert.deepEqual(t.ids(),[4,5,19,8,9])
t=battle(3,{run:rogue})
repeat(3,()=>t.act(4,4))
t.win()
assert.deepEqual(t.ids(),[21,11])
t=battle(4,{run:rogue})
repeat(5,()=>t.act(2,0,1))
t.win()
assert.deepEqual(t.ids(),[22,12])
t=battle(5,{run:rogue})
t.act(3,0,2);t.win()
assert.deepEqual(t.ids(),[23,13])
t=battle(6,{run:rogue})
repeat(4,()=>t.act(2,1))
t.win()
assert.deepEqual(t.ids(),[14,24])
t=battle(7,{run:rogue,last:true})
t.win()
assert.deepEqual(t.ids(),[15,25,27,28])
t=battle(7,{run:{mode:'通常モード'},last:true})
t.win()
assert.deepEqual(t.ids(),[26])
t=battle(1)
function skill(id,b){
 const m=createMatch('free',1,true,[id])
 resetRound(m,[0,0])
 const old=[4,5,4,5],commands=[id,b]
 t.turn(old,commands,play(m,old,commands),4)
}
skill('roll',0)
assert.deepEqual(t.ids(),[16])
skill('roll',3)
assert.deepEqual(t.ids(),[18])
assert.equal(store.earned.size,28)
t.round(-1,[0,2],1)
assert.deepEqual(t.ids(),[29,30])
assert.deepEqual(trophyStore(storage).earned,store.earned)
assert.equal(storage['panpan-settings'],'old')
const fresh=()=>trophyStore({getItem(){},setItem(){}})
for(const [mode,free,expected] of [['通常モード',false,false],['free',false,false],['free',true,true],[rogue.mode,false,true]]){
 for(let enemy=1;enemy<=7;enemy++){
  t=battle(enemy,{abilitiesEnabled:!!createMatch(mode,enemy,free)},fresh())
  if(enemy===1){t.act(2,0,1);t.act(3,0,1)}
  if([1,3].includes(enemy))repeat(3,()=>t.act(4,0,4))
  if([2,4,5].includes(enemy))repeat(5,()=>t.act(enemy===5?3:2,0,1))
  repeat(4,()=>t.act(2,1))
  t.win()
  assert.deepEqual(t.ids().filter(id=>id>=9&&id<=15),expected?[enemy+8]:[],mode+' '+free+' '+enemy)
 }
}
t=battle(3,{},fresh())
repeat(2,()=>{
 t.reset()
 repeat(4,()=>t.act(1,2))
 repeat(2,()=>t.act(4,4))
 repeat(2,()=>t.act(2,0,1))
})
t.round(-1,[0,2],2)
assert.deepEqual(t.ids(),[])
t=battle(2,{run:{...rogue,acquiredReward:true},last:true},fresh())
t.act(3,1);t.act(2,0,1);t.act(0,2,0,1)
t.win()
assert.deepEqual(t.ids(),[1,20,27])
t=battle(5,{},fresh())
t.act(3,0,2);t.act(2,0,1);t.win()
assert(!t.ids().includes(13))
console.log('PASS 30 trophies, exclusions, ordering, reset, active prevention and persistence')
