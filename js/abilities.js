export const kits=[[],['surprise','pride'],['pierce','rush'],['counter','iron','trench'],['gamble','justice','miracle'],['smash','ruthless','grit'],['analyze','siege','mercy'],['steal','denial','wall']]
export const abilities={
 rewind:{name:'時をかける少年',effect:'一度のみ、時を戻して試合をやり直す（姉には通用しない）',storyOnly:true},
 surprise:{name:'予想外の一撃',cost:0,effect:'1ラウンドに1回使える。通常攻撃を行う。相手のチャージが0の場合は使えない。'},
 pride:{name:'負けず嫌い',effect:'1ラウンド取られた場合、次のラウンドでチャージが1たまった状態で始まる。'},
 pierce:{name:'水滴石を穿つ',cost:1,effect:'通常攻撃が2回ガードされるたびに1回使える。通常攻撃を行う。この攻撃はガードされない。相手がガードを選択していた場合、相手のチャージを−1する。'},
 rush:{roundLimit:3,name:'攻めるが勝ち',effect:'通常攻撃でダメージを与えた際、チャージが減らない。'},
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


const general=[
 [1,'aid','応急処置',1,'被ダメージがなければHPを2回復。',1],
 [1,'feint','フェイント',0,'相手がガードなら相手のチャージ−1。'],
 [1,'roll','受け身',0,'被ダメージを3軽減。相手が攻撃ならチャージ＋1。',1],
 [1,'save','貯金上手',null,'必殺技使用後にチャージが1残る。'],
 [1,'overkill','オーバーキル',null,'ガードされていない必殺技のダメージ＋2。'],
 [1,'first','先手必勝',null,'各ラウンド初めてダメージを与えるとき、それまで被弾していなければダメージ＋1。',1],
 [2,'halt','足止め',1,'相手がチャージなら失敗させ、次ターンもチャージ禁止。成功時は自分のチャージ＋1。',1],
 [2,'reckless','捨て身の一撃',1,'HP2以上で使用可。HPを1消費して強攻撃。'],
 [2,'convert','エネルギー変換',0,'HP2以上で使用可。HPを1消費しチャージ＋2。攻撃されると失敗しHPのみ消費。',2],
 [2,'disarm','武装解除',1,'相手が通常攻撃か強攻撃なら攻撃を無効化し、相手のチャージをさらに−2。'],
 [2,'health','体力自慢',null,'各ラウンドの初期・最大HP＋1。'],
 [2,'desperate','背水の陣',null,'残りHP1で全攻撃のダメージ＋1。'],
 [2,'economy','省エネ戦法',null,'各ラウンド最初の強攻撃の消費が1になる。',1],
 [2,'clash','相殺上手',null,'攻撃が相殺されたときチャージ＋1。'],
 [3,'reverse','一発逆転',2,'相手よりHPが低いとき、HP差＋1（最大4）の強攻撃。',0,1],
 [3,'equal','強制平等',0,'相手がチャージを選んだときだけ発動。自分のチャージ量が相手のチャージ後の量と同じになる。',1],
 [3,'retaliate','大反撃',0,'ガードで相手の攻撃を完全に防いだときだけ、次の3ターン通常攻撃と強攻撃の消費が0になる。',1],
 [3,'seal','封印',2,'相手がチャージを選んだときだけ成功。相手に1ダメージを与え、ラウンド終了まで相手のアクティブとパッシブの新規発動を封じる。発動済みの効果は継続。',1],
 [3,'quick','速攻必殺',null,'チャージ3から通常と同じ計算で必殺技を使える。'],
 [3,'vampire','吸血鬼',null,'ラウンド内の累計与ダメージ2ごとにHPを1回復（最大HPまで）。'],
 [3,'master','強攻撃の達人',null,'強攻撃のダメージ＋1。'],
 [3,'last','最後の切り札',null,'負けると敗北が確定するラウンドでアクティブの消費−1、ラウンドごとの使用上限＋1。']
]
for(const [rarity,id,name,cost,effect,roundLimit,matchLimit] of general)
 abilities[id]={rarity,name,cost,effect,roundLimit,matchLimit}

// Hooks run with the holder first, regardless of which side selected the command.
const hooks={
 smash:{power:()=>3},
 reverse:{power:(u,v)=>Math.min(4,v.hp-u.hp+1)},
 roll:{prevent:u=>{u.reduced=Math.min(3,u.hit);u.hit-=u.reduced},charge:(u,v)=>Number(v.power>0)},
 halt:{charge:(u,v)=>Number(v.a===0)},
 convert:{charge:(u,v)=>v.power?0:2,hpCost:1},
 reckless:{hpCost:1},
 aid:{recover:u=>{
  if(!u.hit){u.healed=Math.min(2,u.p.max-u.remaining);u.remaining+=u.healed}
 }},
 vampire:{recover:(u,v)=>{
  u.p.blood+=v.hit
  const amount=u.remaining?Math.min(u.p.max-u.remaining,Math.floor(u.p.blood/2)):0
  u.p.blood%=2
  if(amount){u.remaining+=amount;u.emit('vampire','HP＋'+amount)}
 }},
 overkill:{bonus:(u,v)=>u.a===4&&!v.block?2:0},
 master:{bonus:u=>Number(u.a===3)},
 desperate:{bonus:u=>Number(u.hp===1)},
 mercy:{bonus:(u,v)=>Number(!v.block&&v.hp<=v.p.max/2)}
}

const families={
 攻撃系:['surprise','pierce','smash','ruthless','siege','mercy','overkill','first','reckless','desperate','reverse','master'],
 防御系:['counter','trench','grit','denial','wall','roll','disarm','health','retaliate'],
 チャージ系:['pride','rush','iron','gamble','justice','miracle','steal','roll','save','halt','convert','economy','clash','equal','retaliate','quick','last'],
 回復系:['siege','aid','vampire'],
 妨害系:['pierce','steal','feint','halt','disarm','seal'],
 反撃系:['counter'],
 逆転系:['rewind','pride','justice','grit','wall','desperate','reverse','last'],
 戦術系:['analyze','quick','last']
}
const owners=['','正良ジンタ','日向ヒカル','藤本シゲオ','瀬村ツキコ','柴山タケシ','白原クリス','姉']
for(const [id,d] of Object.entries(abilities)){
 const owner=kits.findIndex(ids=>ids.includes(id))
 Object.assign(d,{id,hooks:hooks[id]??{},cost:d.cost??null,owner:owner<0?null:owner,rarity:d.rarity??null,
  families:Object.keys(families).filter(name=>families[name].includes(id)),
  type:d.cost==null?'passive':'active',category:d.storyOnly?'固有能力':owner<0?'汎用能力':'固有能力',
  action:({surprise:2,pierce:2,smash:3,reckless:3,reverse:3,retaliate:1})[id]??-1,
  roundLimit:d.roundLimit??Number(['surprise','smash','grit','denial'].includes(id)),
  matchLimit:d.matchLimit??Number(id==='gamble'),cooldown:id==='analyze'?10:0,
  condition:({reckless:(h)=>h>1,convert:(h)=>h>1,reverse:(h,e)=>h<e,
   surprise:(h,e,c,f)=>f>0,steal:(h,e,c,f)=>c>0&&f>0,gamble:(h,e,c,f)=>c>0&&f>0})[id]
 })
}
export function abilityInfo(id){
 const d=abilities[id]
 if(d.storyOnly)return {limit:'ローグライト中1回',source:'主人公'}
 const limit=d.roundLimit?'各ラウンド'+d.roundLimit+'回':d.matchLimit?'対戦中1回':id==='pierce'?'通常攻撃を2回防がれるごとに1回':'なし'
 const source=d.owner?owners[d.owner]:'★'.repeat(d.rarity)
 return {limit,source}
}
export function describe(id,compact=false){
 const d=abilities[id]
 const {limit,source}=abilityInfo(id)
 if(compact===true){
  const type=d.type==='active'?'アクティブ':'パッシブ'
  const cost=d.cost==null?'消費なし':'消費チャージ '+d.cost
  return `<strong>${type}　${cost}</strong>　${source}${limit==='なし'?'':' ・ '+limit}${d.cooldown?' ・ '+d.cooldown+'ターンに1回':''}<div>${d.effect}</div>`
 }
 return `<p>${skillName(id)}（${d.cost==null?'パッシブ':'アクティブ'}）<br>${d.category} ・ ${source}<br>消費チャージ ${d.cost??'なし'} ／ 回数制限 ${limit}${d.cooldown?' ／ クールタイム '+d.cooldown+'ターンに1回':''}<br>条件・効果　${d.effect}</p>`
}
