import {settings} from './settings.js';
let ctx;
export function unlockAudio(){try{ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{});return ctx;}catch{}}
export function sound(kind='clap'){if(!settings.sound)return;try{ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume();const o=ctx.createOscillator(),g=ctx.createGain();o.type=kind==='clap'?'triangle':'sine';o.frequency.setValueAtTime(kind==='clap'?850:180,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(70,ctx.currentTime+.09);g.gain.setValueAtTime(settings.volume*.22,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.12);o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.12)}catch{}}
