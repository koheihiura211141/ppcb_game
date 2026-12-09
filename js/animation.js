import {settings} from './settings.js';
import {sound} from './audio.js';
export const animation=await fetch(new URL('../data/animation-config.json',import.meta.url)).then(r=>r.json());
export const manifest=await fetch(new URL('../data/character-assets.json',import.meta.url)).then(r=>r.json());
export let assets=manifest.characters.boy;
export function setCharacter(id){const name=manifest.aiCharacterMap[id];if(!manifest.characters[name])throw Error('未登録キャラクター: '+name);assets=manifest.characters[name]}
const battleBackgrounds={'attack':'attack','heavy-attack':'strong-attack','special':'special','damage-small':'damage','damage-large':'damage','damage-critical':'damage'};
// The authored alpha matte follows the original atlas exactly. No color keys or
// hand-traced clipping: the displayed character RGB still comes from the original.
export async function preload(){const paths=[...new Set([...Object.values(manifest.characters).flatMap(a=>Object.values(a.sheets).flatMap(s=>[s.image,s.matte].filter(Boolean))),...Object.values(battleBackgrounds).map(name=>`assets/backgrounds/bg-${name}.webp`)])];await Promise.all(paths.map(src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=resolve;i.onerror=()=>reject(Error('画像を読み込めません: '+src));i.src=src})));}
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
export const wait=ms=>new Promise(r=>setTimeout(r,settings.speed==='none'?0:ms*(settings.speed==='fast'?animation.fastMultiplier:1)));
function spriteStyle(frame){const sheet=assets.sheets[frame.sheet],x=frame.cell%sheet.columns,y=Math.floor(frame.cell/sheet.columns),scale=sheet.scale||1,position=sheet.position||[sheet.columns===1?0:100*x/(sheet.columns-1),sheet.rows===1?0:100*y/(sheet.rows-1)];return `--character-matte:${sheet.matte?`url('${new URL(sheet.matte,document.baseURI).href}')`:'none'};--character-matte-size:${sheet.columns*100*scale}% ${sheet.rows*100*scale}%;--character-matte-position:${position[0]}% ${position[1]}%;background-image:url('${sheet.image}');background-size:${sheet.columns*100*scale}% ${sheet.rows*100*scale}%;background-position:${position[0]}% ${position[1]}%`;}
export function characterMarkup(name='idle',id=''){return `<div ${id?`id="${id}"`:''} class="character" role="img" aria-label="赤い帽子の対戦相手の少年" data-pose="${name}" data-expression="normal"><div class="sprite-base" style="${spriteStyle(assets.poses[name])}"></div><div class="sprite-hands" hidden></div><div class="sprite-eyes" hidden></div></div>`;}
export function renderFrame(frame,element=document.querySelector('#boy')){if(!element)return;const base=element.querySelector('.sprite-base'),hands=element.querySelector('.sprite-hands');if(frame.handsOnly){base.style.cssText=spriteStyle(assets.poses.idle);hands.style.cssText=spriteStyle(frame);hands.hidden=frame.cell===0}else{base.style.cssText=spriteStyle(frame);hands.hidden=true}const eyes=element.querySelector(".sprite-eyes"),smile=frame.handsOnly&&assets.clap.expression;if(eyes){eyes.hidden=!smile;if(smile)eyes.style.cssText=spriteStyle(assets.clap.expression)}element.dataset.expression=smile?"smile":"normal";element.dataset.frame=`${frame.sheet}:${frame.cell}`;}
export function pose(name){const el=document.querySelector('#boy');if(!el)return;renderFrame(assets.poses[name],el);el.dataset.pose=name;backgroundPose(name,el);}
export async function clap(){if(settings.speed==='none')return;const el=document.querySelector('#boy');el.dataset.pose='clap';backgroundPose('clap',el);for(let n=0;n<animation.repetitions;n++)for(let i=0;i<assets.clap.frames.length;i++){renderFrame(assets.clap.frames[i],el);if(i+1===animation.contactFrame)sound();await wait(animation.frameDurationMs)}}
