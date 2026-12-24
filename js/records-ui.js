import {grades,trophies} from './trophies.js'
import {sound} from './audio.js'
import {settings} from './settings.js'

const total=trophies.length
const intro='見たいデータの本を　えらんで'
const lines=['各能力の説明が　見れるみたいね','獲得したトロフィーを　確認できるわ']
export function library(root,earned,open){
 root.innerHTML=`<section class="library" aria-label="データ確認" tabindex="-1">
  <div class="shelf-patch"></div>
  <button class="volume blue" aria-label="能力図鑑"></button>
  <button class="volume red" aria-label="トロフィー ${earned.size}/${total}"><span>（${earned.size}/${total}）</span></button>
  <i class="pointer" hidden></i>
  <div class="guide-line" aria-live="polite">${intro}</div>
  <button class="library-back" data-nav="menu">もどる</button>
 </section>`
 const scene=root.firstElementChild,books=[...scene.querySelectorAll('.volume')]
 const pointer=scene.querySelector('.pointer'),line=scene.querySelector('.guide-line')
 let index=-1,busy=false
 function select(i){
  if(busy||index===i)return
  index=i
  books.forEach((b,n)=>b.classList.toggle('lit',i===n))
  pointer.hidden=i<0
  pointer.style.left=i===1?'49.5%':'13%'
  line.textContent=lines[i]??intro
  if(i>=0)sound('hover')
 }
 books.forEach((b,i)=>{
  b.onpointermove=()=>select(i)
  b.onpointerdown=()=>select(i)
  b.onpointerleave=()=>{if(!b.matches(':focus-visible'))select(-1)}
  b.onfocus=()=>select(i)
  b.onblur=()=>select(-1)
  b.onclick=()=>{
   if(busy)return
   select(i)
   busy=true
   sound('menuConfirm')
   b.classList.add('opening')
   setTimeout(()=>{if(scene.isConnected)open(i)},settings.motion?240:0)
  }
 })
 scene.onkeydown=e=>{
  if(busy)return
  if(e.key==='Escape')root.querySelector('.library-back').click()
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault()
   const i=index<0?Number(['ArrowRight','ArrowDown'].includes(e.key)):1-index
   books[i].focus()
   select(i)
  }
  if(e.target===scene&&['Enter',' '].includes(e.key)&&!e.repeat){
   e.preventDefault()
   books[Math.max(0,index)].click()
  }
 }
 scene.focus({preventScroll:true})
}

export function album(root,earned){
 const count=g=>trophies.filter(t=>t.grade===g&&earned.has(t.id)).length
 root.innerHTML=`<section class="album">
  <header><h1>トロフィー</h1><button data-nav="library">もどる</button></header>
  <div class="ledger"><strong>全体　${earned.size}/${total}　獲得率 ${(100*earned.size/total).toFixed(1)}%</strong>
  ${grades.map((label,i)=>`<span>${label} ${count(i)}/${trophies.filter(t=>t.grade===i).length}</span>`).reverse().join('')}</div>
  <div class="filters"><select aria-label="等級"><option value="">すべての等級</option>${grades.map((g,i)=>`<option value="${i}">${g}</option>`).join('')}</select>
  <select aria-label="獲得状況"><option value="">すべての記録</option><option>獲得済み</option><option>未獲得</option></select></div>
  <div class="entries"></div></section>`
 const [grade,state]=root.querySelectorAll('select')
 function draw(){
  root.querySelector('.entries').innerHTML=trophies.map(({id,grade:g,name,condition,requiresAbilities})=>{
   const at=earned.get(id),status=at?'獲得済み':'未獲得'
   if(grade.value&&+grade.value!==g||state.value&&state.value!==status)return ''
   return `<details><summary><i class="cup-icon rank${g} ${at?'':'locked'}"></i>
   <span><small>${String(id).padStart(2,'0')}　${grades[g]}　${status}</small><br>${name}</span></summary>
   <p>${condition}${requiresAbilities?'（特殊能力あり）':''}<br>初回獲得日時　${at?new Date(at).toLocaleString('ja-JP'):'―'}</p></details>`
  }).join('')||'<p>該当するトロフィーはありません。</p>'
 }
 grade.onchange=state.onchange=draw
 draw()
}

const awardSound='special'
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
export async function celebrate(queue){
 if(!queue.length)return
 const modal=document.createElement('dialog')
 modal.className='prizes'
 modal.setAttribute('aria-label','トロフィー獲得！')
 document.body.append(modal)
 modal.oncancel=e=>e.preventDefault()
 modal.showModal()
 try{
  await delay(650)
  for(const {grade,name} of queue){
   const label='「'+name+'」'
   modal.innerHTML=`<div class="prize rank${grade}" role="status">
   <b style="font-size:${Math.min(5.1,65/label.length)}cqw">${label}</b>
   ${Array.from({length:4+grade*4},(_,i)=>`<i style="left:${17+i*29%66}%;top:${24+i*13%30}%;animation-delay:-${i*.17}s">✦</i>`).join('')}</div>`
   sound(awardSound)
   await new Promise(resolve=>{
    const timer=setTimeout(resolve,grade===3?5300:3300)
    const skip=()=>{clearTimeout(timer);resolve()}
    modal.onclick=skip
    modal.onkeydown=e=>{
     e.preventDefault()
     if(!e.repeat&&['Enter',' '].includes(e.key))skip()
    }
   })
   modal.firstChild.classList.add('fade')
   await delay(300)
  }
 }finally{
  modal.close()
  modal.remove()
 }
}
