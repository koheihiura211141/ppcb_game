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

export function mountBook(root){
 root.innerHTML=`<div class="book-filters"><select aria-label="分類"><option value="">すべての分類</option>${groups.map((g,i)=>`<option value="${i}">${g}</option>`).join('')}</select>
 <select aria-label="種類"><option value="">すべての種類</option><option value="active">アクティブ</option><option value="passive">パッシブ</option></select><output></output></div>
 <div class="book-list"></div><article aria-live="polite"></article>`
 const [category,type]=root.querySelectorAll('select')
 const list=root.querySelector('.book-list'),detail=root.querySelector('article')
 const badge=d=>`<span class="book-tag ${d.type}">${d.type==='active'?'アクティブ':'パッシブ'}</span>`
 function select(button){
  list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false')
  button.setAttribute('aria-pressed','true')
  const id=button.value,d=abilities[id],{source,limit}=abilityInfo(id)
  detail.innerHTML=`${badge(d)} ${d.category} ・ ${source}
   <h2>${d.name}</h2><h3>条件・効果</h3><p>${d.effect}</p>
   <dl><dt>消費チャージ</dt><dd>${d.cost??'なし'}</dd>
   <dt>回数制限</dt><dd>${limit}</dd>
   ${d.cooldown?`<dt>クールタイム</dt><dd>${d.cooldown}ターンに1回</dd>`:''}</dl>`
  detail.scrollTop=0
 }
 list.onclick=e=>{
  const button=e.target.closest('button')
  if(button)select(button)
 }
 root.onchange=()=>{
  const matches=ids.filter(id=>(!category.value||group(id)===+category.value)&&(!type.value||abilities[id].type===type.value))
  root.querySelector('output').textContent=matches.length+'件'
  list.innerHTML=matches.map(id=>{
   const d=abilities[id]
   return `<button value="${id}" data-rank="${group(id)}" aria-pressed="false">
    ${badge(d)} <strong>${d.name}</strong> <small>${d.owner?'固有':abilityInfo(id).source}</small>
    <span class="book-effect">${d.effect}</span></button>`
  }).join('')
  list.scrollTop=0
  if(matches.length)select(list.firstElementChild)
  else detail.textContent='該当する能力がありません。絞り込みを変更してください。'
 }
 root.onchange()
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
   const options=ids.filter(id=>abilities[id].type===(index?'passive':'active')&&(!owned.includes(id)||owned[index]===id))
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
 <button data-skip>能力を獲得せずに進む</button><dialog class="skill-paper"></dialog>`
 const dialog=root.querySelector('dialog')
 const info=root.querySelector('.reward-info')
 const buttons=root.querySelectorAll('.reward-list button')
 function preview(button){
  if(button.classList.contains('highlight'))return
  for(const item of buttons)item.classList.toggle('highlight',item===button)
  info.dataset.type=button.dataset.type
  info.innerHTML=describe(button.dataset.pick,true)
 }
 for(const button of buttons){
  button.onpointerenter=button.onfocus=()=>preview(button)
 }
 if(buttons.length)preview(buttons[0])
 else info.hidden=true
 function finish(index,id){
  if(done||run.choices!==choices)return
  done=true
  if(id)owned[index]=id
  run.choices=null
  dialog.close()
  next()
 }
 root.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||done)return
  if(b.hasAttribute('data-skip'))return finish()
  const id=b.dataset.pick
  if(!choices.includes(id))return
  preview(b)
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
