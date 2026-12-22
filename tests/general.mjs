import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {abilities,kits} from '../js/abilities.js'
import {rewards} from '../js/ability-ui.js'
globalThis.fetch=async url=>({json:async()=>JSON.parse((await readFile(url,'utf8')).trim())})
const {createMatch,resetRound,play,status,basic}=await import('../js/ability-match.js')
let m
function setup(ids,other=[],score=[0,0]){
 m=createMatch('free',0,true,ids)
 m[1].ids=new Set(other)
 return resetRound(m,score).s
}
const turn=(a,b,s=[4,2,4,2])=>play(m,s,[a,b])
const check=(ids,a,b,s,expected)=>{
 setup(ids)
 assert.deepEqual(turn(a,b,s).s,expected,ids.join())
}
check(['aid'],'aid',1,[2,1,4,0],[4,0,4,0])
assert.throws(()=>turn('aid',1))
check(['aid'],'aid',2,[2,1,4,1],[1,0,4,0])
check(['feint'],'feint',1,undefined,[4,2,4,1])
check(['roll'],'roll',4,[4,0,4,4],[3,1,4,0])
check(['quick','save'],4,0,[4,3,4,0],[4,1,1,0])
setup(['overkill','desperate'])
assert.equal(turn(4,0,[1,4,4,0]).y,7)
assert.equal(turn(4,1,[4,4,4,0]).y,3)
setup(['first'])
assert.equal(turn(2,0).y,2)
assert.equal(turn(2,0).y,1)
resetRound(m,[0,0])
turn(0,2)
assert.equal(turn(2,0).y,1)
check(['halt'],'halt',0,undefined,[4,2,4,2])
assert.throws(()=>turn(1,0))
turn(1,1);turn(1,0)
check(['reckless','master'],'reckless',0,undefined,[3,1,1,1])
assert.throws(()=>turn('reckless',1,[1,2,4,2]))
check(['convert'],'convert',1,undefined,[3,4,4,2])
assert.deepEqual(turn('convert',2).s,[2,2,4,1])
assert.throws(()=>turn('convert',1))
check(['disarm'],'disarm',3,[4,1,4,5],[4,0,4,1])
assert.equal(turn('disarm',4,[4,1,4,4]).x,4)
assert.equal(setup(['health','wall'],[],[0,1])[0],8)
check(['master','economy'],3,0,[4,1,4,0],[4,0,1,0])
assert.throws(()=>turn(3,0,[4,1,4,0]))
check(['master','ruthless'],3,1,undefined,[4,0,2,2])
check(['clash'],2,2,undefined,[4,2,4,1])
setup(['reverse'])
assert.throws(()=>turn('reverse',1))
assert.equal(turn('reverse',0,[1,2,4,0]).y,4)
resetRound(m,[1,0])
assert.throws(()=>turn('reverse',0,[1,2,4,0]))
check(['equal'],'equal',0,undefined,[4,3,4,3])
setup(['seal'],['retaliate','denial','grit'])
turn('seal','retaliate',[4,2,4,3])
for(let i=0;i<3;i++){
 assert(!status(m[1],'retaliate',5,5).ok)
 assert(basic(m[1],3,0).ok)
 assert.equal(turn(2,0,[4,1,1,0]).s[2],0)
}
assert(!basic(m[1],3,0).ok)
assert.equal(turn(2,0).y,0)
setup(['retaliate','economy'])
turn('retaliate',2,[4,3,4,1])
assert.equal(turn(3,0,[4,0,4,0]).y,2)
setup(['vampire','rush'])
for(let i=0;i<3;i++)assert.deepEqual(turn(2,0,[2,1,4,0]).s,[i===2?3:2,1,3,0])
setup(['grit','justice'],[],[0,1])
assert.deepEqual(turn(0,3,[2,0,4,2]).s,[1,3,4,0])
setup(['analyze','desperate'])
assert.equal(turn('analyze',0,[1,1,4,0]).y,2)
for(const d of Object.values(abilities).filter(d=>d.type==='active')){
 setup([d.id,'last'],[],[0,1])
 const st=status(m[0],d.id,5,5,2,4)
 assert.equal(st.pay,Math.max(0,d.cost-1))
 if(d.roundLimit)assert.equal(st.left,d.roundLimit+1)
 if(d.matchLimit)assert.equal(st.left,1)
}
setup(['aid','last'],[],[0,1])
turn('aid',1,[2,0,4,0]);turn('aid',1)
assert.throws(()=>turn('aid',1))
for(let i=1;i<=6;i++){
 const pool=rewards(i,i,[])
 assert.equal(new Set(pool).size,4)
 assert(pool.slice(0,2).every(k=>abilities[k].rarity===Math.ceil(i/2)))
 assert(pool.slice(2).every(k=>kits[i].includes(k)))
 assert(!rewards(i,i,pool).some(k=>pool.includes(k)))
}
assert.equal(createMatch('通常モード',1,true,['first']),null)
assert.equal(createMatch('free',1,false,['first']),null)
assert.equal(createMatch('ローグライトモード',1)[0].ids.size,0)
// Both sides can own every general ability, including the same skill.
for(const d of Object.values(abilities).filter(d=>d.rarity)){
 const ids=[d.id]
 const cmd=d.type==='active'?d.id:3
 for(const action of [0,1,2,3,4]){
  setup(ids)
  const left=turn(cmd,action,[2,5,4,5])
  setup([],ids)
  const right=turn(action,cmd,[4,5,2,5])
  assert.deepEqual(left.s,[...right.s.slice(2),...right.s.slice(0,2)],d.id)
  assert.equal(left.x,right.y)
  assert.equal(left.y,right.x)
 }
 setup(ids,ids)
 if(d.id!=='reverse')turn(cmd,cmd,[3,5,3,5])
 if(d.cost>0)assert(!status(m[0],d.id,0,5,2,4).ok)
}
console.log('PASS general abilities, combinations, rewards and resets')
