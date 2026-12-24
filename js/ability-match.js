import {abilities,kits} from './abilities.js'
import {cost,damage,rules} from './battle-engine.js'

function abilityEvent(side,id,message){
 return {side,id,message}
}

export function createMatch(mode,id,free=false,owned=[]){
 if(mode!=='ローグライトモード' && !(mode==='free' && free))return null
 return [owned,kits[id]].map(ids=>({ids:new Set(ids),cool:abilities.analyze.cooldown,matchUses:{}}))
}

export function resetRound(match,score,loser){
 const events=[]
 const s=match.flatMap((p,i)=>{
  const wall=p.ids.has('wall')&&score[1-i]?7:rules.initialHP
  const max=wall+Number(p.ids.has('health'))
  const charge=p.ids.has('pride')&&loser===i?1:0
  Object.assign(p,{max,deciding:score[1-i]===rules.roundsToWin-1,guards:0,blocked:0,
   uses:{},sealed:false,locked:0,free:0,blood:0,wounded:false,dealt:false,heavy:false,ready:false,used:new Set(),turn:1})
  if(p.ids.has('health'))events.push(abilityEvent(i,'health','最大HP＋1'))
  if(p.deciding&&p.ids.has('last'))events.push(abilityEvent(i,'last','消費−1・回数＋1'))
  if(wall===7)events.push(abilityEvent(i,'wall','HP7'))
  if(charge)events.push(abilityEvent(i,'pride','チャージ＋1'))
  return [max,charge]
 })
 return {s,events}
}

const enabled=(p,id)=>!p.sealed&&p.ids.has(id)
export function basic(p,a,c){
 const heavy=a===3&&!p.heavy&&enabled(p,'economy')
 const minimum=enabled(p,'quick')?3:rules.specialMinimum
 const pay=p.free&&(a===2||a===3)?0:heavy?1:cost(a,c)
 return {pay,minimum,ok:a===0?!p.locked:a===4?c>=minimum:[1,2,3].includes(a)&&c>=pay}
}

export function status(p,id,c,f,h,e){
 const d=abilities[id]
 if(!p.ids.has(id)||d?.cost==null)return null
 const bonus=Number(p.deciding&&enabled(p,'last'))
 const pay=Math.max(0,d.cost-bonus)
 const left=d.roundLimit?Math.max(0,d.roundLimit+bonus-(p.uses[id]||0)):
  d.matchLimit?d.matchLimit-(p.matchUses[id]||0):id==='pierce'?Math.floor(p.blocked/2):Infinity
 const cooldown=d.cooldown?p.cool:0
 const ok=!p.sealed&&left>0&&!cooldown&&c>=pay&&(!d.condition||d.condition(h,e,c,f))
 const label=[ok?'使用可':'使用不可','消費 '+pay,'残り '+(isFinite(left)?left+'回':'制限なし'),'待ち '+cooldown+'ターン']
 if(id==='pierce')label.push('防がれた回数 '+p.blocked)
 return {ok,pay,left,cooldown,label:label.join(' ／ ')}
}

export function play(match,s,commands,rng=Math.random){
 const events=[]
 const sides=match.map((p,i)=>{
  const [hp,c]=s.slice(i*2),cmd=commands[i],skill=typeof cmd==='string'?cmd:null
  const choice=skill?status(p,skill,c,s[3-i*2],hp,s[2-i*2]):basic(p,cmd,c)
  if(!choice?.ok)throw Error('使用できないコマンド')
  return {p,hp,c,skill,hooks:abilities[skill]?.hooks,pay:choice.pay,a:skill?abilities[skill].action:cmd,has:id=>enabled(p,id),
   emit:(id,msg)=>events.push(abilityEvent(i,id,msg))}
 })
 const each=fn=>sides.forEach((u,i)=>fn(u,sides[1-i],i))
 const original=sides.map(u=>u.a)
 each((u,v,i)=>{
  const {skill,p}=u
  if(skill==='analyze'){
   const other=original[1-i]
   u.a=other===0?2:other>=2?1:0
   p.cool=abilities[skill].cooldown
  }
  if(skill==='pierce')p.blocked-=2
  if(skill){
   p.uses[skill]=(p.uses[skill]||0)+1
   if(abilities[skill].matchLimit)p.matchUses[skill]=1
  }
  if(u.a===3){
   if(!skill&&!p.free&&!p.heavy&&u.has('economy'))u.emit('economy','消費1')
   p.heavy=true
  }
  if(u.a===4&&u.c<rules.specialMinimum)u.emit('quick','チャージ3で必殺技')
  u.power=u.hooks?.power?.(u,v)??cost(u.a,u.c)
  u.next=u.c-u.pay
  u.sacrifice=u.hooks?.hpCost??0
 })
 each((u,v)=>{
  if(u.skill==='disarm'&&[2,3].includes(v.a)){
   v.power=0;v.next-=2;u.disarmed=true
  }
 })
 const [l,r]=sides
 const clash=l.power>0&&l.power===r.power
 const hits=damage(l.a,r.a,l.power,r.power)
 each((u,v,i)=>{
  u.hit=hits[i]
  if(v.skill==='seal'&&u.a===0){
   u.p.sealed=true
   u.hit=1
  }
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
  if(v.hit&&!u.p.sealed){
   for(const id of u.p.ids){
    const bonus=abilities[id].hooks.bonus?.(u,v)
    if(bonus){v.hit+=bonus;u.emit(id,'ダメージ＋'+bonus)}
   }
  }
  if(u.p.ready){
   u.p.ready=false
   if(v.a===0){v.hit++;u.emit('siege','ダメージ＋1')}
  }
 })
 // Commit prevention before checking lethal damage or rewarding a hit.
 each((u,v)=>{
  const {p,has,emit}=u
  u.hooks?.prevent?.(u,v)
  u.prevented=!!(u.disarmed||u.skill==='counter'&&v.a===4||
   u.reduced&&!u.hit||u.skill&&u.block&&!u.hit)
  u.retaliated=u.skill==='retaliate'&&u.block&&!u.hit
  if(u.hit&&has('denial')&&!p.used.has('denial')){
   emit('denial',u.hit+'ダメージ無効');u.hit=0;p.used.add('denial')
  }
  if(u.block&&u.hit){
   if(v.a===3&&v.has('ruthless'))v.emit('ruthless','ガード貫通 1ダメージ')
   if(v.a===4&&has('trench'))emit('trench','合計2軽減')
  }
  if(u.hit){
   if(!v.p.dealt&&!v.p.wounded&&v.has('first')){
    u.hit++;v.emit('first','ダメージ＋1')
   }
   v.p.dealt=true
  }
  u.remaining=Math.max(0,u.hp-u.sacrifice-u.hit)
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
  p.wounded ||= u.hit>0
  if(!p.sealed)for(const id of p.ids){
   const d=abilities[id]
   if(d.type==='passive'||id===skill)d.hooks.recover?.(u,v)
  }
  u.next+=u.hooks?.charge?.(u,v)??0
  if(u.a===4&&has('save'))gain('save',1)
  if(clash&&has('clash'))gain('clash',1)
  if(u.a===0){
   u.interrupted=!!(v.power||v.skill==='steal'||v.skill==='halt')
   if(v.skill==='steal')u.next--
   else if(v.skill!=='halt'){
    if(v.power)u.next-=rules.chargeHitPenalty
    else if(u.next<rules.maxCharge)u.next++
   }
   if(has('miracle')&&p.turn>1&&(v.a===0||v.power)&&rng()<.5){
    u.next=Math.max(0,Math.min(rules.abilityMaxCharge,u.next));gain('miracle',v.power?-1:1)
   }
  }
  if(u.a===2&&v.hit&&u.pay&&has('rush')&&(p.uses.rush||0)<abilities.rush.roundLimit){
   p.uses.rush=(p.uses.rush||0)+1
   gain('rush',u.pay)
  }
  if(u.block&&p.guards%2===0&&has('iron'))gain('iron',1)
  if(skill==='gamble'&&!v.power)u.next+=3
  if(skill==='steal')u.next+=v.a===0?1:u.hit?-1:0
  u.next=Math.max(0,Math.min(rules.abilityMaxCharge,u.next))
  if(has('justice')&&p.deciding&&u.hp>1&&u.remaining===1)gain('justice',3)
  if(v.skill==='feint'&&u.a===1)u.next=Math.max(0,u.next-1)
 })
 // Copy settled charge after both sides resolve gains and penalties.
 each((u,v)=>{
  const {skill,p,emit}=u
  if(skill==='equal'&&v.a===0)u.next=v.next
  if(skill){
   const details={
    aid:[!u.hit,'HP＋'+(u.healed||0)],feint:[v.a===1,v.a===1?'相手チャージ−1':''],
    roll:[!!v.power,u.reduced+'軽減'],halt:[v.a===0,v.a===0?'チャージ阻止・次ターン禁止':''],
    convert:[!v.power,'HP−1'],disarm:[u.disarmed,u.disarmed?'攻撃無効・相手チャージ−2':''],
    equal:[v.a===0,''],retaliate:[u.retaliated,u.retaliated?'次の3ターン攻撃消費0':''],
    seal:[v.a===0,v.a===0?v.hit+'ダメージ・ラウンド終了まで封印':'']
   }
   const success=skill==='analyze'||(skill==='counter'?v.a===4:skill==='gamble'?!v.power:skill==='steal'?v.a===0:v.hit>0)
   const info=skill==='steal'?(success?'相手のチャージ失敗・−1':u.hit?'被弾 −1':''):
    skill==='gamble'?(success?'チャージ＋3':'被ダメージ＋2'):
    skill==='analyze'?['チャージ','ガード','通常攻撃'][u.a]:
    (skill==='pierce'&&v.a===1?'ガード貫通・相手チャージ−1 ':'')+v.hit+'ダメージ'
   const [done,result]=details[skill]??[success,(skill==='reckless'?'HP−1・':'')+info]
   emit(skill,(done?'成功 ':'失敗 ')+result+'（CHG '+u.c+'→'+u.next+'）')
  }
  p.free=u.retaliated?3:Math.max(0,p.free-1)
  p.locked=Number(v.skill==='halt'&&u.a===0)
  p.turn++;p.cool=Math.max(0,p.cool-1)
 })
 return {s:sides.flatMap(u=>[u.remaining,u.next]),x:l.hit,y:r.hit,clash,actions:[l.a,r.a],events,
  guarded:sides.map(u=>u.block),interrupted:!!r.interrupted,prevented:l.prevented}
}
