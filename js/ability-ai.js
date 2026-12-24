import {abilities} from './abilities.js'
import {rules} from './battle-engine.js'
import {ai} from './ai-engine.js'
import {status} from './ability-match.js'

const chrisResponseRate=.2

// Both ability modes use the same public state before the player chooses.
export function chooseOpponent(id,s,lost,hist,rng,match){
 return choose(id,s,lost,hist,rng,match?.[1],match?.[0])
}

export function choose(id,s,lost,hist,rng,p,hero){
 if(!p)return ai(id,s,lost,hist,rng)
 const [h,c,e,f]=s
 // The original policy table only covers HP 1..4 and charge 0..5.
 const tsukiko=hero&&id===4
 const base=ai(id,[Math.min(h,4),Math.min(c,rules.maxCharge),Math.min(e,4),Math.min(f,rules.maxCharge)],tsukiko?0:lost,hist,rng)
 if(p.locked&&base.a===0)base.a=1
 const recent=hist.slice(-10)
 const rate=test=>(1+recent.filter(r=>test(r.a)).length)/(4+recent.length)
 const attack=rate(a=>a>=2),guard=rate(a=>a===1),charge=rate(a=>a===0)
 const shield=p.ids.has('denial')&&!p.used.has('denial')
 const safe=shield||h>4
 const stubborn=p.ids.has('grit')&&!p.used.has('grit')&&f<5
 const bonus=Number(p.ids.has('mercy')&&e<=2)
 const ready=skill=>status(hero,skill,f,c,e,h)?.ok
 const equipped=skill=>!hero.sealed&&hero.ids.has(skill)
 const countered=hero&&id>=6&&(ready('counter')||ready('roll'))
 if(c>=4&&c-1+bonus>=e&&f<c&&id>=4&&!countered)return {a:4}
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
 if(hero){
  const last=hist.slice(Math.max(0,hist.length-Math.min(4,p.turn-1)))
  const guards=last.filter(r=>r.a===1).length
  const canCharge=!p.locked&&c<rules.abilityMaxCharge
  if(id===2&&p.deciding&&guards>=2&&canCharge){
   if(rng()<.4)return {a:0}
   if(base.a===0)base.a=c?2:1
  }
  if(id===3&&p.lostToSpecial&&f>=2&&c&&rng()<.7)return {a:2}
  if(tsukiko){
   if(p.deciding&&c&&last.at(-1)?.a===0&&last.at(-2)?.a===0&&rng()<.8)return {a:2,interruptCharge:true}
   // Replace the original post-loss heavy roll, retaining its charge window.
   if(lost&&c>=2&&c<=4&&base.w[4]!==1&&rng()<.1)return {a:3}
  }
  if(id===5&&p.deciding&&guards>=2&&(canCharge||c>=4)&&rng()<guards*.22)return {a:c>=4?4:0,aimSpecial:true}
  if(id===7){
   const attackAction=c>=2?3:2
   if(c&&equipped('denial')&&!hero.used.has('denial')&&rng()<.75)return {a:2}
   if(c&&(ready('aid')||ready('convert')||ready('gamble')||ready('seal')||ready('halt'))&&rng()<.7)return {a:attackAction}
   if((ready('disarm')||ready('retaliate')||countered)&&canCharge&&rng()<.65)return {a:0}
   if((equipped('quick')&&f===3||equipped('overkill')&&f>=4||ready('smash')||ready('reverse')||
       ready('reckless')||hero.free||equipped('master')&&f>=2)&&!shield&&rng()<.75)return {a:1}
   if(c>=2&&(equipped('iron')||equipped('siege'))&&canCharge&&rng()<.6)return {a:c>=4?4:0}
  }
 }
 if(id===6){
  const canFinish=c>=rules.specialMinimum
  // record() groups Chris's charge into bands 0, 1–3 and 4+.
  const empty=recent.filter(r=>r.band===0)
  const mid=recent.filter(r=>r.band===1)
  const loop=empty.length>=2&&mid.length>=2&&empty.every(r=>r.a===0)&&mid.every(r=>r.a===1)
  const frequentGuard=recent.slice(-5).filter(r=>r.a===1).length>=3
  // Each matching condition gets an independent roll until one succeeds.
  if((canFinish||!p.locked)&&(
   (loop&&rng()<chrisResponseRate)||
   (f>=rules.specialMinimum&&rng()<chrisResponseRate)||
   (frequentGuard&&!canFinish&&rng()<chrisResponseRate)
  ))return {a:canFinish?4:0}
 }
 const activeThreat=hero&&id===6&&[...hero.ids].some(ready)
 const chances={
  surprise : 0.24,
  pierce : 0.45+.55*guard,
  counter:f>=4 ? 0.32+.12*(f-4)+(h<=f-2 ? 0.21:0)+(e<=3 ? 0.15:0):0,
  gamble:c<=3&&h>f ? 0.55*(1-attack)*(4-c)/3:0,
  smash:e<=3||!f||stubborn ? 0.73 : 0.32,
  analyze:activeThreat ? .85 : h<=2||e<=2||f>=4||p.ready ? 0.68 : 0.08,
  steal:f<4&&(charge>=.3||f===1&&attack<.4)?Math.min(.86,charge+(safe ? 0.23 : 0.04)):0
 }
 for(const skill of p.ids){
  if(status(p,skill,c,f,h,e)?.ok&&rng()<(chances[skill]??.2))return {a:skill}
 }
 if(!p.sealed&&p.ids.has('rush')&&(p.uses.rush||0)<abilities.rush.roundLimit&&c&&(!f||e===1)&&rng()<.7)return {a:2}
 if(p.ids.has('iron')&&f&&(p.guards%2||f>=4&&h>f-2)&&rng()<.35)return {a:1}
 if(p.ids.has('ruthless')&&c>=2&&(e===1||stubborn)&&rng()<.5)return {a:3}
 if(c&&(p.ready||bonus)&&(!f||charge>.4)&&rng()<.8)return {a:e<=1+bonus+Number(p.ready)||c===1?2:3}
 if(!p.locked&&safe&&base.a===1&&c<rules.maxCharge&&rng()<.75)return {a:0}
 return base
}
