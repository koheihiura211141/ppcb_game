import {settings} from './settings.js';
let ctx;
export function unlockAudio(){try{ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{});return ctx;}catch{}}

const samples=new Map();
function loadSample(kind,file){
 return fetch(new URL('../assets/audio/'+file,import.meta.url))
 .then(response=>response.arrayBuffer())
 .then(bytes=>new OfflineAudioContext(1,1,44100).decodeAudioData(bytes))
 .then(buffer=>{samples.set(kind,buffer)})
 .catch(error=>console.warn(kind+' audio unavailable',error));
}
export const clapReady=loadSample('clap','cutin_clap_1.wav');
loadSample('titleConfirm','shot_04.wav');
loadSample('menuConfirm','shot_01.wav');
loadSample('hover','hover_02.wav');
loadSample('back','beam_04.wav');

export function sound(kind='clap'){
 if(!settings.sound)return;
 const audio=unlockAudio();
 if(!audio)return;
 const gain=audio.createGain(),now=audio.currentTime;
 gain.connect(audio.destination);
 if(kind==='clap'||kind==='titleConfirm'||kind==='menuConfirm'||kind==='hover'||kind==='back'){
  if(!samples.has(kind))return;
  const source=audio.createBufferSource();
  source.buffer=samples.get(kind);
  gain.gain.value=settings.volume;
  source.connect(gain);
  source.start(now,kind==='clap' ? .005 : 0); // Skip the quiet lead-in just before the attack.
  return;
 }
 const o=audio.createOscillator();
 o.type='sine';
 o.frequency.setValueAtTime(180,now);
 o.frequency.exponentialRampToValueAtTime(70,now+.09);
 gain.gain.setValueAtTime(settings.volume*.22,now);
 gain.gain.exponentialRampToValueAtTime(.001,now+.12);
 o.connect(gain);
 o.start();
 o.stop(now+.12);
}
