import {abilities,kits,describe,abilityInfo} from './abilities.js'

const labels=['アクティブ','パッシブ①','パッシブ②']
const groups=['固有能力','★ 汎用能力','★★ 汎用能力','★★★ 汎用能力']
const ids=Object.keys(abilities)
const group=id=>abilities[id].rarity??0
const slots=(owned,editable=false)=>labels.map((label,i)=>{
 const name=abilities[owned[i]]?.name??'なし'
 return editable?`<button data-slot="${i}">${label}　${name}</button>`:`<span>${label}　<b>${name}</b></span>`
}).join('')
const card=id=>`<button class="ability-card" data-pick="${id}">${describe(id)}</button>`

const familyIcons={攻撃系:'⚔️',防御系:'🛡️',チャージ系:'⚡',回復系:'❤️',妨害系:'💀',反撃系:'🔄',逆転系:'🔥',戦術系:'👁️'}
const familyTags=d=>d.families.map(name=>
 `<span class="book-family"><span aria-hidden="true">${familyIcons[name]}</span>${name}</span>`
).join(' ')

// Back hair, face outline and fringe in the same order as the character kits.
const portraits=[
 null,
 // ジンタ
 ['#423334','M8 23 2 26 6 19 2 19 9 13Q30 3 34 22Q39 32 27 32L9 29Z',
  'M8 24Q5 14 17 10Q30 8 29 24L25 16 20 13 18 21 15 14 11 20 12 14Z',
  '<path fill="#ef5945" d="M8 15C8 -2 33 -3 32 21Q24 8 8 15Z"/><path fill="#493437" d="M16 10Q19 4 24 10Z"/>'],
 // ヒカル
 ['#733f42','M7 30 3 30 5 25 1 26 4 18 2 17Q4 10 10 9L6 7Q14 3 19 7L17 2Q24 3 24 8Q34 8 33 21L35 20 32 26 34 27 27 31 26 34 18 31 11 34 12 30Z',
  'M7 24Q2 9 17 8Q33 6 29 24L24 17 22 12 18 22 14 14 13 20 10 16Z'],
 // シゲオ
 ['#54392f','M7 14H32L29 25H10Z','M8 21 7 16 1 16 9 12 2 11 26 3 34 11 31 23 29 14 20 15 22 13 13 16 15 14 9 16Z'],
 // ツキコ
 ['#ffcd57','M10 10C0 5 -1 22 5 24Q10 27 4 30Q13 31 9 22Q5 17 12 15H24Q31 17 27 22Q23 31 32 30Q26 27 31 24C37 22 36 5 26 10Z',
  'M8 24Q3 6 18 6Q33 6 28 24L24 17 20 12 22 19 15 13 16 18 12 13Z',
  '<path fill="#7650ba" d="M9 12 7 3Q12 3 14 7ZM27 12 29 3Q24 3 22 7Z"/>'],
 // タケシ
 ['#493234','M5 25 2 21 5 18 1 15 6 14 3 9 9 10 8 5 14 7 16 2 19 6 25 2 24 7 31 5 29 10 34 10 32 15 35 17 31 21 32 25Z',
  'M7 23 5 15 14 9 26 9 31 16 29 22 26 14 23 16 20 12 21 16 14 12 15 15 11 14Z'],
 // クリス
 ['#d6afdf','M10 11H29Q29 23 35 34L24 31 18 33 11 31 2 34Q9 23 10 11Z',
  'M7 26 5 18 2 21 7 12 1 14 10 8 4 7Q31 -6 31 15L29 27 25 18 21 12 22 23 14 12 15 19 11 14Z'],
 // 姉
 ['#65343f','M9 9H27C36 24 32 25 35 33L25 31 18 34 11 31 1 33C4 25 0 24 9 9Z',
  'M9 33Q0 6 18 6Q36 6 27 33L25 17 23 12 22 19 19 13 18 20 15 12 14 18 12 15Z',
  '<path fill="#ae3746" d="M10 13 2 10 5 2 18 6 31 2 34 10 26 13 18 7Z"/>']
]
function ownerIcon(id){
 const [color,back,front,accessory='']=portraits[abilities[id].owner]
 const {source}=abilityInfo(id)
 return `<svg class="book-owner" viewBox="-2 -2 40 40" role="img" aria-label="${source}">
  <title>${source}</title>
  <defs>
   <radialGradient id="hair-${id}" cx="38%" cy="28%" r="72%">
    <stop stop-color="white" stop-opacity=".34"/><stop offset=".54" stop-color="white" stop-opacity="0"/>
    <stop offset="1" stop-color="#351728" stop-opacity=".38"/>
   </radialGradient>
   <radialGradient id="face-${id}" cx="45%" cy="42%" r="57%">
    <stop stop-color="#fff1d9"/><stop offset=".66" stop-color="#ffe0bf"/><stop offset="1" stop-color="#e7a082"/>
   </radialGradient>
  </defs>
  <ellipse cx="18" cy="33" rx="13" ry="2.5" fill="#80523e" opacity=".22"/>
  <g transform="translate(0 2) scale(1 .93)" stroke="#502c37" stroke-opacity=".68" stroke-width="1.2" stroke-linejoin="round" fill="${color}">
   <path d="${back}"/><path d="${back}" fill="url(#hair-${id})" stroke="none"/>
   <path fill="url(#face-${id})" d="M6 20C1 18 2 27 7 27C9 36 27 36 29 27C34 27 35 18 30 20Q29 8 18 8T6 20Z"/>
   <path d="${front}"/>${accessory}
   <path d="${front}" fill="url(#hair-${id})" stroke="none"/>
  </g></svg>`
}

export function mountBook(root){
 root.innerHTML=`<div class="book-filters"><select aria-label="分類"><option value="">すべての分類</option>${groups.map((g,i)=>`<option value="${i}">${g}</option>`).join('')}</select>
 <select aria-label="種類"><option value="">すべての種類</option><option value="active">アクティブ</option><option value="passive">パッシブ</option></select>
 <select aria-label="系統"><option value="">すべての系統</option>${Object.entries(familyIcons).map(([name,icon])=>`<option value="${name}">${icon} ${name}</option>`).join('')}</select><output></output></div>
 <div class="book-list"></div><article aria-live="polite"></article>`
 const [category,type,family]=root.querySelectorAll('select')
 const list=root.querySelector('.book-list'),detail=root.querySelector('article')
 const mobile=matchMedia('(max-width:600px), (max-height:500px) and (pointer:coarse)')
 function closeDetail(){
  list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false')
  detail.hidden=true
  detail.replaceChildren()
 }
 detail.onclick=()=>{if(mobile.matches)closeDetail()}
 const badge=d=>`<span class="book-tag ${d.type}">${d.type==='active'?'アクティブ':'パッシブ'}</span>`
 function select(button){
  list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false')
  button.setAttribute('aria-pressed','true')
  const id=button.value,d=abilities[id],{source,limit}=abilityInfo(id)
  detail.innerHTML=`${badge(d)} ${d.category} ・ ${source}
   <h2>${d.name}</h2>${familyTags(d)}<h3>条件・効果</h3><p>${d.effect}</p>
   <dl><dt>消費チャージ</dt><dd>${d.cost??'なし'}</dd>
   <dt>回数制限</dt><dd>${limit}</dd>
   ${d.cooldown?`<dt>クールタイム</dt><dd>${d.cooldown}ターンに1回</dd>`:''}</dl>`
  detail.hidden=false
  if(mobile.matches){
   detail.insertAdjacentHTML('afterbegin','<button class="book-close">閉じる ×</button>')
   button.scrollIntoView({block:'nearest'})
  }
  detail.scrollTop=0
 }
 list.onclick=e=>{
  const button=e.target.closest('button')
  if(button)select(button)
 }
 root.onchange=()=>{
  const matches=ids.filter(id=>
   (!category.value||group(id)===+category.value)&&
   (!type.value||abilities[id].type===type.value)&&
   (!family.value||abilities[id].families.includes(family.value)))
  root.querySelector('output').textContent=matches.length+'件'
  list.innerHTML=matches.map(id=>{
   const d=abilities[id]
   return `<button value="${id}" data-rank="${group(id)}" aria-pressed="false">
    ${badge(d)} <strong>${d.name}</strong> ${d.owner?ownerIcon(id):`<small>${abilityInfo(id).source}</small>`}
    <br>${familyTags(d)}
    <span class="book-effect">${d.effect}</span></button>`
  }).join('')
  list.scrollTop=0
  if(mobile.matches){
   closeDetail()
   if(!matches.length)list.textContent='該当する能力がありません。絞り込みを変更してください。'
  }else if(matches.length)select(list.firstElementChild)
  else{
   detail.hidden=false
   detail.textContent='該当する能力がありません。絞り込みを変更してください。'
  }
 }
 function layout(){
  root.classList.toggle('book-mobile',mobile.matches)
  root.onchange()
 }
 layout()
 mobile.addEventListener('change',layout)
 return ()=>mobile.removeEventListener('change',layout)
}

export function mountLoadout(root,dialog,owned){
 const buttons=labels.map((label,i)=>{
  const button=document.createElement('button')
  button.type='button'
  button.dataset.loadout=i
  button.innerHTML=`<span>${label}</span><b></b>`
  button.onclick=()=>configure(dialog,owned,i,refresh)
  root.append(button)
  return button
 })
 function refresh(){
  buttons.forEach((button,i)=>{
   button.lastElementChild.textContent=abilities[owned[i]]?.name??'なし'
   button.classList.toggle('equipped',!!owned[i])
  })
 }
 refresh()
 return refresh
}

export function configure(dialog,owned,initialSlot,onChange){
 dialog.innerHTML=`<form method="dialog"><h2>主人公の特殊能力</h2><button>閉じる</button></form><div class="skill-slots">${slots(owned,true)}</div><section></section>`
 const list=dialog.querySelector('section')
 let index
 dialog.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.slot!=null){
   index=+b.dataset.slot
   for(const slot of dialog.querySelectorAll('[data-slot]'))slot.setAttribute('aria-pressed',slot===b)
   const options=ids.filter(id=>!abilities[id].storyOnly&&abilities[id].type===(index?'passive':'active')&&(!owned.includes(id)||owned[index]===id))
   list.innerHTML='<button data-pick="">なし</button>'+groups.map((g,i)=>{
    const choices=options.filter(id=>group(id)===i)
    return `<details name="hero-skills"><summary>${g}<small>${choices.length}種類</small></summary>
     <div class="ability-grid">${choices.map(card).join('')}</div></details>`
   }).join('')
   dialog.scrollTop=0
  }else if(b.dataset.pick!=null){
   owned[index]=b.dataset.pick||null
   onChange?.()
   dialog.close()
  }
 }
 dialog.showModal()
 if(initialSlot!=null)dialog.querySelector(`[data-slot="${initialSlot}"]`).click()
}

export function rewards(stage,enemy,owned,rng=Math.random){
 function pick(pool){
  const rest=pool.filter(id=>!owned.includes(id)),result=[]
  while(rest.length&&result.length<2)result.push(rest.splice(Math.floor(rng()*rest.length),1)[0])
  return result
 }
 return [...pick(ids.filter(id=>group(id)===Math.ceil(stage/2))),...pick(kits[enemy])]
}

export function mountRewards(root,run,enemy,next){
 const choices=run.choices??=rewards(run.index+1,enemy,run.owned)
 const owned=run.owned
 let done=false
 root.innerHTML=`<h1>新しい能力を手に入れよう！</h1>
 <div class="skill-slots">${slots(owned)}</div>
 <div class="reward-list">${choices.map(id=>`<button class="ability-card" data-pick="${id}" data-type="${abilities[id].type}">${abilities[id].name}</button>`).join('')}</div>
 <div class="reward-info" aria-live="polite"></div>
 <div class="reward-actions">
  <button data-skip>能力を獲得せずに進む</button>
  <button data-decide hidden>決定</button>
 </div><dialog class="skill-paper"></dialog>`
 const dialog=root.querySelector('dialog')
 const decide=root.querySelector('[data-decide]')
 const info=root.querySelector('.reward-info')
 const buttons=root.querySelectorAll('.reward-list button')
 const mobile=matchMedia('(max-width:600px), (max-height:500px) and (pointer:coarse)')
 let tapped=null
 function preview(button){
  if(button.classList.contains('highlight'))return
  for(const item of buttons)item.classList.toggle('highlight',item===button)
  info.dataset.type=button.dataset.type
  info.innerHTML=describe(button.dataset.pick,true)
 }
 for(const button of buttons){
  button.onpointerenter=button.onfocus=()=>{
   if(!mobile.matches){
    tapped=null
    decide.hidden=true
    preview(button)
   }
  }
 }
 if(!buttons.length)info.hidden=true
 else if(mobile.matches)info.textContent='能力をタップすると説明が表示されます。「決定」か、同じ能力をもう一度タップすると確認画面が開きます。'
 else preview(buttons[0])
 function finish(index,id){
  if(done||run.choices!==choices)return
  done=true
  if(id){owned[index]=id;run.acquiredReward=true}
  run.choices=null
  dialog.close()
  next()
 }
 root.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||done)return
  if(b.hasAttribute('data-skip')){
   dialog.innerHTML='<h2>能力を獲得せずに進みますか？</h2><button data-cancel autofocus>やめる</button> <button class="primary">獲得せずに進む</button>'
   dialog.querySelector('[data-cancel]').onclick=()=>dialog.close()
   dialog.querySelector('.primary').onclick=()=>finish()
   dialog.showModal()
   return
  }
  const pick=b===decide?tapped:b
  const id=pick?.dataset.pick
  if(!choices.includes(id))return
  preview(pick)
  if(mobile.matches&&tapped!==pick){
   tapped=pick
   decide.hidden=false
   info.scrollIntoView({block:'nearest'})
   return
  }
  const indices=abilities[id].type==='active'?[0]:[1,2]
  let index=indices.find(i=>!owned[i])
  const swap=index===undefined
  if(swap&&indices.length===1)index=0
  dialog.innerHTML='<h2>獲得する能力</h2>'+describe(id)+(swap?
   '<h3>現在の能力'+(index===undefined?' ・ 手放す能力を選択':'')+'</h3>'+indices.map(i=>`<label>${indices.length>1?`<input type="radio" name="drop" value="${i}">${labels[i]}`:''}${describe(owned[i])}</label>`).join(''):'')+
   `<button class="primary" ${index===undefined?'disabled':''}>${swap?'入れ替える':'獲得を確定'}</button> <button data-cancel>やめる</button>`
  const confirm=dialog.querySelector('.primary')
  dialog.onchange=e=>{index=+e.target.value;confirm.disabled=false}
  confirm.onclick=()=>finish(index,id)
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close()
  dialog.showModal()
  dialog.scrollTop=0
 }
}
