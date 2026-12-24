export const grades=['ブロンズ','シルバー','ゴールド','プラチナ']
export const trophies=[
  [1,'はじめの一拍',0,'初めて対戦に勝利する'],
  [2,'ちりも積もれば',0,'通常攻撃だけで勝利する'],
  [3,'鉄壁の守り',1,'1ラウンド中に5回以上ガードに成功する'],
  [4,'一撃必殺',0,'体力満タンの相手を一撃で倒す'],
  [5,'まだ終わってない！',0,'残り体力1から逆転勝利する'],
  [6,'完全勝利',2,'一度もダメージを受けずに2ラウンド先取する'],
  [7,'まだ俺のバトルフェイズは終了してないぜ！',2,'3ターン連続で相手にダメージを与える'],
  [8,'消し炭',1,'必殺技で一度に8以上のダメージを与える'],
  [9,'サイクルヒット',1,'ジンタ戦で通常攻撃・強攻撃・必殺技をすべて命中させて試合に勝利する'],
  [10,'速攻対決',1,'ヒカル戦で通常攻撃だけで2ラウンド先取する'],
  [11,'タフさではかなわんよ',1,'シゲオ戦で1ラウンド中に3回必殺技を発動する'],
  [12,'なぜ黙ってみてなきゃならない',1,'ツキコ戦で1試合中に5回以上チャージを妨害して勝利する'],
  [13,'力こそパワー',1,'タケシ戦で強攻撃のみでダメージを与えて2ラウンド先取する'],
  [14,'ウォール・クリス陥落',1,'クリス戦で4回以上攻撃をガードされたラウンドに勝利する'],
  [15,'今日だけはオレの勝ち！',1,'姉にストレート勝ちする'],
  [16,'能力者デビュー',0,'初めてアクティブ能力を使用する'],
  [17,'能力のバーゲンセール',0,'アクティブ能力1つ、パッシブ能力2つを装備して勝利する'],
  [18,'こんなこともあろうかと',0,'アクティブ能力で相手の攻撃を防ぐ'],
  [19,'ここからが本番',0,'ローグライトでジンタを撃破する'],
  [20,'急がば回れ',0,'ローグライトでヒカルを撃破する'],
  [21,'石橋を叩き壊す',0,'ローグライトでシゲオを撃破する'],
  [22,'撃たれなければどうということはない',0,'ローグライトでツキコを撃破する'],
  [23,'力だけでもダメなのです',0,'ローグライトでタケシを撃破する'],
  [24,'そんなオカルト、ありえない',1,'ローグライトでクリスを撃破する'],
  [25,'姉を超えし者',2,'ローグライトで姉を撃破する'],
  [26,'ゲームクリア！',2,'ノーマルモードをクリアする'],
  [27,'放課後の勇者',2,'ローグライトモードをクリアする'],
  [28,'偉大すぎる無課金勇者',2,'道中で能力を一度も獲得せずにローグライトモードをクリアする'],
  [29,'今日はこのくらいにしといたるわ',0,'相手の残り体力が1の状態で試合に敗北する'],
  [30,'放課後のチャンピオン',3,'他の29個のトロフィーをすべて獲得する']
].map(([id,name,grade,condition])=>({id,name,grade,condition,requiresAbilities:id>=9&&id<=15}))

export const trophyKey='panpan-trophies'
export function trophyStore(storage){
 const earned=new Map()
 try{
  storage??=globalThis.localStorage
  const saved=JSON.parse(storage.getItem(trophyKey))
  for(const {id} of trophies){
   const row=saved?.[id]
   if(row?.earned===true&&Number.isFinite(Date.parse(row.at)))earned.set(id,row.at)
  }
 }catch{}
 function unlock(id){
  if(earned.has(id))return false
  earned.set(id,new Date().toISOString())
  try{
   storage.setItem(trophyKey,JSON.stringify(Object.fromEntries(
    Array.from(earned,([id,at])=>[id,{earned:true,at}])
   )))
  }catch{console.warn('トロフィーを保存できませんでした')}
  return true
 }
 return {earned,unlock}
}

// Only the interactive match controller creates a tracker. Simulators use the engines directly.
export function trackMatch(store,{enemy,abilitiesEnabled,run,full=false,last=false}){
 const queue=[]
 const rogue=run?.mode==='ローグライトモード'
 const hits=new Set()
 let normalOnly=true,heavyOnly=true,unhurt=true,interruptions=0,wins=0,done=false
 let guards,blocked,streak,specials,critical
 function reset(){
  guards=blocked=streak=specials=0
  critical=false
 }
 reset()
 function award(id){
  const trophy=trophies.find(t=>t.id===id)
  if(trophy.requiresAbilities&&!abilitiesEnabled)return
  if(store.unlock(id))queue.push(trophy)
 }
 function checkPlatinum(){
  if(trophies.every(t=>t.id===30||store.earned.has(t.id)))award(30)
 }
 function turn(old,commands,result,max){
  if(done)return
  const {s,x,y}=result
  const [a,b]=result.actions??commands
  const active=typeof commands[0]==='string'
  const guarded=result.guarded??[a===1&&[2,3].includes(b),b===1&&[2,3].includes(a)]
  if(guarded[0]&&++guards>=5)award(3)
  if(guarded[1])blocked++
  if(result.interrupted??(b===0&&y>0))interruptions++
  if(active)award(16)
  if(result.prevented)award(18)
  if(a===4&&++specials>=3&&enemy===3)award(11)
  if(a===4&&y>=8)award(8)
  if(a>=3||(y&&a!==2))normalOnly=false
  if(x)unhurt=false
  if(y){
   hits.add(a)
   if(a!==3)heavyOnly=false
   if(old[2]===max&&s[2]===0&&y>=max)award(4)
  }
  streak=y&&s[2]<old[2]?streak+1:0
  if(streak>=3)award(7)
  critical ||= old[0]===1||s[0]===1
  checkPlatinum()
 }
 function round(outcome,score,hp){
  if(done)return
  const won=outcome===1
  wins=won?wins+1:0
  if(won&&critical)award(5)
  if(won&&enemy===6&&blocked>=4)award(14)
  done=score.includes(2)
  if(done&&won){
   award(1)
   if(normalOnly&&hits.has(2)){
    award(2)
    if(enemy===2)award(10)
   }
   if(wins===2&&unhurt)award(6)
   if(enemy===1&&[2,3,4].every(n=>hits.has(n)))award(9)
   if(enemy===4&&interruptions>=5)award(12)
   if(enemy===5&&wins===2&&heavyOnly&&hits.has(3))award(13)
   if(enemy===7&&!score[1])award(15)
   if(full)award(17)
   if(rogue)award(18+enemy)
   if(last&&run){
    award(rogue?27:26)
    if(rogue&&!run.acquiredReward)award(28)
   }
  }
  if(done&&!won&&hp===1)award(29)
  checkPlatinum()
 }
 return {turn,round,reset,drain:()=>queue.splice(0).sort((a,b)=>a.grade-b.grade||a.id-b.id)}
}
