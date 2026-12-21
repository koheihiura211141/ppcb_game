import {battleDelay,whenBattleResumed} from './battle-pause.js';

import {settings} from './settings.js';
import {sound,clapReady} from './audio.js';
export function shakeDamage(arena,damage){
 if(!damage||!settings.motion||settings.speed==='none'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const strength=Math.min(damage,3);
 const amplitude=[0,3,6,10][strength];
 const duration=[0,150,230,320][strength]*(settings.speed==='fast'?animation.fastMultiplier:1);
 const offsets=[[0,0],[-1,.45],[.8,-.5],[-.6,-.2],[.4,.3],[-.25,.1],[.12,-.1],[0,0]];
 arena.animate({translate:offsets.map(([x,y])=>x*amplitude+'px '+y*amplitude+'px')},duration);
}

export function playClash(layer){
 sound('clash');
 if(!settings.motion||settings.speed==='none')return;
 const duration=300*(settings.speed==='fast'?animation.fastMultiplier:1);
 layer.className='effect fx-clash';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  layer.parentElement.animate({translate:['0 0','-3px 1px','3px -1px','-1px 0','0 0']},duration*.42);
 }
 for(let i=0;i<26;i++){
  const spark=document.createElement('i');
  const angle=(i+Math.random()*.65)*360/26;
  const distance=12+Math.random()*31;
  spark.style.background=i%2?'#ff9022':'#ffe445';
  layer.append(spark);
  const ray='rotate('+angle+'deg) ';
  const flight=spark.animate([
   {transform:ray+'scaleX(.3)'},
   {transform:ray+'translateX('+distance*.5+'vmin) scaleX(1)',offset:.32,opacity:1},
   {transform:ray+'translateX('+distance+'vmin) scaleX(.1)',opacity:0}
  ],{duration:duration*(.65+Math.random()*.35),easing:'ease-out',fill:'forwards'});
  flight.onfinish=flight.oncancel=()=>spark.remove();
 }
}
export const animation=await fetch(new URL('../data/animation-config.json',import.meta.url)).then(r=>r.json());
export const manifest=await fetch(new URL('../data/character-assets.json',import.meta.url)).then(r=>r.json());
export let assets=manifest.characters.boy;
export function setCharacter(id){const name=manifest.aiCharacterMap[id];if(!manifest.characters[name])throw Error('未登録キャラクター: '+name);assets=manifest.characters[name]}
const battleBackgrounds={'guard':'guard','charge':'charge','attack':'attack','heavy-attack':'strong-attack','special':'special','damage-small':'damage','damage-large':'damage','damage-critical':'damage'};
// The authored alpha matte follows the original atlas exactly. No color keys or
// hand-traced clipping: the displayed character RGB still comes from the original.
let chargeMaskReady;
// Keep the active opponent's decoded images alive until the opponent changes.
// Download completion alone does not guarantee a first CSS paint is ready.
let preparedAssets,preparedImages=[],preparedReady;
// These two atlases have 418px cells beside 591px clap frames. Resample
// once before battle so the browser never stretches them during a turn.
const enhancedSheets=new WeakMap();
async function preparePoseSheet(character,source){
 const sheet=character.sheets.poses;
 if(!sheet || enhancedSheets.has(sheet) ||
    (character!==manifest.characters.boy && character!==manifest.characters.theorist) ||
    source.naturalWidth/sheet.columns>=590)return;
 const canvas=document.createElement('canvas');
 canvas.width=sheet.columns*592;
 canvas.height=sheet.rows*444;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(source,0,0,canvas.width,canvas.height);
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
 const out=pixels.data, stride=canvas.width*4;
 // Restore fine ink lines after interpolation. Limit overshoot to avoid
 // bright halos and preserve the original alpha around hair and fingers.
 const luma=new Uint8Array(out.length/4);
 for(let i=0,j=0;i<out.length;i+=4,j++)
  luma[j]=(out[i]*3+out[i+1]*6+out[i+2])/10;
 const w=canvas.width;
 for(let i=stride+4;i<out.length-stride-4;i+=4){
  if(out[i+3]<250)continue;
  const j=i/4;
  const edge=luma[j]-(luma[j-w]+luma[j+w]+luma[j-1]+luma[j+1])/4;
  const gain=Math.max(-18,Math.min(18,edge*.65));
  out[i]+=gain;out[i+1]+=gain;out[i+2]+=gain;
 }
 ctx.putImageData(pixels,0,0);
 await cacheSheet(sheet,canvas);
}
// The sister cutouts have hard alpha steps around hair and ribbons. Filter
// premultiplied edge pixels only, keeping opaque linework and faces intact.
async function prepareCutout(sheet,source){
 if(enhancedSheets.has(sheet))return;
 const canvas=document.createElement('canvas');
 const w=canvas.width=sheet.columns*768,h=canvas.height=sheet.rows*576;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(source,0,0,w,h);
 const pixels=ctx.getImageData(0,0,w,h),out=pixels.data;
 const src=out.slice(),stride=w*4;
 const kernel=[1,4,6,4,1];
 for(let y=2;y<h-2;y++){
  if(y%576<2||y%576>=574)continue;
  for(let x=2;x<w-2;x++){
   const i=y*stride+x*4,a=src[i+3];
   if((a===0||a===255)&&src[i-1]===a&&src[i+7]===a&&
      src[i-stride+3]===a&&src[i+stride+3]===a)continue;
   if(x%768<2||x%768>=766)continue;
   let alpha=0,r=0,g=0,b=0;
   for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    const j=i+dy*stride+dx*4;
    const weight=src[j+3]*kernel[dx+2]*kernel[dy+2];
    alpha+=weight;r+=src[j]*weight;g+=src[j+1]*weight;b+=src[j+2]*weight;
   }
   out[i]=r/alpha;out[i+1]=g/alpha;out[i+2]=b/alpha;out[i+3]=alpha/256;
  }
 }
 ctx.putImageData(pixels,0,0);
 await cacheSheet(sheet,canvas);
}
async function cacheSheet(sheet,canvas){
 const blob=await new Promise(resolve=>canvas.toBlob(resolve));
 if(!blob)return;
 const image=new Image();
 image.src=URL.createObjectURL(blob);
 try{await image.decode()}catch(error){URL.revokeObjectURL(image.src);throw error}
 enhancedSheets.set(sheet,image);
}
export function prepareSprites(refresh=false){
 if(preparedAssets===assets){
  // Startup may be several screens ago. Refresh decoded pixels once per
  // match, never in the turn loop.
  if(refresh&&preparedImages.length)return preparedReady.then(()=>Promise.all(preparedImages.map(img=>img.decode())));
  return preparedReady;
 }
 preparedAssets=assets;
 const selected=assets;
 preparedReady=(async()=>{
  const mask=await loadChargeMask();
  const paths=[...new Set(['assets/ui/vs_retro.png','assets/ui/health-hearts.png','assets/backgrounds/bg-classroom.png',mask,'assets/characters/boy/aligned/charge-cleanup.png',...Object.values(selected.sheets).flatMap(s=>[s.image,s.matte].filter(Boolean)),...Object.values(battleBackgrounds).map(name=>`assets/backgrounds/bg-${name}.webp`)])];
  if(selected===manifest.characters.sister)paths.push('assets/backgrounds/bg-sister.png');
  const images=paths.map(src=>{const image=new Image();image.src=src;return image});
  if(preparedAssets===selected)preparedImages=images;
  await Promise.all(images.map(image=>image.decode()));
  if(selected===manifest.characters.sister){
   for(const sheet of Object.values(selected.sheets)){
    await prepareCutout(sheet,images[paths.indexOf(sheet.image)])
     .catch(error=>console.warn('Using original cutout',error));
   }
  }
  const poses=selected.sheets.poses;
  if(poses)await preparePoseSheet(selected,images[paths.indexOf(poses.image)])
   .catch(error=>console.warn('元のポーズ画像を使用します',error));
  if(preparedAssets===selected)await warmBattlePaint();
 })();
 return preparedReady;
}
// Image.decode() does not prepare CSS masks, scaled atlases or compositing.
// Paint each authored pose at battle size before enabling the first turn.
async function warmBattlePaint(){
 const selected=assets;
 const arena=document.createElement('div');
 arena.className='arena';arena.dataset.spriteWarmup='true';
 arena.setAttribute('aria-hidden','true');arena.inert=true;
 arena.style.cssText='position:fixed;top:0;left:0;pointer-events:none;opacity:0.001;z-index:2147483647;margin:0';
 arena.innerHTML=characterMarkup();document.body.append(arena);
 const character=arena.querySelector('.character');
 const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 try{
  for(const [name,frame] of Object.entries(selected.poses)){
   if(assets!==selected)return;
   renderFrame(frame,character);character.dataset.pose=name;backgroundPose(name,character);
   // Warm the static resources without running action animations.
   arena.querySelector('.battle-background').dataset.motion='false';
   await paint();
  }
  character.dataset.pose='clap';backgroundPose('clap',character);
  for(let i=0;i<selected.clap.frames.length;i++){
   if(assets!==selected)return;
   if(selected.clap.lockedLayers)renderLockedClap(i,character);
   else renderFrame(selected.clap.frames[i],character);
   await paint();
  }
 }finally{arena.remove()}
}
// Some existing static servers send SVG as application/octet-stream. Decode
// the fetched document with its explicit image type, shared by CSS and preload.
function loadChargeMask(){return chargeMaskReady??=(async()=>{
 const response=await fetch(new URL('../assets/characters/boy/aligned/charge-repair-mask.svg',import.meta.url));
 if(!response.ok)throw Error('チャージ補修マスクを読み込めません: '+response.status);
 const url=URL.createObjectURL(new Blob([await response.text()],{type:'image/svg+xml'}));
 document.documentElement.style.setProperty('--charge-repair-mask',`url("${url}")`);
 return url;
})()}
export async function preload(){const chargeMask=await loadChargeMask();const paths=[...new Set(['assets/backgrounds/bg-classroom.png',chargeMask,'assets/characters/boy/aligned/charge-cleanup.png',...Object.values(manifest.characters).flatMap(a=>Object.values(a.sheets).flatMap(s=>[s.image,s.matte].filter(Boolean))),...Object.values(battleBackgrounds).map(name=>`assets/backgrounds/bg-${name}.webp`)])];await Promise.all(paths.map(src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=resolve;i.onerror=()=>reject(Error('画像を読み込めません: '+src));i.src=src})));await prepareSprites();}
function backgroundPose(name,el){
 const arena=el.closest('.arena');if(!arena)return;
 let layer=arena.querySelector('.battle-background');
 if(!layer){layer=document.createElement('div');layer.className='battle-background';layer.setAttribute('aria-hidden','true');arena.prepend(layer)}
 // Replacing the visual layers restarts even consecutive identical actions.
 layer.replaceChildren();arena.dataset.backgroundPose=name;
 if(!battleBackgrounds[name])return;
 const image=document.createElement('div'),energy=document.createElement('div');
 image.className='battle-background-image';image.style.backgroundImage=`url("assets/backgrounds/bg-${battleBackgrounds[name]}.webp")`;
 energy.className='battle-background-energy';layer.append(image,energy);
 layer.dataset.motion=String(settings.motion&&settings.speed!=='none');
 layer.style.setProperty('--background-duration',`${(name.startsWith('damage-')?animation.damageMs:animation.revealMs)*(settings.speed==='fast'?animation.fastMultiplier:1)}ms`);
}
export const wait=ms=>battleDelay(settings.speed==='none'?0:ms*(settings.speed==='fast'?animation.fastMultiplier:1));
function clapLayers(){return assets.clap.lockedLayers?assets.clap.frames.map((frame,i)=>`<div class="sprite-clap-frame" data-clap-index="${i}" aria-hidden="true" style="${spriteStyle(frame)}"></div>`).join(''):''}
function renderLockedClap(index,element){
 if(!element)return;
 element.dataset.lockedClap='true';element.dataset.fullClap=String(!!assets.clap.fullFrames);
 element.querySelector('.sprite-base').style.cssText=spriteStyle(assets.poses.idle);
 element.querySelector('.sprite-hands').hidden=true;
 element.querySelector('.sprite-eyes').hidden=true;
 element.querySelectorAll('.sprite-clap-frame').forEach((layer,i)=>{layer.style.visibility=i===index?'visible':'hidden'});
 const frame=assets.clap.frames[index];element.dataset.frame=`${frame.sheet}:${frame.cell}`;
}
function spriteStyle(frame){
 const sheet=assets.sheets[frame.sheet],x=frame.cell%sheet.columns,y=Math.floor(frame.cell/sheet.columns),scale=sheet.scale||1,position=sheet.position||[sheet.columns===1?0:100*x/(sheet.columns-1),sheet.rows===1?0:100*y/(sheet.rows-1)];
 // Percentage offsets align authored sprite registration at every viewport size.
 // A sheet offset keeps the idle pose and all clap cels on the same baseline.
 const offsetX=frame.offsetX??sheet.offsetX??0,offsetY=frame.offsetY??sheet.offsetY??0,transform=sheet.transform||[1,0,0];
 return `transform-origin:0 0;transform:${sheet.transform||offsetX||offsetY?`translate(${transform[1]+offsetX}%,${transform[2]+offsetY}%) scale(${transform[0]})`:"none"};--character-matte:${sheet.matte?`url('${new URL(sheet.matte,document.baseURI).href}')`:'none'};--character-matte-size:${sheet.columns*100*scale}% ${sheet.rows*100*scale}%;--character-matte-position:${position[0]}% ${position[1]}%;background-image:url('${enhancedSheets.get(sheet)?.src??sheet.image}');background-size:${sheet.columns*100*scale}% ${sheet.rows*100*scale}%;background-position:${position[0]}% ${position[1]}%`;
}
export function characterMarkup(name='idle',id=''){return `<div ${id?`id="${id}"`:''} class="character" role="img" aria-label="${assets.label||'赤い帽子の対戦相手の少年'}" data-character="${assets.kind||'boy'}" data-pose="${name}" data-expression="normal"><div class="sprite-charge-cleanup" aria-hidden="true"></div><div class="sprite-base" style="${spriteStyle(assets.poses[name])}"></div>${clapLayers()}<div class="sprite-hands" hidden></div><div class="sprite-eyes" hidden></div></div>`;}
export function renderFrame(frame,element=document.querySelector('#boy')){if(!element)return;element.dataset.lockedClap='false';element.dataset.fullClap='false';element.querySelectorAll('.sprite-clap-frame').forEach(n=>n.style.visibility='hidden');element.dataset.movingHands=String(!!frame.handsOnly&&frame.cell!==0);const base=element.querySelector('.sprite-base'),hands=element.querySelector('.sprite-hands');if(frame.handsOnly){base.style.cssText=spriteStyle(assets.poses.idle);hands.style.cssText=spriteStyle(frame);hands.hidden=frame.cell===0}else{base.style.cssText=spriteStyle(frame);hands.hidden=true}const eyes=element.querySelector(".sprite-eyes"),smile=frame.handsOnly&&assets.clap.expression;if(eyes){eyes.hidden=!smile;if(smile)eyes.style.cssText=spriteStyle(assets.clap.expression)}element.dataset.expression=smile?"smile":"normal";element.dataset.frame=`${frame.sheet}:${frame.cell}`;}
export function pose(name,scenery=name){const el=document.querySelector('#boy');if(!el)return;renderFrame(assets.poses[name],el);el.dataset.pose=name;backgroundPose(scenery,el);}
export async function clap(){if(settings.sound)await clapReady;await whenBattleResumed();const el=document.querySelector('#boy');if(!el)return;el.dataset.pose='clap';backgroundPose('clap',el);if(settings.speed==='none')return;for(let n=0;n<animation.repetitions;n++)for(let i=0;i<assets.clap.frames.length;i++){if(assets.clap.lockedLayers)renderLockedClap(i,el);else renderFrame(assets.clap.frames[i],el);if(i+1===animation.contactFrame)sound();await wait(animation.frameDurationMs)}}
