import {sound} from './audio.js';
import {settings} from './settings.js';
// Scene content and assets are deliberately independent of the renderer.
export async function loadStory(){
 const read=async path=>{const r=await fetch(new URL('../'+path,import.meta.url),{cache:'no-cache'});if(!r.ok)throw Error(path);return r.json()};
 const [assets,story]=await Promise.all([read('data/story/assets.json'),read('data/story/scenes.json')]);
 return {assets,...story};
}

function imagePath(slot,assets){const character=assets.characters?.[slot.character];const key=String(slot.expression??'normal');return character?.expressions?.[/^[1-9]$/.test(key)?key.padStart(2,'0'):key]}
export async function prepareDialogue(scene,lines,assets){
 const paths=new Set();
 for(const line of lines){
  paths.add(assets.backgrounds?.[line.background??scene.background]);
  for(const position of ['left','center','right']){
   if(line[position])paths.add(imagePath(line[position],assets));
  }
 }
 return Promise.all([...paths].filter(Boolean).map(async src=>{
  const image=new Image();
  image.src=src;
  await image.decode();
  return image;
 }));
}
export function mountDialogue(host,scene={},assets={},onComplete=()=>{},options={}){
 const lines=(scene.dialogues||[]).filter(d=>typeof d.text==='string'&&d.text.length);
 let disposed=false,finished=false,timer,index=0,page=0,shown=0,pages=[],lastInput=-Infinity;
 const abort=new AbortController(),signal=abort.signal;
 const previousFocus=document.activeElement;
 const root=document.createElement('section');root.className='dialogue-scene';root.tabIndex=0;root.setAttribute('aria-label','会話：クリック・Enter・Spaceで進む');
 root.innerHTML='<div class="dialogue-background"></div><div class="dialogue-portraits"></div><div class="dialogue-box"><p class="dialogue-text"></p></div><div class="dialogue-name"></div><span class="dialogue-next" aria-hidden="true">▼</span><nav class="dialogue-controls"><button type="button">スキップ ▶▶</button></nav>';
 const el=s=>root.querySelector(s),text=el('.dialogue-text'),name=el('.dialogue-name'),mark=el('.dialogue-next');
 el('.dialogue-controls').insertAdjacentHTML('beforeend','<button type="button" class="dialogue-log-open" aria-haspopup="dialog">ログ</button>');
 root.insertAdjacentHTML('beforeend','<dialog class="dialogue-log" aria-label="会話ログ"><header>会話ログ<button type="button">閉じる</button></header><div tabindex="0"></div></dialog>');
 const log=el('.dialogue-log'),entries=log.querySelector('div');
 function openLog(){
  if(finished||log.open)return;
  clearTimeout(timer);
  const recent=lines.slice(Math.max(0,index-10),index);
  const visible=pages.slice(0,page).flat().join('')+text.textContent;
  if(visible)recent.push({speaker:lines[index].speaker,text:visible});
  entries.textContent=recent.length?'':'まだ会話はありません。';
  for(const line of recent.slice(-10)){
   const row=document.createElement('p');
   if(line.speaker){
    const speaker=document.createElement('strong');
    speaker.textContent=line.speaker;
    row.append(speaker);
   }
   row.append(line.text);
   entries.append(row);
  }
  log.showModal();
  entries.scrollTop=entries.scrollHeight;
 }
 el('.dialogue-log-open').addEventListener('click',openLog,{signal});
 log.querySelector('button').addEventListener('click',()=>log.close(),{signal});
 log.addEventListener('close',()=>{root.focus({preventScroll:true});tick()},{signal});
 log.addEventListener('keydown',e=>e.stopPropagation(),{signal});
 function dispose(){if(disposed)return;disposed=true;clearTimeout(timer);abort.abort();observer.disconnect();root.remove();if(previousFocus?.isConnected)previousFocus.focus()}
 async function finish(){
  if(disposed||finished)return;
  finished=true;clearTimeout(timer);
  if(options.beforeClose)await options.beforeClose();
  if(!disposed){dispose();onComplete()}
 }
 const observer=new ResizeObserver(()=>{if(!disposed&&lines[index])paginate(true)});
 if(!lines.length){queueMicrotask(finish);return dispose}
 host.append(root);root.focus({preventScroll:true});
 const measure=document.createElement('p');measure.className='dialogue-text dialogue-measure';measure.style.inset='auto';measure.style.height='auto';root.append(measure);
 function paginate(resize=false){
  clearTimeout(timer);
  const content=Array.from(lines[index].text),style=getComputedStyle(text),lineHeight=parseFloat(style.lineHeight);
  measure.style.width=text.clientWidth+'px';
  const capacity=Math.max(1,Math.min(3,Math.floor(text.clientHeight/lineHeight)));
  const oldOffset=resize?pages.slice(0,page).reduce((n,p)=>n+p.length,0):0;
  const revealedOffset=oldOffset+shown;
  pages=[];let current='';
  for(const char of content){
   measure.textContent=current+char;
   if(current&&measure.scrollHeight>capacity*lineHeight+1){
    // Keep closing punctuation with its preceding glyph, and opening punctuation with its following glyph.
    let carry='';if(/[、。，．！？!?）】」』〕〉》ぁぃぅぇぉっゃゅょー]/u.test(char)||/[（【「『〔〈《]$/u.test(current)){carry=Array.from(current).pop();current=current.slice(0,-carry.length)}
    if(current)pages.push(Array.from(current));current=carry+char;
   }else current+=char;
  }
  if(current)pages.push(Array.from(current));if(!pages.length)pages=[[]];
  page=0;let offset=0;while(page<pages.length-1&&offset+pages[page].length<=oldOffset){offset+=pages[page++].length}
  shown=resize?Math.min(Math.max(0,revealedOffset-offset),pages[page].length):0;paint();tick();
 }
 function paint(){text.textContent=pages[page].slice(0,shown).join('');mark.hidden=shown<pages[page].length;root.dataset.typing=String(mark.hidden)}
 function tick(){
  clearTimeout(timer);
  if(disposed||finished||log.open||shown>=pages[page].length)return;
  const base=options.characterMs??scene.characterMs??35;
  const speed=settings.dialogueSpeed;
  const delay=speed==='instant'?0:speed==='slow'?base*2:speed==='fast'?base/2:base;
  if(delay<=0){shown=pages[page].length;paint();return}
  timer=setTimeout(()=>{shown++;paint();tick()},delay);
 }
 window.addEventListener('panpan-settings-change',tick,{signal});

 function portraits(line){
  const layer=el('.dialogue-portraits');
  for(const position of ['left','center','right']){
   const slot=line[position],old=layer.querySelector('[data-position="'+position+'"]');
   const src=slot&&imagePath(slot,assets);
   if(old&&old.dataset.src===src){old.style.filter=line.activeSpeaker&&line.activeSpeaker!==position?'brightness(.65)':'';const defaults=assets.characters[slot.character];old.style.setProperty('--portrait-scale',Math.max(.1,Math.min(2,slot.scale??defaults.scale??1)));old.style.setProperty('--portrait-x',(slot.x??defaults.x??0)+'%');old.style.setProperty('--portrait-y',Math.max(0,slot.y??defaults.y??0)+'%');continue}
   if(old){old.style.left=getComputedStyle(old).left;old.style.opacity=0;old.addEventListener('transitionend',()=>old.remove(),{once:true,signal});old.dataset.position='leaving';if(!old.getAnimations().length)old.remove()}
   if(!src)continue;
   const img=document.createElement('img');img.alt='';img.dataset.position=position;img.dataset.src=src;
   const questionMark=slot.character==='mamoru'&&Number(slot.expression)===5;
   if((position==='left'&&!questionMark)||slot.character==='takeshi')img.style.transform='translateX(calc(-50% + var(--portrait-x,0%))) scaleX(-1)';
   const defaults=assets.characters[slot.character];
   // Some poses include more torso. Keep the crown at the same height when zooming.
   const zoom=defaults.expressionZoom?.[String(slot.expression??'normal').padStart(2,'0')]??1;
   if(zoom!==1){img.style.transformOrigin='center top';img.style.transform+=' scale('+zoom+')'}
   img.style.setProperty('--portrait-scale',Math.max(.1,Math.min(2,slot.scale??defaults.scale??1)));
   img.style.setProperty('--portrait-x',(slot.x??defaults.x??0)+'%');img.style.setProperty('--portrait-y',Math.max(0,slot.y??defaults.y??0)+'%');
   img.style.transitionDuration=Math.max(0,slot.fadeMs??180)+'ms';img.style.filter=line.activeSpeaker&&line.activeSpeaker!==position?'brightness(.65)':'';
   img.onload=()=>{
    if(disposed||img.dataset.position!==position)return;
    img.style.opacity=1;
    if(slot.runRight){
     const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
     const frames=reduced?[{opacity:1},{opacity:0}]:
      Array.from({length:9},(_,i)=>({translate:(i*7)+'cqw '+(i%2?-2:0)+'cqh'}));
     const exit=img.animate(frames,{delay:500,duration:reduced?150:600,fill:'forwards'});
     exit.finished.then(()=>img.remove(),()=>{});
    }
   };img.onerror=()=>img.remove();img.src=src;layer.append(img);
  }
 }
 function showLine(){const line=lines[index];
  if(line.sound)sound(line.sound);
  const bg=assets.backgrounds?.[line.background??scene.background];el('.dialogue-background').style.backgroundImage=bg?'url('+JSON.stringify(bg)+')':'none';name.textContent=line.speaker||'';name.hidden=!line.speaker;portraits(line);page=shown=0;paginate()}
 function advance(){if(disposed||document.querySelector('dialog[open]'))return;const now=performance.now();if(now-lastInput<150)return;lastInput=now;
  clearTimeout(timer);if(shown<pages[page].length){shown=pages[page].length;paint();return}
  if(page<pages.length-1){page++;shown=0;paint();tick();return}
  if(++index<lines.length)showLine();else finish();
 }
 root.addEventListener('click',e=>{if(e.target.closest('.dialogue-controls,.dialogue-log'))return;advance()},{signal});
 root.addEventListener('keydown',e=>{if(!['Enter',' '].includes(e.key)||e.target.closest('button'))return;e.preventDefault();e.stopPropagation();if(!e.repeat)advance()},{signal});
 el('button').addEventListener('click',e=>{e.stopPropagation();finish()},{signal});
 observer.observe(el('.dialogue-box'));showLine();document.fonts?.ready.then(()=>{if(!disposed)paginate(true)});return dispose;
}
