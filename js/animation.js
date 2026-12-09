import {settings} from './settings.js';
import {sound} from './audio.js';
export const animation=await fetch(new URL('../data/animation-config.json',import.meta.url)).then(r=>r.json());
export const manifest=await fetch(new URL('../data/character-assets.json',import.meta.url)).then(r=>r.json());
export let assets=manifest.characters.boy;
export function setCharacter(id){const name=manifest.aiCharacterMap[id];if(!manifest.characters[name])throw Error('未登録キャラクター: '+name);assets=manifest.characters[name]}
export async function preload(){const paths=[...new Set(Object.values(manifest.characters).flatMap(a=>Object.values(a.sheets).map(s=>s.image)))];await Promise.all(paths.map(src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=resolve;i.onerror=()=>reject(Error('画像を読み込めません: '+src));i.src=src})));}
export const wait=ms=>new Promise(r=>setTimeout(r,settings.speed==='none'?0:ms*(settings.speed==='fast'?animation.fastMultiplier:1)));
function spriteStyle(frame){const sheet=assets.sheets[frame.sheet],x=frame.cell%sheet.columns,y=Math.floor(frame.cell/sheet.columns);return `background-image:url('${sheet.image}');background-size:${sheet.columns*100}% ${sheet.rows*100}%;background-position:${sheet.columns===1?0:100*x/(sheet.columns-1)}% ${sheet.rows===1?0:100*y/(sheet.rows-1)}%`;}
export function characterMarkup(name='idle',id=''){return `<div ${id?`id="${id}"`:''} class="character" role="img" aria-label="赤い帽子の対戦相手の少年" data-pose="${name}" data-expression="normal"><div class="sprite-base" style="${spriteStyle(assets.poses[name])}"></div><div class="sprite-hands" hidden></div><div class="sprite-eyes" hidden></div></div>`;}
export function renderFrame(frame,element=document.querySelector('#boy')){if(!element)return;const base=element.querySelector('.sprite-base'),hands=element.querySelector('.sprite-hands');if(frame.handsOnly){base.style.cssText=spriteStyle(assets.poses.idle);hands.style.cssText=spriteStyle(frame);hands.hidden=frame.cell===0}else{base.style.cssText=spriteStyle(frame);hands.hidden=true}const eyes=element.querySelector(".sprite-eyes"),smile=frame.handsOnly&&assets.clap.expression;if(eyes){eyes.hidden=!smile;if(smile)eyes.style.cssText=spriteStyle(assets.clap.expression)}element.dataset.expression=smile?"smile":"normal";element.dataset.frame=`${frame.sheet}:${frame.cell}`;}
export function pose(name){const el=document.querySelector('#boy');if(!el)return;renderFrame(assets.poses[name],el);el.dataset.pose=name;}
export async function clap(){if(settings.speed==='none')return;const el=document.querySelector('#boy');el.dataset.pose='clap';for(let n=0;n<animation.repetitions;n++)for(let i=0;i<assets.clap.frames.length;i++){renderFrame(assets.clap.frames[i],el);if(i+1===animation.contactFrame)sound();await wait(animation.frameDurationMs)}}

