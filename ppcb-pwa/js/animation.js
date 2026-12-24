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
const faces = {1:'jinta',2:'hikaru',3:'shigeo',4:'tsukiko',5:'takeshi',6:'chris'};
export const facePath = name => 'assets/characters/expressions/'+name+(['hikaru','takeshi','tsukiko-smile'].includes(name)?'.png':'.svg');

// Decide once for both claps, after the opponent has committed to a move.
export function clapFace(id,[hp,charge,enemyHp,enemyCharge],maxHp,action,blocks,random=Math.random,decision={}){
 switch(Number(id)){
  case 1: return [2,3,4,'surprise'].includes(action) && random()<0.6 ? faces[1] : null;
  case 2: return blocks>=3 ? faces[2] : null;
  case 3: return charge===0 && enemyCharge>0 ? faces[3] : null;
  case 4:
   if(decision.interruptCharge)return 'tsukiko-smile';
   return charge>=4 && enemyCharge<4 ? faces[4] : null;
  case 5: return decision.aimSpecial ? faces[5] : null;
  case 6: return hp*2<=maxHp && enemyHp>hp && charge<=2 ? faces[6] : null;
  default: return null;
 }
}
// Keep the active opponent's decoded images alive through the match.
let preparedAssets,preparedImages=[],preparedReady;
export async function prepareSprites(refresh=false){
 const selected=assets;
 if(preparedAssets!==selected){
  preparedAssets=selected;
  const paths=new Set(['assets/ui/vs_retro.png','assets/ui/health-hearts.png','assets/backgrounds/bg-classroom.png',
   ...Object.values(selected.sheets).map(s=>s.image),
   ...Object.values(battleBackgrounds).map(name=>`assets/backgrounds/bg-${name}.webp`)]);
  const face=faces[Object.keys(manifest.aiCharacterMap).find(id=>manifest.characters[manifest.aiCharacterMap[id]]===selected)];
  if(face)paths.add(facePath(face));
  if(face==='tsukiko')paths.add(facePath('tsukiko-smile'));
  if(selected===manifest.characters.sister)paths.add('assets/backgrounds/bg-sister.png');
  preparedImages=Array.from(paths,src=>{const image=new Image();image.src=src;return image});
  preparedReady=Promise.all(preparedImages.map(image=>image.decode()));
 }else if(refresh){
  preparedReady=Promise.all(preparedImages.map(image=>image.decode()));
 }
 await preparedReady;
 // Startup and turn transitions only need decoding. Paint once at each match start.
 if(refresh&&selected===assets)await warmBattlePaint();
}
// Image.decode() does not prepare CSS masks, scaled atlases or compositing.
// Paint each authored pose at battle size before enabling the first turn.
async function warmBattlePaint(){
 const selected=assets;
 const layout=document.createElement('main');
 layout.className='battle-page';
 layout.setAttribute('aria-hidden','true');layout.inert=true;
 layout.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0.005;z-index:2147483647';
 layout.innerHTML='<div class="battle-layout"><section class="battle-stage"><div class="arena" data-sprite-warmup="true"></div></section></div>';
 const arena=layout.querySelector('.arena');
 arena.innerHTML=characterMarkup();document.body.append(layout);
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
 }finally{layout.remove()}
}
export async function preload(){const paths=[...new Set(['assets/backgrounds/bg-classroom.png',...Object.values(manifest.characters).flatMap(a=>Object.values(a.sheets).map(s=>s.image)),...Object.values(battleBackgrounds).map(name=>`assets/backgrounds/bg-${name}.webp`)])];await Promise.all(paths.map(src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=resolve;i.onerror=()=>reject(Error('画像を読み込めません: '+src));i.src=src})));await prepareSprites();}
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
 return `transform-origin:0 0;transform:${sheet.transform||offsetX||offsetY?`translate(${transform[1]+offsetX}%,${transform[2]+offsetY}%) scale(${transform[0]})`:"none"};background-image:url('${sheet.image}');background-size:${sheet.columns*100*scale}% ${sheet.rows*100*scale}%;background-position:${position[0]}% ${position[1]}%`;
}
export function characterMarkup(name='idle',id=''){return `<div ${id?`id="${id}"`:''} class="character" role="img" aria-label="${assets.label||'赤い帽子の対戦相手の少年'}" data-character="${assets.kind||'boy'}" data-pose="${name}" data-expression="normal"><div class="sprite-base" style="${spriteStyle(assets.poses[name])}"></div>${clapLayers()}<div class="sprite-hands" hidden></div><div class="sprite-eyes" hidden></div></div>`;}
export function renderFrame(frame,element=document.querySelector('#boy')){if(!element)return;element.dataset.lockedClap='false';element.dataset.fullClap='false';element.querySelectorAll('.sprite-clap-frame').forEach(n=>n.style.visibility='hidden');element.dataset.movingHands=String(!!frame.handsOnly&&frame.cell!==0);const base=element.querySelector('.sprite-base'),hands=element.querySelector('.sprite-hands');if(frame.handsOnly){base.style.cssText=spriteStyle(assets.poses.idle);hands.style.cssText=spriteStyle(frame);hands.hidden=frame.cell===0}else{base.style.cssText=spriteStyle(frame);hands.hidden=true}const eyes=element.querySelector(".sprite-eyes"),smile=frame.handsOnly&&assets.clap.expression;if(eyes){eyes.hidden=!smile;if(smile)eyes.style.cssText=spriteStyle(assets.clap.expression)}element.dataset.expression=smile?"smile":"normal";element.dataset.frame=`${frame.sheet}:${frame.cell}`;}
export function pose(name,scenery=name){const el=document.querySelector('#boy');if(!el)return;renderFrame(assets.poses[name],el);el.dataset.pose=name;backgroundPose(scenery,el);}
export async function clap(face=null){
 if(settings.sound)await clapReady;
 await whenBattleResumed();
 const el=document.querySelector('#boy');
 if(!el)return;
 el.dataset.pose='clap';backgroundPose('clap',el);
 if(settings.speed==='none')return;
 const {frames,lockedLayers,contactFrame=animation.contactFrame}=assets.clap;
 const contact=contactFrame-1;
 const overlay=face && document.createElement('img');
 if(overlay){
  overlay.src=facePath(face);
  overlay.alt='';
  overlay.className='clap-face';
  overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;transform-origin:0 0;pointer-events:none';
  el.append(overlay);
 }
 try{
  for(let n=0;n<animation.repetitions;n++){
   for(let i=0;i<frames.length;i++){
    if(lockedLayers)renderLockedClap(i,el);
    else renderFrame(frames[i],el);
    if(overlay){
     // Match the exact translation and scale of this cel, including Shigeo's zoom.
     const layer=el.querySelector(lockedLayers?'[data-clap-index="'+i+'"]':'.sprite-base');
     overlay.style.transform=layer.style.transform;
     el.querySelector('.sprite-eyes').hidden=true;
     el.dataset.expression=face;
    }
    if(i===contact)sound();
    await wait(animation.frameDurationMs);
   }
  }
 }finally{
  overlay?.remove();
  if(face)el.dataset.expression='normal';
 }
}
