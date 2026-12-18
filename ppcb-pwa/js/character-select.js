import {sound} from './audio.js';

export const selectionCharacters = [
 ['正良ジンタ','01_jinta.png','まだまだ初心者。\nいろいろなわざを使って戦うぞ！'],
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

export function mountCharacterSelect(root,{onStart,onBack}){
 root.innerHTML=`<section class="character-select" aria-label="フリーバトルのキャラクター選択"><div class="selection-layout"><section class="selection-board" aria-labelledby="selection-heading"><h1 id="selection-heading"><i class="selection-pin"></i>キャラクターを えらんでください<i class="selection-pin"></i></h1><div class="selection-cards">${selectionCharacters.map((c,i)=>`<button type="button" class="selection-card" data-character="${c.id}" aria-pressed="false" style="--pin:${['#da8180','#7da3cb','#dec368','#d98589','#dc8e83','#d8b761','#87a4cd'][i]}"><i class="selection-pin" aria-hidden="true"></i><img src="${c.image}" alt="" draggable="false"><span>${c.name}</span></button>`).join('')}</div></section><aside class="selection-paper" aria-label="キャラクター詳細"><div class="selection-detail" aria-live="polite"></div></aside></div><button type="button" class="selection-back">← もどる</button></section>`;
 const screen=root.firstElementChild,detail=screen.querySelector('.selection-detail'),cards=[...screen.querySelectorAll('[data-character]')];
 const frame=document.createElement('div');frame.className='selection-frame';root.append(frame);frame.append(screen);
 const controller=new AbortController(),timers=new Set();let selected=null,locked=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function later(fn,ms){const t=setTimeout(()=>{timers.delete(t);fn()},ms);timers.add(t);}
 function draw(){
  if(!selected){detail.innerHTML='<div class="selection-empty"><h2>だれと たいせんする？</h2><p>すきなキャラクターを<br>えらんでね！</p></div>';return;}
  detail.innerHTML=`<div class="selection-profile"><figure><img src="${selected.image}" alt="${selected.name}"><figcaption>${selected.name}</figcaption></figure><div class="selection-tactics"><h2>とくちょう</h2><p>${selected.tactics.replaceAll('\n','<br>')}</p></div></div><div class="selection-confirm"><p>このキャラと<br>たいせんしますか？</p><div class="selection-answers"><button type="button" class="selection-yes">はい</button><button type="button" class="selection-no">いいえ</button></div></div>`;
 }
 function choose(c){selected=c;cards.forEach(b=>{const active=Number(b.dataset.character)===c?.id;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))});draw();detail.getAnimations().forEach(a=>a.cancel());if(!reduced)detail.animate([{opacity:0},{opacity:1}],{duration:180});}
 screen.addEventListener('click',e=>{
  if(locked)return;
  const card=e.target.closest('[data-character]');
  if(card){sound('button');choose(selectionCharacters[Number(card.dataset.character)-1]);}
  if(e.target.closest('.selection-no')){sound('cancel');const previous=selected;choose(null);cards[previous.id-1].focus({preventScroll:true});}
  if(e.target.closest('.selection-back')){sound('cancel');onBack();}
  if(e.target.closest('.selection-yes')&&selected){locked=true;sound('button');screen.setAttribute('aria-busy','true');screen.querySelector('.selection-yes').classList.add('accepted');screen.querySelectorAll('button').forEach(b=>b.disabled=true);const id=selected.id;later(()=>screen.classList.add('leaving'),reduced?0:160);later(()=>onStart(id),reduced?0:380);}
 },{signal:controller.signal});
 draw();return ()=>{controller.abort();timers.forEach(clearTimeout)};
}
