import {startStartup} from '../js/startup.js';
export async function runFailures(){
 const original=HTMLMediaElement.prototype.play;let mode,menus=0,checks=0;
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 async function until(fn){const start=performance.now();while(!fn()){if(performance.now()-start>30000)throw Error('timeout '+fn);await delay(10);}}
 HTMLMediaElement.prototype.play=function(){if(mode==='stall')return Promise.resolve();this.src='/missing-startup-test.'+(this.tagName==='VIDEO'?'mp4':'mp3');return original.call(this);};
 try{for(mode of ['load-error','stall']){
  const boot=startStartup({onMenu:()=>menus++});await until(()=>document.querySelector('.startup-art img')?.style.visibility==='visible');document.querySelector('.startup-off').click();await until(()=>boot.state==='DISCLAIMER');document.querySelector('.startup').click();await until(()=>boot.state==='OPENING');const start=performance.now();await until(()=>boot.state==='TITLE');
  if(mode==='stall'&&performance.now()-start<24000)throw Error('watchdogs did not wait for stalled video and song');checks++;
  document.querySelector('.startup-start').click();await until(()=>menus===checks);
 }return `PASS ${checks} failure scenarios: real HTTP 404 video/audio and 12s+12s stalled playback reach menu`;}
 finally{HTMLMediaElement.prototype.play=original;}
}
