import {resolve,legal,ai,flip,rngSeed,defaults,getConfig,setConfiguration} from '../js/legacy-core.js';
import {award} from '../js/round-manager.js';
const lines=[];let checks=0;const assert=(condition,label)=>{checks++;if(!condition)throw Error(label)};
try{
 const matrix=[[[0,0],[0,0],[1,0],[2,0],[4,0],[5,0]],[[0,0],[0,0],[0,0],[0,0],[3,0],[4,0]],[[0,1],[0,0],[0,0],[1,0],[4,0],[5,0]],[[0,2],[0,0],[0,1],[0,0],[4,0],[5,0]],[[0,4],[0,3],[0,4],[0,4],[0,0],[1,0]],[[0,5],[0,4],[0,5],[0,5],[0,1],[0,0]]];
 const actions=[0,1,2,3,4,4],charges=[0,0,1,2,4,5];
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){const r=resolve([4,charges[i],4,charges[j]],actions[i],actions[j]);assert(r.x===matrix[i][j][0]&&r.y===matrix[i][j][1],`判定表 ${i},${j}`)}lines.push('判定表36通り PASS');
 for(let h=1;h<=4;h++)for(let c=0;c<=5;c++)for(let e=1;e<=4;e++)for(let f=0;f<=5;f++){const s=[h,c,e,f],snapshot=s.join();for(const a of legal(c))for(const b of legal(f)){const r=resolve(s,a,b),rev=resolve(flip(s),b,a);assert(r.s.join()===flip(rev.s).join(),'左右対称');assert(r.s.every((v,i)=>v>=0&&v<=(i%2?5:4)),'状態範囲');assert(s.join()===snapshot,'入力不変');if(a===0&&r.x)assert(r.s[1]===Math.max(0,c-1),'チャージ被弾')}
 for(let id=1;id<=7;id++)for(const lost of [0,1]){const r=ai(id,s,lost,[],rngSeed(42));assert(legal(c).includes(r.a),'合法AI');assert(Math.abs(r.w.reduce((a,b)=>a+b,0)-1)<1e-8,'確率和');if(id===2)assert(!r.w[3]&&!r.w[4],'AI2禁止技');if(id===4)assert(!r.w[2]&&(!lost?!r.w[3]:true),'AI4禁止技');const r2=ai(id,s,lost,[],rngSeed(42));assert(r.a===r2.a,'公開状態とseedで決定')}}lines.push('全576状態・全合法技・全7AI・解禁前後 PASS');
 assert(resolve([4,3,4,1],0,2).s[1]===2,'蓄積ペナルティ');assert(resolve([4,5,4,0],4,1).s[2]===0,'必殺ガード');assert(award([1,0],1).finished,'2-0終了');assert(!award([1,0],-1).finished,'1-1継続');assert(award([1,1],1).finished,'2-1終了');assert(award([0,0],0).score.join()==='0,0','引分');
 assert(ai(2,[4,2,4,0],0,[],rngSeed(1)).w[0]===.1,'AI2追加チャージ10%');assert(ai(3,[4,2,4,1],0,[],rngSeed(1)).w[1]===.78,'AI3ガード78%');assert(ai(3,[4,2,4,0],0,[],rngSeed(1)).w[2]===.8,'AI3通常80%');assert(ai(4,[4,2,4,1],1,[],rngSeed(1)).w[3]===.2,'AI4解禁20%');assert(ai(4,[4,5,4,0],1,[],rngSeed(1)).a===4,'AI4確定必殺');
 const cfg=getConfig();cfg.weights[2][2]=[100,0,0,0,0];setConfiguration(cfg);assert(ai(2,[4,2,4,0],0,[],rngSeed(1)).a===0,'設定変更');setConfiguration(defaults);lines.push('確率・確定勝利・設定反映・2本先取 PASS');
 document.querySelector('#result').textContent=`PASS ${checks} assertions\n`+lines.join('\n');
}catch(e){document.querySelector('#result').textContent='FAIL '+e.stack;throw e}
