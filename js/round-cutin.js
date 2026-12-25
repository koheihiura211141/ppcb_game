import {loading} from './loading.js'; 
import {roundReady,sound} from './audio.js';

// Timing in milliseconds; placement is controlled by --round-cutin-bottom in CSS.
export const roundCutinTiming={enter:250,hold:1000,exit:250};
let images,ready,active;
export function preloadRoundCutins(){
 if(!ready){
  images=[1,2,3].map(round=>{const img=new Image();img.src=new URL(`../assets/ui/rounds/round${round}.png`,import.meta.url).href;return img});
  ready=Promise.all(images.map(img=>img.decode())).catch(error=>{ready=null;throw error});
 }
 return ready;
}
export function resetRoundCutin(){active?.cancel();active=null;}
export async function playRoundCutin(arena,round){
 if(active)return false;
 const playback={cancel(){playback.cancelled=true;playback.stopCue?.();playback.animation?.cancel();playback.image?.remove()}};
 active=playback;
 try{
  await loading(Promise.all([preloadRoundCutins(),roundReady]));
  if(playback.cancelled||!arena.isConnected)return false;
  const image=images[Math.min(3,Math.max(1,round))-1];
  playback.image=image;image.className='round-cutin';image.alt=`ラウンド${round}`;
  for(const animation of image.getAnimations())animation.cancel();
  if(playback.cancelled||!arena.isConnected)return false;
  arena.append(image);
  const {enter,hold,exit}=roundCutinTiming,total=enter+hold+exit;
  playback.animation=image.animate([
   {transform:'translateX(-100%)',offset:0,easing:'ease-out'},
   {transform:'translateX(0)',offset:enter/total,easing:'linear'},
   {transform:'translateX(0) scaleY(1)',offset:(enter+hold)/total,easing:'ease-in'},
   {transform:'translateX(0) scaleY(0)',offset:1}
  ],{duration:total,fill:'forwards'});
  playback.stopCue=sound('round');
  await playback.animation.finished;
  return !playback.cancelled&&arena.isConnected;
 }catch(error){if(!playback.cancelled)throw error;return false}
 finally{if(active===playback){playback.image?.remove();active=null;}}
}
