import {loading} from './loading.js'; 
import {unlockAudio} from './audio.js';

export function playEnding({sound,volume},fadeMs=0){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');
  dialog.className='ending-movie';
  dialog.setAttribute('aria-label','エンディング');
  dialog.innerHTML='<video playsinline preload="auto" hidden></video><button class="play" hidden>▶ 再生</button><button class="skip">スキップ ▶▶</button>';
  const video=dialog.querySelector('video'),play=dialog.querySelector('.play');
  const unmute=document.createElement('button');
  unmute.className='unmute';
  unmute.textContent='音をオン';
  dialog.append(unmute);
  let source,gain;
  function syncAudio(){
   const enabled=sound&&volume>0;
   const context=enabled?unlockAudio():null;
   if(context&&!source){
    try{
     const node=context.createGain();
     source=context.createMediaElementSource(video);
     source.connect(node).connect(context.destination);
     gain=node;
    }catch(error){console.warn('Using native video audio',error)}
   }
   video.muted=!enabled;
   video.volume=gain?1:volume;
   if(gain)gain.gain.value=volume;
   unmute.hidden=enabled&&(!gain||gain.context.state==='running');
   gain?.context.addEventListener('statechange',updateButton);
  }
  function updateButton(){unmute.hidden=gain.context.state==='running'}
  unmute.onclick=()=>{sound=true;volume=volume||.4;syncAudio()};
  function finish(){
   if(!dialog.open)return;
   video.pause();
   gain?.context.removeEventListener('statechange',updateButton);
   source?.disconnect();
   gain?.disconnect();
   video.removeAttribute('src');
   video.load();
   dialog.close();
   dialog.remove();
   resolve();
  }
  function failed(){
   if(!dialog.open)return;
   play.hidden=false;
   play.textContent='再生できませんでした。もう一度再生';
   play.onclick=()=>{video.load();start()};
  }
  async function start(){
   syncAudio();
   play.hidden=true;
   video.hidden=false;
   try{await loading(video.play())}
   catch(error){
    if(error.name==='NotAllowedError'){
     play.hidden=false;
     play.focus();
    }else failed();
   }
  }
  play.onclick=start;
  dialog.querySelector('.skip').onclick=finish;
  dialog.oncancel=event=>{event.preventDefault();finish()};
  video.onended=finish;
  document.body.append(dialog);
    dialog.showModal();
  // A modal is above the document stacking context.
  const panel=document.getElementById('game-loading');
  if(panel){
   dialog.append(panel);
   dialog.addEventListener('close',()=>document.body.append(panel),{once:true});
  }
  video.src=new URL('../assets/story/ending.mp4',import.meta.url);
  if(fadeMs){
   dialog.animate([{opacity:0},{opacity:1}],{duration:fadeMs,easing:'ease-in-out'});
  }
  // Keep playback within the user gesture that closed the dialogue.
  start();
 });
}
