import {rules} from './battle-engine.js'
import {ai} from './ai-engine.js'
import {status} from './ability-match.js'

// Both ability modes use the same public state before the player chooses.
export function chooseOpponent(id,s,lost,hist,rng,match){
 return choose(id,s,lost,hist,rng,match?.[1],match?.[0])
}

export function choose(id,s,lost,hist,rng,p,hero){
 if(!p)return ai(id,s,lost,hist,rng)
 const [h,c,e,f]=s
 // The original policy table only covers HP 1..4 and charge 0..5.
 const base=ai(id,[Math.min(h,4),Math.min(c,rules.maxCharge),Math.min(e,4),Math.min(f,rules.maxCharge)],lost,hist,rng)
 const recent=hist.slice(-10)
 const rate=test=>(1+recent.filter(r=>test(r.a)).length)/(4+recent.length)
 const attack=rate(a=>a>=2),guard=rate(a=>a===1),charge=rate(a=>a===0)
 const shield=p.ids.has('denial')&&!p.used.has('denial')
 const safe=shield||h>4
 const stubborn=p.ids.has('grit')&&!p.used.has('grit')&&f<5
 const bonus=Number(p.ids.has('mercy')&&e<=2)
 if(c>=4&&c-1+bonus>=e&&f<c&&id>=4)return {a:4}
 if(id===7&&f>0&&p.turn>=6){
  // Count completed pairs before the latest charge, within this round only.
  const last=hist.slice(-Math.min(7,p.turn-1))
  if(last.at(-1)?.a===0){
   let pairs=0
   for(let i=last.length-3;i>=0&&last[i].a===0&&last[i+1].a===2;i-=2)pairs++
   if(pairs>=2&&rng()<(pairs===2 ? .2 : .35)){
    // Occasionally keep the charge for a finisher instead of trading attacks.
    if(!c||rng()<.1)return {a:1}
    return {a:2}
   }
  }
 }
 if(hero&&id===4&&p.deciding&&c&&p.turn>=3&&hist.at(-1)?.a===0&&hist.at(-2)?.a===0&&rng()<.8){
  return {a:2,interruptCharge:true}
 }
 if(hero&&id===5&&p.deciding&&((!p.locked&&c<rules.abilityMaxCharge)||c>=4)){
  const last=hist.slice(Math.max(0,hist.length-Math.min(4,p.turn-1)))
  const guards=last.filter(r=>r.a===1).length
  if(guards>=2&&rng()<guards*.22)return {a:c>=4?4:0,aimSpecial:true}
 }
 const chances={
  surprise : 0.24,
  pierce : 0.45+.55*guard,
  counter:f>=4 ? 0.32+.12*(f-4)+(h<=f-2 ? 0.21:0)+(e<=3 ? 0.15:0):0,
  gamble:c<=3&&h>f ? 0.55*(1-attack)*(4-c)/3:0,
  smash:e<=3||!f||stubborn ? 0.73 : 0.32,
  analyze:h<=2||e<=2||f>=4||p.ready ? 0.68 : 0.08,
  steal:f<4&&(charge>=.3||f===1&&attack<.4)?Math.min(.86,charge+(safe ? 0.23 : 0.04)):0
 }
 for(const skill of p.ids){
  if(status(p,skill,c,f)?.ok&&rng()<chances[skill])return {a:skill}
 }
 if(p.ids.has('rush')&&c&&(!f||e===1)&&rng()<.7)return {a:2}
 if(p.ids.has('iron')&&f&&(p.guards%2||f>=4&&h>f-2)&&rng()<.35)return {a:1}
 if(p.ids.has('ruthless')&&c>=2&&(e===1||stubborn)&&rng()<.5)return {a:3}
 if(c&&(p.ready||bonus)&&(!f||charge>.4)&&rng()<.8)return {a:e<=1+bonus+Number(p.ready)||c===1?2:3}
 if(safe&&base.a===1&&c<rules.abilityMaxCharge&&rng()<.75)return {a:0}
 return base
}
