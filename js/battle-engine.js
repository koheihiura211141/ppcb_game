export const rules=await fetch(new URL('../data/battle-rules.json',import.meta.url)).then(r=>r.json());
// Older cached rule files predate the separate charge limit for ability battles.
rules.abilityMaxCharge ??= 10;
export const legal=c=>[0,1,...(c>=rules.attackCost?[2]:[]),...(c>=rules.heavyCost?[3]:[]),...(c>=rules.specialMinimum?[4]:[])];
export const cost=(a,c)=>a===4?c:a===3?rules.heavyCost:a===2?rules.attackCost:0;
export function resolve(s,a,b){let [h,c,e,f]=s;if(![h,e].every(x=>Number.isInteger(x)&&x>0&&x<=rules.initialHP)||![c,f].every(x=>Number.isInteger(x)&&x>=0&&x<=rules.maxCharge)||!legal(c).includes(a)||!legal(f).includes(b))throw Error('illegal state or action');const p=cost(a,c),q=cost(b,f),[x,y]=damage(a,b,p,q);return {s:[Math.max(0,h-x),a===0?Math.max(0,Math.min(rules.maxCharge,c+(x?-rules.chargeHitPenalty:1))):c-p,Math.max(0,e-y),b===0?Math.max(0,Math.min(rules.maxCharge,f+(y?-rules.chargeHitPenalty:1))):f-q],x,y};}
export const flip=s=>[s[2],s[3],s[0],s[1]];
export const end=s=>s[0]===0?(s[2]===0?0:-1):s[2]===0?1:null;
export function damage(a,b,p,q){let x=0,y=0;if(p&&q){if(p>q)y=a===4&&b!==4?p:p-q;else if(q>p)x=b===4&&a!==4?q:q-p;}else if(p)y=b===1?(a===4?Math.max(0,p-rules.guardReduction):0):p;else if(q)x=a===1?(b===4?Math.max(0,q-rules.guardReduction):0):q;return [x,y]}
