import {abilities,kits} from './abilities.js'
import {cost,legal,damage,rules} from './battle-engine.js'

function abilityEvent(side,id,message){
 return {side,id,message}
}

export function createMatch(mode,id,free=false,owned=[]){
 if(mode!=='ローグライトモード' && !(mode==='free' && free))return null
 return [owned,kits[id]].map(ids=>({ids:new Set(ids),cool:10,gambled:false}))
}

export function resetRound(match,score,loser){
 const events=[]
 const s=match.flatMap((p,i)=>{
  const max=p.ids.has('wall')&&score[1-i]?7:rules.initialHP
  const charge=p.ids.has('pride')&&loser===i?1:0
  Object.assign(p,{max,deciding:score[1-i]===rules.roundsToWin-1,guards:0,blocked:0,
   ready:false,used:new Set(),turn:1})
  if(max===7)events.push(abilityEvent(i,'wall','HP7'))
  if(charge)events.push(abilityEvent(i,'pride','チャージ＋1'))
  return [max,charge]
 })
 return {s,events}
}

export function status(p,id,c,f){
 const def=abilities[id]
 if(!p.ids.has(id)||def?.cost==null)return null
 const once=['surprise','smash'].includes(id)
 const left=once?Number(!p.used.has(id)):id==='gamble'?Number(!p.gambled):id==='pierce'?Math.floor(p.blocked/2):Infinity
 const need=['surprise','gamble','steal'].includes(id)
 const cooldown=id==='analyze'?p.cool:0
 const own=Math.max(def.cost,id==='steal'?1:0)
 const ok=left>0&&!cooldown&&c>=own&&(!need||f>0)
 const label=[ok?'使用可':'使用不可','残り '+(isFinite(left)?left+'回':'制限なし'),'待ち '+cooldown+'ターン','自身 '+c+'（必要 '+own+'）']
 if(need)label.push('対戦相手 '+f+'（必要 1）')
 if(id==='pierce')label.push('防がれた回数 '+p.blocked)
 return {ok,label:label.join(' ／ ')}
}

// Non-attacking skills wait without gaining charge or guarding.
const action={surprise:2,pierce:2,smash:3,counter:-1,gamble:-1,steal:-1,analyze:-1}
export function play(match,s,commands,rng=Math.random){
 const events=[]
 const sides=match.map((p,i)=>{
  const [hp,c]=s.slice(i*2),cmd=commands[i],skill=typeof cmd==='string'?cmd:null
  if(!(skill?status(p,skill,c,s[3-i*2])?.ok:legal(c).includes(cmd)))throw Error('使用できないコマンド')
  return {p,hp,c,skill,a:skill?action[skill]:cmd,has:id=>p.ids.has(id),
   emit:(id,msg)=>events.push(abilityEvent(i,id,msg))}
 })
 const each=fn=>sides.forEach((u,i)=>fn(u,sides[1-i],i))
 const original=sides.map(u=>u.a)
 each((u,v,i)=>{
  const {skill,p}=u
  if(skill==='analyze'){
   const other=original[1-i]
   u.a=other===0?2:other>=2?1:0
   p.cool=10
  }
  if(skill==='gamble')p.gambled=true
  if(skill==='pierce')p.blocked-=2
  if(skill)p.used.add(skill)
  u.power=skill==='smash'?3:cost(u.a,u.c)
  u.pay=skill?abilities[skill].cost:u.power
  u.next=u.c-u.pay
 })
 const [l,r]=sides
 const hits=damage(l.a,r.a,l.power,r.power)
 each((u,v,i)=>{
  u.hit=hits[i]
  u.block=u.a===1&&v.power>0&&v.skill!=='pierce'
  if(u.skill==='counter'&&v.a===4)u.hit=0
  if(v.skill==='counter'&&u.a===4)u.hit=3
  if(u.skill==='gamble'&&v.power)u.hit+=2
  if(u.a===1&&v.skill==='pierce'){u.hit=1;u.next--}
  if(u.block){
   if(u.has('iron')||u.has('siege'))u.p.guards++
   if(v.a===2&&v.has('pierce'))v.p.blocked++
   if(v.a===3&&v.has('ruthless')){u.hit=1}
   if(v.a===4&&u.has('trench')){u.hit--}
  }
 })
 each((u,v)=>{
  if(!u.power)return
  if(v.hit&&!v.block&&u.has('mercy')&&v.hp<=v.p.max/2){v.hit++;u.emit('mercy','ダメージ＋1')}
  if(u.p.ready){
   u.p.ready=false
   if(v.a===0){v.hit++;u.emit('siege','ダメージ＋1')}
  }
 })
 // Commit prevention before checking lethal damage or rewarding a hit.
 each((u,v)=>{
  const {p,has,emit}=u
  if(u.hit&&has('denial')&&!p.used.has('denial')){
   emit('denial',u.hit+'ダメージ無効');u.hit=0;p.used.add('denial')
  }
  if(u.block&&u.hit){
   if(v.a===3&&v.has('ruthless'))v.emit('ruthless','ガード貫通 1ダメージ')
   if(v.a===4&&has('trench'))emit('trench','合計2軽減')
  }
  u.remaining=Math.max(0,u.hp-u.hit)
  if(!u.remaining&&u.hit<5&&has('grit')&&!p.used.has('grit')){
   u.remaining=1;p.used.add('grit');emit('grit','HP1で耐えた')
  }
  if(u.block&&p.guards%2===0&&has('siege')){
   const before=u.remaining
   if(before)u.remaining=Math.min(p.max,before+1)
   p.ready=true;emit('siege','HP＋'+(u.remaining-before)+'・次の攻撃を強化')
  }
 })
 each((u,v)=>{
  const {p,skill,has,emit}=u
  const gain=(id,n)=>{
   const after=Math.min(rules.abilityMaxCharge,Math.max(0,u.next+n))
   if(after!==u.next)emit(id,'チャージ'+(n>0?'＋':'')+(after-u.next))
   u.next=after
  }
  if(u.a===0){
   if(v.skill==='steal')u.next--
   else u.next+=v.power?-rules.chargeHitPenalty:1
   if(has('miracle')&&p.turn>1&&(v.a===0||v.power)&&rng()<.5){
    u.next=Math.max(0,Math.min(rules.abilityMaxCharge,u.next));gain('miracle',v.power?-1:1)
   }
  }
  if(u.a===2&&v.hit&&u.pay&&has('rush'))gain('rush',u.pay)
  if(u.block&&p.guards%2===0&&has('iron'))gain('iron',1)
  if(skill==='gamble'&&!v.power)u.next+=3
  if(skill==='steal')u.next+=v.a===0?1:u.hit?-1:0
  u.next=Math.max(0,Math.min(rules.abilityMaxCharge,u.next))
  if(has('justice')&&p.deciding&&u.hp>1&&u.remaining===1)gain('justice',3)
  if(skill){
   const success=skill==='analyze'||(skill==='counter'?v.a===4:skill==='gamble'?!v.power:skill==='steal'?v.a===0:v.hit>0)
   const info=skill==='steal'?(success?'相手のチャージ失敗・−1':u.hit?'被弾 −1':''):
    skill==='gamble'?(success?'チャージ＋3':'被ダメージ＋2'):
    skill==='analyze'?['チャージ','ガード','通常攻撃'][u.a]:
    (skill==='pierce'&&v.a===1?'ガード貫通・相手チャージ−1 ':'')+v.hit+'ダメージ'
   emit(skill,(success?'成功 ':'失敗 ')+info+'（CHG '+u.c+'→'+u.next+'）')
  }
  p.turn++;p.cool=Math.max(0,p.cool-1)
 })
 return {s:sides.flatMap(u=>[u.remaining,u.next]),x:l.hit,y:r.hit,actions:[l.a,r.a],events}
}