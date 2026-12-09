import {legal,cost,resolve} from "./battle-engine.js";
const names=['チャージ','ガード','通常攻撃','強攻撃','必殺技'], icons=['⚡','🛡','👊','💥','🌟'], stages=['','初心者型','通常攻撃連打型','ビビリ型','必殺技特化型','強攻撃特化型','堅実・理論型','最強万能型'];
const defaults=await fetch(new URL("../data/ai-config.json",import.meta.url)).then(r=>r.json());
let cfg=JSON.parse(JSON.stringify(defaults)),policy=null;
const flip=s=>[s[2],s[3],s[0],s[1]], key=s=>(((s[0]-1)*6+s[1])*4+s[2]-1)*6+s[3];
const end=s=>s[0]===0?(s[2]===0?0:-1):s[2]===0?1:null;
function norm(w){let t=w.reduce((a,b)=>a+b,0);return t?w.map(v=>v/t):w.map((_,i)=>i===0?1:0)}
function pick(w,rng){let z=rng();for(let i=0;i<w.length;i++){z-=w[i];if(z<0)return i;}return w.findLastIndex(x=>x>0)}
function prior(s){let c=s[1],f=s[3],w=(f===0?[80,20,0,0,0]:f===1?[35,25,40,0,0]:f<4?[25,25,30,20,0]:f===4?[20,20,15,10,35]:[0,15,10,10,65]);if(c===0)w[1]*=.25;return norm(w.map((v,i)=>legal(f).includes(i)?v:0))}
function rowIndex(id,s){let [h,c,e,f]=s;switch(id){case 1:return c===5?0:c===0?1:2;case 2:return c===0?0:c===5?1:2;case 3:return f>0?(c===5?0:c===0?1:2):c===5?3:c===0?5:c===4?6:4;case 4:return c===5?0:c===4?(e<=3&&f<4?1:f===0?2:3):f===0?4:5;case 5:return c===5?0:c>=2?(f>0?1:2):c===1?(f>0?3:4):f>0?5:6;}}
function heuristic(s,t,a){let v=end(t),w=cfg.eval;if(v!==null)return v*w.win;let [h,c,e,f]=s,[j,k,l,m]=t;return w.hit*(e-l)-w.hurt*(h-j)+w.gain*Math.max(0,k-c)-w.spend*Math.max(0,c-k)+w.enemySpend*Math.max(0,f-m)-w.enemyGain*Math.max(0,m-f)+w.reach4*(c<4&&k>=4)+w.reach5*(c<5&&k===5)-w.enemy5*(f<5&&m===5)+([1,2].includes(a)?w.bias:0)}
const states=[];for(let h=1;h<=4;h++)for(let c=0;c<=5;c++)for(let e=1;e<=4;e++)for(let f=0;f<=5;f++)states.push([h,c,e,f]);
const trans=states.map(s=>({a:legal(s[1]),b:legal(s[3]),t:legal(s[1]).map(a=>legal(s[3]).map(b=>{let t=resolve(s,a,b).s;return {v:end(t),k:key(t)}}))}));
function matrix(z,prev){return z.t.map(row=>row.map(t=>t.v===null?prev[t.k]:t.v))}
function solve(M,it){let n=M.length,m=M[0].length,ra=Array(n).fill(0),rb=Array(m).fill(0),sa=Array(n).fill(0),sb=Array(m).fill(0);for(let k=0;k<it;k++){let p=ra.map(x=>Math.max(0,x)),q=rb.map(x=>Math.max(0,x)),u=p.reduce((a,b)=>a+b,0),v=q.reduce((a,b)=>a+b,0);for(let i=0;i<n;i++){p[i]=u?p[i]/u:1/n;sa[i]+=p[i]}for(let j=0;j<m;j++){q[j]=v?q[j]/v:1/m;sb[j]+=q[j]}let x=Array(n).fill(0),y=Array(m).fill(0),val=0;for(let i=0;i<n;i++)for(let j=0;j<m;j++){x[i]+=M[i][j]*q[j];y[j]+=M[i][j]*p[i];val+=p[i]*q[j]*M[i][j]}for(let i=0;i<n;i++)ra[i]+=x[i]-val;for(let j=0;j<m;j++)rb[j]+=val-y[j]}
let p=sa.map(x=>x/it),q=sb.map(x=>x/it),lo=Math.min(...q.map((_,j)=>p.reduce((v,x,i)=>v+x*M[i][j],0))),hi=Math.max(...p.map((_,i)=>q.reduce((v,x,j)=>v+x*M[i][j],0)));return {p,v:(lo+hi)/2,gap:hi-lo};}
function buildPolicy(){let prev=states.map(([h,c,e,f])=>Math.max(-.85,Math.min(.85,.12*(h-e)+.07*(c-f)+.12*((c>=4)-(f>=4))+.18*((c===5)-(f===5)))));let rows;for(let d=1;d<=cfg.depth;d++){rows=trans.map(z=>{let M=matrix(z,prev),r=solve(M,cfg.iterations);return {...r,M}});prev=rows.map(r=>r.v)}return rows}
function baseAI(id,s,lost,hist,rng){let A=legal(s[1]),B=legal(s[3]),w=Array(5).fill(0);if(id<=5){if(id===4&&A.includes(4)&&B.every(b=>end(resolve(s,4,b).s)===1)){w[4]=1;return {a:4,w,why:"必殺技で確定勝利"}}w=cfg.weights[id][rowIndex(id,s)].map((v,i)=>A.includes(i)?v:0);if(id===2){w[3]=w[4]=0}if(id===4){w[2]=w[3]=0;w=norm(w);if(lost&&s[1]>=2&&s[1]<=4){w=w.map(v=>v*(1-cfg.unlockHeavy));w[3]=cfg.unlockHeavy}}w=norm(w);return {a:pick(w,rng),w,why:'条件別の重み抽選'}}
let guaranteed=A.filter(a=>B.every(b=>end(resolve(s,a,b).s)===1));if(guaranteed.length){guaranteed.forEach(a=>w[a]=1/guaranteed.length);return {a:pick(w,rng),w,why:'全ての相手行動に勝利できる'}}let P=prior(s);
if(id===6||!policy){let rows=A.filter(a=>!(s[3]===0&&a===1)).map(a=>({a,score:B.reduce((v,b)=>v+P[b]*heuristic(s,resolve(s,a,b).s,a),0),risk:B.some(b=>end(resolve(s,a,b).s)===-1),tie:rng()})).sort((a,b)=>b.score-a.score||a.tie-b.tie);if(rows.some(r=>!r.risk))rows=rows.filter(r=>!r.risk||r.score>=rows[0].score-100);rows.forEach((r,i)=>w[r.a]=i===0?cfg.rank[0]:i===1?cfg.rank[1]:cfg.rank[2]/Math.max(1,rows.length-2));w=norm(w);return {a:pick(w,rng),w,why:'期待評価: '+rows.map(r=>names[r.a]+' '+r.score.toFixed(1)).join(' / ')}}
let band=c=>c===0?0:c<4?1:2,hh=hist.filter(r=>r.c===s[3]&&r.band===band(s[1]));if(hh.length<5)hh=hist.filter(r=>r.c===s[3]);if(hh.length<5)hh=[];let n=hh.length;if(n)P=P.map((v,i)=>(5*v+hh.filter(r=>r.a===i).length)/(5+n));let r=policy[key(s)],M=r.M,exp=M.map(row=>row.reduce((v,x,j)=>v+x*P[B[j]],0)),best=Math.max(...exp),bestI=exp.map((x,i)=>Math.abs(x-best)<1e-8?i:-1).filter(i=>i>=0),aw=cfg.adapt*n/(n+10),worst=M.map(row=>Math.min(...row)),top=Math.max(...worst),safe=worst.map((v,i)=>v>=top-.15?i:-1).filter(i=>i>=0);A.forEach((a,i)=>w[a]=(1-cfg.noise)*((1-aw)*r.p[i]+(bestI.includes(i)?aw/bestI.length:0))+(safe.includes(i)?cfg.noise/safe.length:0));w=norm(w);return {a:pick(w,rng),w,why:`${cfg.depth}ターン先読み・混合戦略 / 有効履歴 ${n}件 / 近似誤差 ${r.gap.toFixed(3)}`}}
// AI6 uses the unadapted lookahead policy; guaranteed wins remain the first priority.
function ai(id,s,lost,hist,rng){let r=baseAI(id,s,lost,hist,rng);if(id!==6||!policy||!cfg.ai6Mix)return r;let A=legal(s[1]),B=legal(s[3]);if(A.some(a=>B.every(b=>end(resolve(s,a,b).s)===1)))return r;let p=policy[key(s)].p,mix=cfg.ai6Mix,w=norm(r.w.map((v,i)=>(1-mix)*v+mix*(A.includes(i)?p[A.indexOf(i)]:0)));return {a:pick(w,rng),w,why:r.why+' / 先読み戦略配合 '+Math.round(mix*100)+'%'};}
function record(hist,s,a){hist.push({c:s[1],band:s[3]===0?0:s[3]<4?1:2,a})}
function rngSeed(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
function simulateOne(a,b,rng){let wins=[0,0],ha=[],hb=[],turns=0,rounds=[],uses=[Array(5).fill(0),Array(5).fill(0)];while(wins[0]<2&&wins[1]<2){let s=[4,0,4,0],done=false;for(let t=1;t<=100;t++){let x=ai(a,s,wins[1],ha,rng).a,y=ai(b,flip(s),wins[0],hb,rng).a;uses[0][x]++;uses[1][y]++;record(ha,flip(s),y);record(hb,s,x);s=resolve(s,x,y).s;turns++;let v=end(s);if(v!==null){if(v===0)return {winner:-1,turns,rounds,uses};wins[v===1?0:1]++;rounds.push(t);done=true;break}}if(!done)return {winner:-1,turns,rounds,uses}}return {winner:wins[0]===2?0:1,turns,rounds,uses,score:wins.join('-')}}

policy=await fetch(new URL("../data/optimal-policy.json",import.meta.url)).then(r=>r.json());

export {icons,names,stages,defaults,legal,cost,resolve,flip,end,ai,record,rngSeed,simulateOne,buildPolicy};
export function configure(c){cfg=c; policy=buildPolicy()} 
export function getConfig(){return structuredClone(cfg)}


export function setConfiguration(c,p){cfg=structuredClone(c);if(p)policy=p}


export function getPolicy(){return policy}

