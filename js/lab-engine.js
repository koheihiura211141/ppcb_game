import {rules,resolve,end,flip} from './battle-engine.js'
import {choose} from './ability-ai.js'
import {createMatch,resetRound,play} from './ability-match.js'
import {kits,abilities,abilityInfo} from './abilities.js'
import {award} from './round-manager.js'
import {record,rngSeed} from './ai-engine.js'

export const roster=kits.map(k=>k.length?abilityInfo(k[0]).source:'')
export const ids=roster.map((_,i)=>i).slice(1)
export const ratio=(n,d)=>d?n/d:null
const pair=fn=>[fn(),fn()]
function player(){
 return {wins:0,losses:0,maxStreak:0,streak:0,commands:{},skills:{}}
}
export function summary(){
 return {games:0,draws:0,capped:0,turns:0,rounds:0,actions:0,byRound:[],players:pair(player)}
}
export function step(match,state,commands,rng){
 return match?play(match,state,commands,rng):resolve(state,...commands)
}
function tally(stats,old,commands,result){
 stats.actions++
 stats.players.forEach((p,i)=>{
  const cmd=commands[i],other=1-i
  const row=p.commands[cmd]??={uses:0,damage:0,success:0}
  row.uses++
  row.damage+=i?result.x:result.y
  if(cmd===0&&result.s[i*2+1]>old[i*2+1])row.success++
  if(cmd===1&&(result.actions??commands)[other]>=2&&!(i?result.y:result.x))row.success++
 })
}
function events(stats,list){
 for(const {side,id,message} of list){
  const entry=stats.players[side].skills[id]??={uses:0,success:0}
  entry.uses++
  if(abilities[id].type==='passive'||message.startsWith('成功'))entry.success++
 }
}
export function simulate(stats,{characters,loadouts,limit},rng,script){
 const match=loadouts?createMatch('free',characters[1],true,loadouts[0]):null
 if(match)match[1].ids=new Set(loadouts[1])
 const histories=pair(()=>[])
 let score=[0,0],turns=0,round=0,loser,winner=-1
 outer:while(turns<limit){
  const initial=match?resetRound(match,score,loser):{s:[rules.initialHP,rules.initialCharge,rules.initialHP,rules.initialCharge],events:[]}
  events(stats,initial.events)
  let s=initial.s
  while(turns<limit){
   const views=[s,flip(s)]
   const commands=script?script(turns,s):characters.map((id,i)=>
    choose(id,views[i],score[1-i],histories[i],rng,match?.[i],null).a)
   const result=step(match,s,commands,rng)
   for(let i=0;i<2;i++)record(histories[1-i],views[i],(result.actions??commands)[i])
   tally(stats,s,commands,result)
   if(match)events(stats,result.events)
   turns++
   s=result.s
   const outcome=end(s)
   if(outcome===null)continue
   const row=stats.byRound[round]??={wins:[0,0],draws:0}
   if(!outcome){row.draws++;loser=null;break}
   loser=outcome===1?1:0
   row.wins[1-loser]++
   round++
   const next=award(score,outcome)
   score=next.score
   if(next.finished){winner=1-loser;break outer}
   break
  }
 }
 stats.games++
 if(winner<0)stats.capped++
 else {stats.turns+=turns;stats.rounds+=round}
 stats.players.forEach((p,i)=>{
  if(i===winner){p.wins++;p.maxStreak=Math.max(p.maxStreak,++p.streak)}
  else {p.streak=0;if(winner>=0)p.losses++}
 })
 return {score,winner,turns}
}
export function finish(stats){
 const n=stats.games-stats.capped
 stats.meanTurns=ratio(stats.turns,n-stats.draws)
 stats.meanRounds=ratio(stats.rounds,n)
 for(const row of stats.byRound)row.rates=row.wins.map(w=>ratio(w,row.wins[0]+row.wins[1]+row.draws))
 for(const p of stats.players){
  p.winRate=ratio(p.wins,n)
  for(const [cmd,r] of Object.entries(p.commands)){
   r.rate=ratio(r.uses,stats.actions)
   r.meanDamage=ratio(r.damage,r.uses)
   if(cmd==='0'||cmd==='1')r.successRate=ratio(r.success,r.uses)
  }
  for(const r of Object.values(p.skills))r.successRate=ratio(r.success,r.uses)
 }
 return stats
}
export function average(rows,id){
 const rates=rows.flatMap(r=>r.characters.map((c,i)=>c===id?r.players[i].winRate:null)).filter(v=>v!==null)
 return ratio(rates.reduce((a,b)=>a+b,0),rates.length)
}
export function run(options,progress){
 const {grid,characters,count,seed,enabled,loadouts}=options
 const pairs=grid?ids.flatMap(a=>ids.map(b=>[a,b])):[characters]
 const rows=pairs.map((characters,k)=>{
  const setup={characters,limit:options.limit,loadouts:enabled?(grid?characters.map(id=>kits[id]):loadouts):null}
  const stats=summary()
  for(let j=0;j<count;j++){
   simulate(stats,setup,rngSeed((seed+Math.imul(j,0x9e3779b9))>>>0))
   if(j%32===0||j===count-1)progress(k*count+j+1)
  }
  return {...setup,...finish(stats)}
 })
 return {rows,averages:grid?ids.map(id=>average(rows,id)):null}
}
