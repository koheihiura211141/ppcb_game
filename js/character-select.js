import {configure,mountLoadout} from './ability-ui.js'
import {kits,describe} from './abilities.js';
import {sound,bindSelectionSounds} from './audio.js';

export const selectionCharacters = [
 ['正良ジンタ','01_jinta.png','まだまだ初心者。\n行動が読めないから一番戦いにくいかも！？'],
 ['日向ヒカル','02_hikaru.png','チャージがたまるとすぐにこうげき！\nどんどん攻めてくるぞ！'],
 ['藤本シゲオ','03_shigeo.png','こうげきされるのがこわいので、ガードをよく使う。\nすきを見つけて攻めよう！'],
 ['瀬村ツキコ','04_tsukiko.png','チャージをたくさんためて、必殺技をねらってくる。\n必殺技を出される前に止めよう！'],
 ['柴山タケシ','05_takeshi.png','強こうげきが大好きなパワータイプ。\nチャージ中にねらわれないように注意！'],
 ['白原クリス','06_chris.png','相手のチャージ数や状況を見ながら、れいせいに戦う。\nこうげきもガードも得意な強敵！'],
 ['姉','07_sister.png','どんな状況にも対応する最強の相手。\nこちらの行動を読んでくることもあるぞ！']
].map(([name,image,tactics],i)=>({id:i+1,name,image:'assets/selection/'+image,tactics}));

let preloadTask;
// Retain decoded images for subsequent visits as well as the first transition.
const selectionImages=[];
export function preloadSelectionImages(){
 return preloadTask??=Promise.all(selectionCharacters.map(async c=>{
  const image=new Image();image.src=c.image;
  await image.decode();selectionImages.push(image);
 })).catch(error=>{preloadTask=null;throw error});
}

export function mountCharacterSelect(root,{onStart,onBack,owned=[null,null,null]}){
 root.innerHTML=`<section class="character-select" aria-label="フリーバトルのキャラクター選択"><div class="selection-layout"><section class="selection-board" aria-labelledby="selection-heading"><h1 id="selection-heading"><i class="selection-pin"></i>キャラクターを えらんでください<i class="selection-pin"></i></h1><div class="selection-cards">${selectionCharacters.map((c,i)=>`<button type="button" class="selection-card" data-character="${c.id}" aria-pressed="false" style="--pin:${['#da8180','#7da3cb','#dec368','#d98589','#dc8e83','#d8b761','#87a4cd'][i]}"><i class="selection-pin" aria-hidden="true"></i><img src="${c.image}" alt="" draggable="false"><span>${c.name}</span></button>`).join('')}</div></section><aside class="selection-paper" aria-label="キャラクター詳細"><div class="selection-detail" aria-live="polite"></div></aside></div><div class="selection-footer"><button type="button" class="selection-back">← もどる</button><div class="selection-options"></div></div></section>`;
 const screen=root.firstElementChild,detail=screen.querySelector('.selection-detail'),cards=[...screen.querySelectorAll('[data-character]')];
 const frame=document.createElement('div');frame.className='selection-frame';root.append(frame);frame.append(screen);
 const controller=new AbortController(),timers=new Set();let enabled=false,selected=null,locked=false;
 bindSelectionSounds(screen,controller.signal);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function later(fn,ms){const t=setTimeout(()=>{timers.delete(t);fn()},ms);timers.add(t);}
 const options=screen.querySelector('.selection-options')
 options.innerHTML=`<div class="skill-choice" role="radiogroup" aria-label="特殊能力">特殊能力
  <button type="button" data-skill="0" role="radio" aria-checked="false">あり</button>
  <button type="button" data-skill="1" role="radio" aria-checked="true">なし</button>
 </div>`
 const choice=options.firstElementChild
 const setup=document.createElement('button')
 setup.textContent='主人公設定'
 setup.dataset.configure=''
 choice.append(setup)
 const editor=document.createElement('dialog')
 editor.className='skill-paper skill-editor'
 frame.append(editor)
 setup.onclick=()=>configure(editor,owned,undefined,refreshLoadout)
 const info=document.createElement('button')
 info.type='button';info.dataset.info='';info.textContent='説明'
 const empty=document.createElement('div')
 empty.className='selection-empty'
 empty.innerHTML='<h2>だれと たいせんする？</h2><p>すきなキャラクターを<br>えらんでね！</p>'
 detail.append(empty)
 const profile=document.createElement('div')
 profile.className='selection-profile'
 profile.innerHTML='<figure><img alt=""><figcaption></figcaption></figure><div class="selection-tactics"><h2>とくちょう</h2><p></p></div>'
 const confirm=document.createElement('div')
 confirm.className='selection-confirm'
 confirm.innerHTML=`<dialog class="skill-paper"><form method="dialog"><button>閉じる</button></form><div></div></dialog>
  <p>このキャラと<br>たいせんしますか？</p>
  <div class="selection-answers"><button type="button" class="selection-yes">はい</button><button type="button" class="selection-no">いいえ</button></div>`
 const dialog=confirm.querySelector('dialog')
 const loadout=document.createElement('div')
 loadout.className='hero-loadout'
 const refreshLoadout=mountLoadout(loadout,editor,owned)
 confirm.prepend(loadout)
 function setSkills(value){
  enabled=value
  setup.hidden=!enabled
  loadout.hidden=!enabled
  for(const button of choice.querySelectorAll('[data-skill]')){
   button.setAttribute('aria-checked',String(enabled===(button.dataset.skill==='0')))
  }
  info.disabled=!enabled
  info.style.visibility=enabled?'visible':'hidden'
 }
 setSkills(false)
 function choose(c){
  if(selected===c)return
  selected=c
  for(const b of cards){
   const active=Number(b.dataset.character)===c?.id
   b.classList.toggle('selected',active)
   b.setAttribute('aria-pressed',String(active))
  }
  if(!c){
   info.remove()
   options.append(choice)
   detail.replaceChildren(empty)
   return
  }
  // Keep the buttons mounted while switching opponents, even during the fade.
  if(confirm.parentNode!==detail){
   choice.append(info,setup)
   confirm.prepend(choice)
   detail.replaceChildren(profile,confirm)
  }
  const portrait=profile.querySelector('img')
  portrait.src=c.image;portrait.alt=c.name
  profile.querySelector('figcaption').textContent=c.name
  profile.querySelector('p').innerHTML=c.tactics.replaceAll('\n','<br>')
  profile.getAnimations().forEach(a=>a.cancel())
  if(!reduced)profile.animate([{opacity:0},{opacity:1}],{duration:180})
 }
 screen.addEventListener('click',e=>{
  if(locked)return
  const button=e.target.closest('button')
  if(!button||button.disabled)return
  if(button.hasAttribute('data-skill')){
   setSkills(button.dataset.skill==='0')
   sound('button')
  }else if(button===info&&enabled&&selected){
   dialog.querySelector('div').innerHTML=kits[selected.id].map(describe).join('')
   dialog.showModal()
  }else if(button.hasAttribute('data-character')){
   choose(selectionCharacters[Number(button.dataset.character)-1])
   sound('button')
  }else if(button.matches('.selection-no')&&selected){
   const previous=selected
   choose(null)
   cards[previous.id-1].focus({preventScroll:true})
   sound('cancel')
  }else if(button.matches('.selection-back')){
   sound('back');onBack()
  }else if(button.matches('.selection-yes')&&selected){
   locked=true
   screen.setAttribute('aria-busy','true')
   button.classList.add('accepted')
   screen.querySelectorAll('button').forEach(b=>b.disabled=true)
   const id=selected.id
   later(()=>screen.classList.add('leaving'),reduced?0:160)
   later(()=>onStart(id,enabled),reduced?0:380)
   sound('button')
  }
 },{signal:controller.signal})
 return ()=>{controller.abort();timers.forEach(clearTimeout)}
}
