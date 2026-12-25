import {loading} from './loading.js'; 
import {settings,saveSettings} from './settings.js';
import {sound,unlockAudio} from './audio.js';

// Reference video alignment: theme offset 7.328s, title cut about 7.63s.
// 0.30s is provisional until the vocal onset is confirmed by listening.
export const STARTUP_CONFIG=Object.freeze({vocalStart:0.30, fadeMs:500, mediaTimeoutMs:12000});
const base='assets/startup/';
const states=['SOUND_SELECT','DISCLAIMER','OPENING','TITLE_INTRO','TITLE','MENU'];
const preparedImages=new Map();
function prepareImage(name){
 if(preparedImages.has(name))return preparedImages.get(name);
 const img=new Image();img.alt='';img.draggable=false;img.style.visibility='hidden';
 const asset={img,ready:null};
 asset.ready=new Promise(resolve=>{
  let finished=false;
  const done=ok=>{if(finished)return;finished=true;clearTimeout(timeout);img.onload=img.onerror=null;img.style.visibility=ok?'visible':'hidden';resolve(ok);};
  const timeout=setTimeout(()=>done(false),STARTUP_CONFIG.mediaTimeoutMs);
  img.onload=()=>img.decode().then(()=>done(true),()=>done(false));img.onerror=()=>done(false);
  img.src=base+name+(name==='title.png'?'?v=9918':'');
 });
 preparedImages.set(name,asset);return asset;
}
for(const name of ['sound-select.png','disclaimer.png','title.png'])prepareImage(name);

// One owner for startup listeners, timers, animation frames and media.
export function startStartup({onMenu,menuReady,titleOnly=false}){
 const root=document.createElement('section');root.className='startup';root.setAttribute('aria-label','起動演出');
 const background=[...document.querySelectorAll('body > header,body > main,body > footer')].map(el=>[el,el.inert]);
 background.forEach(([el])=>el.inert=true);
 document.body.append(root);document.body.classList.add('startup-active');
 const video=document.createElement('video'),theme=document.createElement('audio');
 video.src=base+'opening-cutin-full.mp4?v=9919';theme.src=base+'theme.mp3';video.preload=theme.preload='auto';
 video.playsInline=true;video.setAttribute('webkit-playsinline','');video.disablePictureInPicture=true;video.controls=false;theme.loop=true;
 let state,locked=false,disposed=false,timers=[],frames=[],listeners=[],gain=1,lastProgress=performance.now(),lastTime=-1;
 const preparations=[];
 function prepareMedia(media){
  if(media.readyState>=3||media.error)return Promise.resolve();
  return new Promise(resolve=>{
   const done=()=>{clearTimeout(timeout);media.removeEventListener('canplay',done);media.removeEventListener('error',done);resolve();};
   const timeout=setTimeout(done,STARTUP_CONFIG.mediaTimeoutMs);
   media.addEventListener('canplay',done);media.addEventListener('error',done);preparations.push(done);
  });
 }
 const sources=[];
 let audioContext;
 function unlockMedia(){
  // Build the media graph in the same trusted gesture and context as the SFX.
  audioContext=unlockAudio();if(!audioContext||sources.length)return;
  for(const media of [video,theme]){try{const source=audioContext.createMediaElementSource(media),node=audioContext.createGain();source.connect(node).connect(audioContext.destination);sources.push({media,source,node});}catch{}}
  sync();
 }
 function sync(){for(const media of [video,theme]){const routed=sources.find(entry=>entry.media===media);media.muted=!settings.sound;media.volume=routed?1:Math.max(0,Math.min(1,settings.volume*gain));if(routed)routed.node.gain.value=settings.sound?gain*settings.volume:0;}}
 sync();
 const later=(fn,ms)=>{const id=setTimeout(fn,ms);timers.push(id);return id;};
 const listen=(target,event,fn)=>{target.addEventListener(event,fn);listeners.push(()=>target.removeEventListener(event,fn));};
 function clear(){timers.forEach(clearTimeout);frames.forEach(cancelAnimationFrame);listeners.forEach(fn=>fn());timers=[];frames=[];listeners=[];}
 function enter(next){clear();state=next;locked=false;root.dataset.state=next;document.querySelector('#app').dataset.startupState=next;root.style.transition='none';root.style.opacity='1';root.replaceChildren();gain=1;sync();listen(window,'panpan-settings-change',sync);}
 function image(name,ratio){const art=document.createElement('div');art.className='startup-art';art.style.setProperty('--ratio',ratio);art.append(prepareImage(name).img);root.append(art);return art;}
 function button(art,name,cls,fn){const b=document.createElement('button');b.className='startup-button '+cls;b.setAttribute('aria-label',name);b.type='button';b.onclick=e=>{e.stopPropagation();if(!locked)fn(b);};art.append(b);return b;}
 function soundGlow(art){
  // Trace the supplied artwork, including the ribbons and cap above each pill.
  // This is an effect mask only; the original image remains untouched.
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 1536 1024');svg.setAttribute('aria-hidden','true');svg.classList.add('startup-sound-glow');
  for(const [choice,d] of [
   ['on','M 321 350 H 410 C 414 323 436 333 453 348 L 474 349 C 510 337 553 336 584 346 C 600 323 620 323 630 349 H 1208 A 150 150 0 0 1 1208 650 H 321 A 150 150 0 0 1 321 350 Z'],
   ['off','M 312 658 H 487 C 504 643 536 637 562 642 C 593 643 620 649 641 658 H 1217 A 152 152 0 0 1 1217 962 H 312 A 152 152 0 0 1 312 658 Z']
  ]){const path=document.createElementNS(ns,'path');path.setAttribute('d',d);path.dataset.choice=choice;svg.append(path);}
  art.append(svg);
 }
 function interaction(fn){listen(root,'click',()=>{if(!locked)fn();});listen(window,'keydown',e=>{if(['Enter',' '].includes(e.key)&&!e.repeat&&!locked){e.preventDefault();fn();}});}
 function fade(next,media,white=false){if(locked)return;locked=true;if(white){const cover=document.createElement('div');cover.className='startup-white-fade';root.append(cover);void cover.offsetWidth;cover.style.transition=`opacity ${STARTUP_CONFIG.fadeMs}ms linear`;cover.style.opacity='1';}else{const opacity=Number(getComputedStyle(root).opacity);root.style.transition='none';root.style.opacity=String(opacity);void root.offsetWidth;root.style.transition=`opacity ${STARTUP_CONFIG.fadeMs}ms linear`;root.style.opacity='0';}const start=performance.now();
  function tick(now){gain=Math.max(0,1-(now-start)/STARTUP_CONFIG.fadeMs);sync();if(gain>0)frames.push(requestAnimationFrame(tick));}if(media)frames.push(requestAnimationFrame(tick));
  later(()=>{if(media){media.pause();media.currentTime=0;}next();},STARTUP_CONFIG.fadeMs);
 }
 function play(media,onFail){sync();audioContext?.resume().catch(()=>{});try{media.play()?.catch(()=>{if(!disposed&&!locked)onFail();});}catch{onFail();}}
 function watch(media,onFail){lastProgress=performance.now();lastTime=-1;const poll=()=>{if(media.currentTime!==lastTime&&!media.paused){lastTime=media.currentTime;lastProgress=performance.now();}if(performance.now()-lastProgress>STARTUP_CONFIG.mediaTimeoutMs){onFail();return;}later(poll,250);};later(poll,250);listen(media,'error',onFail);}
 async function opening(){await loading(prepareMedia(video));if(disposed)return;enter('OPENING');root.append(video);video.currentTime=0;video.loop=false;const finish=()=>{if(state==='OPENING'&&!locked)fade(title,video,true);};interaction(finish);listen(video,'ended',()=>{if(!locked){video.pause();title();}});watch(video,finish);play(video,finish);}
 async function disclaimer(){await loading(prepareImage('disclaimer.png').ready);if(disposed)return;enter('DISCLAIMER');image('disclaimer.png','1440 / 1080');root.style.opacity='0';root.style.transition='opacity 500ms linear';void root.offsetWidth;root.style.opacity='1';interaction(()=>fade(opening));later(()=>fade(opening),3500);}
 async function title(){video.pause();enter('TITLE_INTRO');locked=true;await loading(Promise.all([prepareImage('title.png').ready,prepareMedia(theme),menuReady]));if(disposed||state!=='TITLE_INTRO')return;locked=false;theme.currentTime=0;let failureHandled=false;const failed=()=>{if(state==='TITLE_INTRO'&&!locked&&!failureHandled){failureHandled=true;theme.pause();later(reveal,STARTUP_CONFIG.vocalStart*1000);}};
  function reveal(){if(state!=='TITLE_INTRO'||locked)return;enter('TITLE');const art=image('title.png','1536 / 1024');const start=button(art,'ゲームをはじめる','startup-start',b=>{if(locked)return;b.classList.add('selected');sound('titleConfirm');fade(finish,theme);});
   listen(start,'pointerenter',e=>{if(!locked&&e.pointerType==='mouse')sound('hover');});
  }
  function tick(){if(state!=='TITLE_INTRO'||locked)return;if(theme.currentTime>=STARTUP_CONFIG.vocalStart&&!theme.paused)reveal();else frames.push(requestAnimationFrame(tick));}
  watch(theme,failed);play(theme,failed);frames.push(requestAnimationFrame(tick));
 }
 function finish(){if(disposed)return;enter('MENU');disposed=true;clear();preparations.forEach(done=>done());for(const media of [video,theme]){media.pause();media.removeAttribute('src');media.load();}for(const {source,node} of sources){source.disconnect();node.disconnect();}onMenu();root.remove();background.forEach(([el,inert])=>el.inert=inert);document.body.classList.remove('startup-active');}
 function choose(enabled,b){locked=true;settings.sound=enabled;if(enabled&&settings.volume===0)settings.volume=.4;saveSettings();sync();unlockMedia();
  // Prime both elements inside the trusted user gesture. No sound leaks from OFF.
  for(const media of [video,theme]){try{const p=media.play();media.pause();p?.catch(()=>{});}catch{}}
  b.closest('.startup-art').dataset.soundChoice=enabled?'on':'off';b.classList.add('selected');if(enabled)sound('button');later(()=>{locked=false;fade(disclaimer);},180);
 }
 if(titleOnly){unlockMedia();title();}
 else{enter(states[0]);locked=true;const art=image('sound-select.png','1536 / 1024');button(art,'サウンドON','startup-on',b=>choose(true,b));button(art,'サウンドOFF','startup-off',b=>choose(false,b));soundGlow(art);loading(prepareImage('sound-select.png').ready).then(()=>{if(!disposed&&state==='SOUND_SELECT')locked=false;});}
 return {get state(){return state;}};
}
