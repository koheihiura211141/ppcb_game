import {startStartup,STARTUP_CONFIG} from '../js/startup.js';
import {settings} from '../js/settings.js';
const wait=ms=>new Promise(r=>setTimeout(r,ms));let checks=0;const errors=[];
window.addEventListener('error',e=>errors.push(e.message));window.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
const assert=(ok,label)=>{checks++;if(!ok)throw Error(label);};
async function until(fn,ms=35000){const start=performance.now();while(!fn()){if(performance.now()-start>ms)throw Error('timeout: '+fn);await wait(10);}}
window.run=async()=>{try{
 const originalPlay=HTMLMediaElement.prototype.play;let media=[],reject=false;
 HTMLMediaElement.prototype.play=function(){media.push(this);assert(this.muted===!settings.sound,'mute applied before play');return reject?Promise.reject(Error('simulated load failure')):originalPlay.call(this);};
 for(const [enabled,skipDisclaimer,skipOpening] of [[false,false,false],[true,false,false],[false,true,false],[true,false,true],[false,true,true]]){
  let menus=0;media=[];const boot=startStartup({onMenu:()=>menus++});assert(boot.state==='SOUND_SELECT','initial state');
  await until(()=>document.querySelector('.startup-art img')?.style.visibility==='visible');const b=document.querySelector(enabled?'.startup-on':'.startup-off');b.click();b.click();assert(b.classList.contains('selected'),'selected button flashes');assert(document.querySelectorAll('.selected').length===1,'only selected flashes');
  await until(()=>boot.state==='DISCLAIMER');const start=performance.now();
  if(skipDisclaimer){await wait(30);const opacity=+getComputedStyle(document.querySelector('.startup')).opacity;document.querySelector('.startup').click();document.querySelector('.startup').click();assert(+getComputedStyle(document.querySelector('.startup')).opacity<=opacity+.05,'skip from current opacity');}
  await until(()=>boot.state==='OPENING');if(!skipDisclaimer)assert(performance.now()-start>=3900,'disclaimer full duration');
  const video=document.querySelector('video');assert(!video.controls&&video.playsInline&&!video.loop,'inline one-shot video');assert(video.muted===!enabled,'video mute');
  if(skipOpening){await wait(100);document.querySelector('.startup').click();document.querySelector('.startup').click();await wait(250);assert(video.paused===false,'video keeps playing during fade');}
  await until(()=>boot.state==='TITLE');assert(video.paused,'previous video stopped');const song=media.find(m=>m.tagName==='AUDIO');assert(song.loop,'theme loops');assert(song.currentTime>=STARTUP_CONFIG.vocalStart-.05||song.paused,'title playback position');
  if(!enabled&&!skipDisclaimer){song.currentTime=song.duration-.2;await wait(600);assert(song.currentTime<2&&!song.paused,'theme actually loops');assert(boot.state==='TITLE','no second intro');}
  const art=document.querySelector('.startup-art'),button=document.querySelector('.startup-start');for(const width of [390,1280]){art.style.width=Math.min(width,innerWidth)+'px';const a=art.getBoundingClientRect(),r=button.getBoundingClientRect();assert(Math.abs((r.left-a.left)/a.width-.317)<.002,'scaled hitbox');}
  button.click();button.click();assert(button.classList.contains('selected'),'start flash');await until(()=>menus===1);assert(song.paused,'theme stopped at menu');assert(!document.querySelector('.startup'),'overlay disposed');await wait(100);assert(menus===1,'single menu transition');
 }
 reject=true;let menus=0;const boot=startStartup({onMenu:()=>menus++});await until(()=>document.querySelector('.startup-art img')?.style.visibility==='visible');document.querySelector('.startup-off').click();await until(()=>boot.state==='DISCLAIMER');document.querySelector('.startup').click();await until(()=>boot.state==='TITLE');document.querySelector('.startup-start').click();await until(()=>menus===1);assert(true,'media rejection reaches menu');
 HTMLMediaElement.prototype.play=originalPlay;assert(errors.length===0,'no browser errors '+errors);return document.querySelector('#result').textContent=`PASS ${checks} startup assertions / ON OFF / natural and skips / loop / resize / repeat / media failure`;
}catch(e){return document.querySelector('#result').textContent='FAIL '+e.stack;}};



