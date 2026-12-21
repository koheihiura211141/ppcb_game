import {settings} from './settings.js';
import {animation,wait,pose} from './animation.js';
import {sound,specialReady} from './audio.js';
import {whenBattleResumed} from './battle-pause.js';
function loadCutin(name,side){
 const image=new Image();
 image.alt='';
 image.className='special-cutin '+side+'-special';
 image.src=`assets/ui/${name}-special.png`;
 return {image,ready:image.decode().catch(()=>false)};
}
const heroCutin=loadCutin('hero','hero');
let opponentCutin;
export function prepareCutins(id){
 opponentCutin=loadCutin(`ai-${id}`,'opponent');
 return Promise.all([heroCutin.ready,opponentCutin.ready]);
}

// Active skills can request the same animation independently of attack IDs.
export async function playCutins({player,opponent}){
 if((!player&&!opponent)||!settings.motion||settings.speed==='none')return false;
 const images=[player&&heroCutin.image,opponent&&opponentCutin.image].filter(img=>img?.naturalWidth);
 if(!images.length)return false;
 if(settings.sound)await specialReady;
 await whenBattleResumed();
 const effect=document.getElementById('effect');
 const duration=1200;
 effect.classList.add('fx-4');
 for(const image of images){
  image.style.animationDuration=(duration*(settings.speed==='fast'?animation.fastMultiplier:1))+'ms';
  image.classList.toggle('paired',images.length===2);
 }
 effect.append(...images);
 sound('special');
 await wait(duration);
 await whenBattleResumed();
 for(const image of images)image.remove();
 return true;
}

export async function revealPose({player,opponent},opponentPose,scenery=opponentPose){
 if(player||opponent){
  await playCutins({player,opponent});
  scenery='special';
 }
 pose(opponentPose,scenery);
}
