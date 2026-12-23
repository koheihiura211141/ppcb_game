export const kits=[[],['surprise','pride'],['pierce','rush'],['counter','iron','trench'],['gamble','justice','miracle'],['smash','ruthless','grit'],['analyze','siege','mercy'],['steal','denial','wall']]
export const abilities={
 surprise:{name:'予想外の一撃',cost:0,effect:'1ラウンドに1回使える。通常攻撃を行う。相手のチャージが0の場合は使えない。'},
 pride:{name:'負けず嫌い',effect:'1ラウンド取られた場合、次のラウンドでチャージが1たまった状態で始まる。'},
 pierce:{name:'水滴石を穿つ',cost:1,effect:'通常攻撃が2回ガードされるたびに1回使える。通常攻撃を行う。この攻撃はガードされない。相手がガードを選択していた場合、相手のチャージを−1する。'},
 rush:{name:'攻めるが勝ち',effect:'通常攻撃でダメージを与えた際、チャージが減らない。'},
 counter:{name:'びくびくカウンター',cost:2,effect:'能力を発動したターンに相手が必殺技を打ってきた際、必殺技を打ち消し3ダメージを与える。'},
 iron:{name:'鉄壁',effect:'ガードが2回成功するたびに、チャージが＋1される。'},
 trench:{name:'塹壕戦',effect:'相手の必殺技をガードした際、軽減されるダメージは2となる。'},
 gamble:{name:'大勝負',cost:1,effect:'ゲーム中に1回使える。攻撃されなかったらチャージが＋3される。攻撃されたら失敗し、受けるダメージが＋2される。自分と相手いずれかのチャージが0の時は使えない。'},
 justice:{name:'正義は負けない',effect:'負けたら敗北が確定するラウンドで残り体力が1になると、チャージが＋3される。'},
 miracle:{name:'奇跡は起こすもの',effect:'お互いが同時にチャージしたとき、50%の確率で自分のチャージが追加で＋1される。自分がチャージ中に攻撃された時、50%の確率でチャージが追加で−1される。各ラウンド最初のターンは発動しない。'},
 smash:{name:'ガキ大将の一撃',cost:3,effect:'1ラウンドに1回使える。ダメージ3の強攻撃を行う。'},
 ruthless:{name:'傍若無人',effect:'強攻撃をガードされた際、相手に1ダメージを与える。'},
 grit:{name:'不屈',effect:'1ラウンドに1回発動する。体力が0以下になる時、体力1の状態で耐える。ただし、一度に5以上のダメージを受けた場合は発動しない。'},
 analyze:{name:'アナライズ',cost:1,effect:'試合開始から10ターン経過後、10ターンに1回使える。相手の手を読み、最適の行動を行う（相手がチャージなら通常攻撃、攻撃ならガード、ガードならチャージ）。'},
 siege:{name:'籠城戦',effect:'ガードが2回成功するたびに体力が1増え、次にいずれかの攻撃を撃った際に相手がチャージを選んでいた場合、ダメージが＋1される。'},
 mercy:{name:'無慈悲',effect:'相手の残り体力が最大体力の半分以下のとき、全ての攻撃のダメージが＋1。'},
 steal:{name:'弟のモノは姉のモノ',cost:0,effect:'相手がチャージを選んでいた場合、相手のチャージは失敗し、相手のチャージは−1、自分のチャージは＋1される。相手がチャージ以外を選択した場合失敗し、自分がダメージを受けた場合チャージが−1される。自分か相手いずれかのチャージが0の時は使えない。'},
 denial:{name:'絶対に認めない',effect:'各ラウンドで最初にダメージを受ける時、そのダメージを0にする。'},
 wall:{name:'越えるべき壁',effect:'相手に1ラウンド取られた場合、それ以降の全てのラウンドで初期体力が7になる。'}
}
export function skillName(id){
 const {name,cost}=abilities[id]
 return `<strong class="ability-${cost==null?'passive':'active'}">${name}</strong>`
}

export function describe(id){
 const {cost,effect}=abilities[id]
 const limit=({surprise:'各ラウンド1回',smash:'各ラウンド1回',grit:'各ラウンド1回',denial:'各ラウンド1回',gamble:'対戦中1回',pierce:'通常攻撃を2回防がれるごとに1回'})[id]??'なし'
 return `<p>★ ${skillName(id)}（${cost==null?'パッシブ':'アクティブ'}）<br>消費チャージ ${cost??'なし'} ／ 回数制限 ${limit} ／ クールタイム ${id==='analyze'?'10ターンに1回':'なし'}<br>条件・効果　${effect}</p>`
}