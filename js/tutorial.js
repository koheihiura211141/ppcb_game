import {menuCharacters} from './menu-config.js';
// Presentation and progression only. All damage and charge changes use battle-engine.resolve.
const lesson=(title,initial,enemy,action,before,after,clear)=>({title,initial,enemy,allowed:[action],highlight:[action],before,after,clear,transition:({cleared})=>cleared,guide:menuCharacters.tutorial.image});
export const tutorialSteps=[
 lesson('チャージ',[4,0,4,0],0,0,'まずはチャージ！ 光るボタンを押して力をためよう。','チャージが1増えました。最大5までためられます。',({state})=>state[1]===1),
 lesson('通常攻撃',[4,1,4,0],0,2,'チャージ1を使って通常攻撃。相手はチャージします。','チャージ1を消費して1ダメージ。相手のチャージも妨害しました。',({result})=>result.y===1),
 lesson('ガード',[4,0,4,2],3,1,'相手が強攻撃！ ガードで防ごう。','ガードは通常攻撃と強攻撃を完全に防ぎます。チャージは消費しません。',({result})=>result.x===0),
 lesson('チャージ中の被弾',[4,2,4,1],2,0,'今度は攻撃を受けながらチャージしてみよう。','被弾するとチャージの増加に失敗し、ためていた分も1減ります。HPも1減りました。',({state})=>state[1]===1&&state[0]===3),
 lesson('強攻撃',[4,2,4,0],0,3,'チャージ2を使って強攻撃！','チャージ2を消費し、チャージ中の相手に2ダメージを与えました。',({result})=>result.y===2),
 lesson('攻撃同士のぶつかり合い',[4,2,4,1],2,3,'相手の通常攻撃に強攻撃を合わせてみよう。','強攻撃と通常攻撃は差の1ダメージ。同じ威力なら相殺します。双方のチャージは消費します。',({result})=>result.y===1&&result.x===0),
 lesson('必殺技',[4,4,4,2],3,4,'チャージ4以上で必殺技。相手の強攻撃に合わせよう。','全チャージを消費。必殺技は通常・強攻撃に一方的に勝ち、今回は4ダメージ！ 必殺技同士は威力の差で決まります。',({result})=>result.y===4),
 lesson('必殺技へのガード',[4,0,4,4],4,1,'相手の必殺技をガードしてみよう。','必殺技は完全には防げません。1だけ軽減し、今回は3ダメージ受けました。',({result})=>result.x===3),
 lesson('ラウンドと勝利条件',[4,1,1,0],0,2,'相手のHPは残り1。通常攻撃でラウンドを取ろう。','HPを0にすると1本獲得。2本先取で対戦に勝利！ 各ラウンドはHP4・チャージ0から。引き分けは本数を増やさず再戦します。',({state})=>state[2]===0),
 {...lesson('アクティブ能力',[4,3,4,0],0,'smash','アクティブは自分で選んで使う能力です。チャージ3を使って、光る「ガキ大将の一撃」を押そう！','相手に3ダメージ！「ガキ大将の一撃」は1ラウンドに1回だけ使えます。',({result})=>result.y===3),ability:'smash'},
 {...lesson('パッシブ能力',[4,1,4,0],0,2,'パッシブは条件を満たすと自動で発動します。通常攻撃を当てて「攻めるが勝ち」の効果を見よう！','「攻めるが勝ち」が発動！ 通常攻撃が命中したので、チャージは1のまま。1ラウンドに3回まで発動します。',({result})=>result.events.some(event=>event.id==='rush')),ability:'rush'},
 {title:'正良ジンタとの実践',initial:[4,0,4,0],practice:true,guide:menuCharacters.tutorial.image,before:'ここからは能力なしの自由対戦です。正良ジンタを相手に、基本の技で2本先取を目指そう！',clear:({finished,outcome})=>finished&&outcome===1,transition:({cleared})=>cleared}
];
export class Tutorial{
 constructor(steps=tutorialSteps){this.steps=steps;this.index=0;this.canAdvance=false}
 get step(){return this.steps[this.index]}
 allowed(action){return this.step.practice||this.step.allowed.includes(action)}
 complete(context){const cleared=!!this.step.clear(context);this.canAdvance=!!this.step.transition({...context,cleared});return this.canAdvance}
 advance(){if(!this.canAdvance)return false;if(this.index===this.steps.length-1)return false;this.index++;this.canAdvance=false;return true}
}
