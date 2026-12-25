import {loading} from './loading.js'; 
import {preloadSelectionImages} from './character-select.js';
import {menuIcons as icons,crayonDefinitions,freeBattleIcon} from './menu-icons.js';
import {menuCharacters as characters,menuItems} from './menu-config.js';
import {sound} from './audio.js';
const loaded=new Map();
function imageFor(key){const src=characters[key].image;return src&&loaded.get(src)!==false?src:characters.guide.image;}
const menuSources=new Set([
 ...Object.values(characters).map(c=>c.image).filter(Boolean),freeBattleIcon,
 'assets/menu/logo.png','assets/menu/story-art.webp','assets/story/backgrounds/classroom_day.png'
]);
async function prepareMenuImage(src){
 const img=new Image();
 img.src=src;
 try{await img.decode();loaded.set(src,img)}
 catch{loaded.set(src,false)}
}
export const menuReady=Promise.all([
 ...Array.from(menuSources,prepareMenuImage),
 document.fonts.load('16px "Menu Yomogi"').catch(()=>{})
]);
function crayonLetters(text){return [...text].map(letter=>'<span class="crayon-letter">'+letter+'</span>').join('')} 
export function mountMenu(root,navigate){
 root.innerHTML=`<section class="chalk-menu" aria-label="メインメニュー"><img class="menu-logo" src="assets/menu/logo.png" alt="パンパンチャージバトル"><h1 class="chalk-heading">${crayonLetters('メニュー')}</h1><div class="menu-guide"><p class="menu-speech" aria-live="polite"></p><div class="menu-portrait"><img alt="" draggable="false"></div></div><nav class="paper-grid" aria-label="あそびを選ぶ">${menuItems.map(([key,label,icon,color,magnet])=>`<button class="paper-card" data-menu="${key}" style="--crayon:${color};--magnet:${magnet}"><i class="magnet" aria-hidden="true"></i><svg viewBox="0 0 100 100" aria-hidden="true">${icons[icon]}</svg><span class="crayon-label">${crayonLetters(label)}</span></button>`).join('')}</nav><div class="chalk-tray"><i></i><i></i><i></i><a class="menu-eraser" href="developer.html" aria-label="開発者モード"></a></div></section>`;
 const board=root.firstElementChild,portrait=board.querySelector('.menu-portrait img'),speech=board.querySelector('.menu-speech'),buttons=[...board.querySelectorAll('[data-menu]')];
 board.insertAdjacentHTML('afterbegin',crayonDefinitions);
 const frame=document.createElement('div');frame.className='menu-frame';root.append(frame);frame.append(board);
 const controller=new AbortController(),opts={signal:controller.signal},timers=new Set(),coarse=matchMedia('(hover: none), (pointer: coarse)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let disposed=false,locked=false,current='guide',switchTimer,introTimer,index=0,touch=coarse.matches;
 function later(fn,ms){const t=setTimeout(()=>{timers.delete(t);if(!disposed)fn()},ms);timers.add(t);return t;}
 function cancel(t){clearTimeout(t);timers.delete(t);}
 const textMeasure=document.createElement('canvas').getContext('2d');
 function fitSpeech(){
  if(disposed||!speech.textContent)return;
  const unit=frame.clientWidth/100,length=[...speech.textContent].length;
  let size=unit*(length<=14?2.4:length<=18?2.05:1.65);
  speech.style.fontSize=size+'px';
  const style=getComputedStyle(speech),width=speech.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),height=speech.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
  // Short lines stay on one line, with extra breathing room at either end.
  if(length<=14&&textMeasure){textMeasure.font=`${style.fontWeight} ${size}px ${style.fontFamily}`;size*=Math.min(1,width*.94/textMeasure.measureText(speech.textContent).width);}
  // Keep generous vertical space for wrapped dialogue, including fallback fonts.
  const range=document.createRange();range.selectNodeContents(speech);
  for(let i=0;i<12;i++){speech.style.fontSize=size+'px';const bounds=range.getBoundingClientRect();if(bounds.width<=width*.98&&bounds.height<=height*.9)break;size*=.96;}
 }
 function draw(key){const c=characters[key];portrait.src=imageFor(key);portrait.alt=key==='settings'&&imageFor(key)===characters.guide.image?'川上守（設定の案内役）':c.name;portrait.style.setProperty('--scale',c.scale);portrait.style.setProperty('--x',c.x+'%');portrait.style.setProperty('--y',c.y+'%');speech.textContent=c.line;fitSpeech();portrait.classList.remove('changing');}
 const speechResize=new ResizeObserver(fitSpeech);speechResize.observe(frame);
 document.fonts.ready.then(()=>{if(!disposed)fitSpeech()});
 portrait.addEventListener('error',()=>{if(portrait.getAttribute('src')!==characters.guide.image)portrait.src=characters.guide.image},opts);
 function present(key,immediate=false){cancel(switchTimer);buttons.forEach(b=>b.classList.toggle('highlight',b.dataset.menu===key));const same=portrait.getAttribute('src')===imageFor(key);current=key;if(immediate||same||reduced.matches){draw(key);return;}portrait.classList.add('changing');switchTimer=later(()=>draw(key),100);}
 function stopIntro(){cancel(introTimer);}
 function restart(){stopIntro();index=0;if(touch&&!locked&&!document.hidden){introTimer=later(function tick(){if(document.hidden||locked)return;const sequence=['guide','story','free','encyclopedia','tutorial','settings','guide'];present(sequence[index]);index=(index+1)%sequence.length;introTimer=later(tick,5000)},5000)}}
 function preview(key){if(locked)return;stopIntro();present(key);sound('hover');}
 board.addEventListener('pointerover',e=>{if(e.pointerType==='touch'||locked)return;touch=false;const b=e.target.closest('[data-menu]');if(b&&!b.contains(e.relatedTarget))preview(b.dataset.menu)},opts);
 board.addEventListener('pointerout',e=>{if(e.pointerType==='touch'||locked)return;const b=e.target.closest('[data-menu]');if(!b||b.contains(e.relatedTarget))return;const next=e.relatedTarget?.closest?.('[data-menu]');if(!next&&!board.querySelector('[data-menu]:focus-visible'))present('guide')},opts);
 board.addEventListener('pointerdown',e=>{touch=e.pointerType==='touch';stopIntro();if(!e.target.closest('[data-menu]'))restart()},opts);
 board.addEventListener('focusin',e=>{const b=e.target.closest('[data-menu]');if(b&&b.matches(':focus-visible')){touch=false;preview(b.dataset.menu)}},opts);
 board.addEventListener('focusout',e=>{if(!locked&&!e.relatedTarget?.closest?.('[data-menu]'))present('guide')},opts);
 board.addEventListener('click',async e=>{const b=e.target.closest('[data-menu]');if(!b||locked)return;locked=true;stopIntro();present(b.dataset.menu,true);sound('menuConfirm');b.classList.add('confirmed');board.setAttribute('aria-busy','true');if(b.dataset.menu==='free'){try{await loading(preloadSelectionImages())}catch{if(disposed)return;locked=false;b.classList.remove('confirmed');board.removeAttribute('aria-busy');speech.textContent='画像を読み込めませんでした。もういちど選んでね。';fitSpeech();restart();return;}if(disposed)return;} 
  const records=b.dataset.menu==='encyclopedia';
  const hold=records?100:400,fade=records?150:300;
  if(records&&!reduced.matches)board.style.transitionDuration=fade+'ms';
  later(()=>board.classList.add('leaving'),reduced.matches?0:hold);
  later(()=>navigate(b.dataset.menu),reduced.matches?0:hold+fade)},opts);
 document.addEventListener('visibilitychange',()=>{stopIntro();if(!document.hidden&&!locked){present('guide',true);restart()}},opts);
 coarse.addEventListener('change',()=>{touch=coarse.matches;restart()},opts);
 draw('guide');restart();menuReady.then(()=>{if(!disposed){draw(current);const src='assets/records/library.png';if(!loaded.get(src))prepareMenuImage(src)}});
 return ()=>{disposed=true;controller.abort();speechResize.disconnect();timers.forEach(clearTimeout);timers.clear()};
}
