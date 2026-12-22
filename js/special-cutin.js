import {abilities} from './abilities.js';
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

// Keep skill banners separate from the normal special attack cut-in.
export async function showSkill(arena,id,side){
 if(settings.speed==='none'||!arena.isConnected)return
 const {name,cost}=abilities[id]
 const active=cost!=null
 const duration=active?1050:830
 const layer=document.createElement('div')
 layer.className='skill-flash '+(active?'skill-active':'skill-passive')
 layer.dataset.skillId=id
 layer.dataset.side=side?'opponent':'player'
 layer.setAttribute('role','status')
 layer.setAttribute('aria-label',(side?'相手':'あなた')+'・'+name)
 layer.style.setProperty('--duration',duration*(settings.speed==='fast'?animation.fastMultiplier:1)+'ms')
 if(!settings.motion)layer.classList.add('skill-still')
 const band=document.createElement('div')
 band.className='skill-band'
 if(active){
  const cutin=side?opponentCutin:heroCutin
  if(settings.sound)await specialReady
  const face=document.createElement('div')
  face.className='skill-face'
  if(cutin?.image.naturalWidth)face.style.backgroundImage='url("'+cutin.image.src+'")'
  band.append(face)
 }
 const title=document.createElement('strong')
 title.className='skill-name'
 title.textContent=name
 title.style.fontSize=Math.min(active?9.5:13,(active?78:85)/name.length)+'cqw'
 band.append(title)
 layer.append(band)
 await whenBattleResumed()
 if(!arena.isConnected)return
 arena.append(layer)
 try{
  const lead=active?0:110
  if(lead)await wait(lead)
  if(!layer.isConnected)return
  sound(active?'special':'passive')
  await wait(duration-lead)
  await whenBattleResumed()
 }finally{layer.remove()}
}

export async function showPassives(arena,events,onActivate){
 for(const {id,side} of events){
  if(!arena.isConnected)return
  if(abilities[id].cost==null){
   onActivate?.(id,side)
   await showSkill(arena,id,side)
  }
 }
}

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
