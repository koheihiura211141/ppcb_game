import {rules as r} from './battle-engine.js';
// Editorial copy lives here; the matchup numbers are computed by battle-engine.
export const commandNames=['チャージ','ガード','通常攻撃','強攻撃','必殺技'];
export const basics=[
 ['HP',`各ラウンドはHP${r.initialHP}、チャージ${r.initialCharge}から開始。受けたダメージだけHPが減り、最低0になります。`],
 ['コマンド選択','拍手のあとにコマンドを1つ選択。双方のコマンドを同時に公開して結果を計算します。必要チャージ数に足りないコマンドは選べません。'],
 ['チャージの仕組み',`通常のチャージは被弾しなければ最大${r.maxCharge}まで1増加。能力の効果で最大${r.abilityMaxCharge}まで増やせます。被弾すると増加せず、蓄積分が${r.chargeHitPenalty}減少します（最低0）。攻撃は防がれてもチャージを消費します。`],
 ['ラウンドの勝利条件','相手のHPを0にするとラウンド勝利。双方のHPが0なら引き分けとなり、取得本数を増やさず同じラウンドを再戦します。次のラウンドでHPとチャージは初期値に戻ります。'],
 ['バトルの勝利条件',`${r.roundsToWin}ラウンド先取でバトル勝利。通常バトルにターン制限はありません。`]
];
export const commands=[
 {need:0,use:'0',effect:'エネルギーをためる。',damage:'0',special:`被弾しなければ+1（通常は上限${r.maxCharge}、能力による増加は最大${r.abilityMaxCharge}）。被弾時は増加せず、蓄積分−${r.chargeHitPenalty}（最低0）。`},
 {need:0,use:'0',effect:'通常攻撃・強攻撃を完全に防ぐ。',damage:'0',special:`必殺技のダメージは${r.guardReduction}だけ軽減。`},
 {need:r.attackCost,use:String(r.attackCost),effect:'チャージ中の相手を攻撃。',damage:`${r.attackCost}（対チャージ）`,special:'ガードで無効。同じ攻撃と相殺。強攻撃・必殺技には負ける。'},
 {need:r.heavyCost,use:String(r.heavyCost),effect:'通常攻撃より強い攻撃。',damage:`${r.heavyCost}（対チャージ）、${r.heavyCost-r.attackCost}（対通常攻撃）`,special:'ガードで無効。同じ攻撃と相殺。必殺技には負ける。'},
 {need:r.specialMinimum,use:'現在のチャージすべて',effect:'通常攻撃・強攻撃を一方的に破る。',damage:'消費チャージ数（対チャージ・通常攻撃・強攻撃）',special:`対ガードは消費数−${r.guardReduction}。必殺技同士は消費数の差がダメージ。同数なら相殺。`}
];
