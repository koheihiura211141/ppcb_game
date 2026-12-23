import {settings} from './settings.js';
let ctx;
export function unlockAudio(){try{ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{});return ctx;}catch{}}

const samples=new Map();
export function bindSelectionSounds(screen,signal){
 screen.addEventListener('pointerover',event=>{
  if(event.pointerType==='touch')return;
  const button=event.target.closest('button:enabled');
  if(button&&!button.contains(event.relatedTarget))sound('hover');
 },{signal});
 screen.addEventListener('focusin',event=>{
  if(event.target.matches('button:enabled:focus-visible'))sound('hover');
 },{signal});
}

function loadSample(kind,file){
 samples.set(kind,null);
 return fetch(new URL('../assets/audio/'+file,import.meta.url))
 .then(response=>response.arrayBuffer())
 .then(bytes=>new OfflineAudioContext(1,1,44100).decodeAudioData(bytes))
 .then(buffer=>{samples.set(kind,buffer)})
 .catch(error=>console.warn(kind+' audio unavailable',error));
}
export const roundReady=loadSample('round','round-bell.wav');
export const clapReady=loadSample('clap','cutin_clap_1.wav');
export const specialReady=loadSample('special','kyupin_cutin_1.wav');
export const actionSoundsReady=Promise.all([
 ...['charge','shot','laser','beam'].map(kind=>loadSample(kind,kind+'.mp3')),
 ...['block','damage-small','damage-large'].map(kind=>loadSample(kind,kind+'.wav'))
]);

const cues=['charge',null,'shot','laser','beam'];
export function battleCue(a,b,{x,y}){
 if(x||y)return cues[x?b:a];
 if(a===b)return cues[a];
 if(a===0||b===0)return 'charge';
 return 'block';
}
loadSample('titleConfirm','shot_04.wav');
loadSample('menuConfirm','shot_01.wav');
loadSample('hover','hover_02.wav');
loadSample('back','beam_04.wav');

// Latch clicks, a moving hinge and two muffled footsteps.
function doorOpenBuffer(audio){
 const rate=22050,buffer=audio.createBuffer(1,Math.ceil(rate*1.5),rate);
 const data=buffer.getChannelData(0);
 function impact(at,hz,level,decay){
  let noise=0;
  for(let i=0;i<rate*decay*7;i++){
   const t=i/rate,p=2*Math.PI*hz*t;
   noise=.65*noise+.35*(Math.random()*2-1);
   data[Math.round(at*rate)+i]+=level*Math.exp(-t/decay)*(
    Math.sin(p)+.4*Math.sin(2.71*p)+1.8*noise*Math.exp(-t/.015));
  }
 }
 impact(0,890,.14,.019);
 impact(.062,490,.22,.031);
 impact(.15,142,.24,.052);
 impact(.16,1310,.08,.028);
 let phase=0;
 for(let i=0;i<rate*.55;i++){
  const u=i/(rate*.55);
  phase+=2*Math.PI*(345-135*u+13*Math.sin(29*u))/rate;
  data[Math.round(.18*rate)+i]+=.05*Math.sin(Math.PI*u)*
   (.75+.25*Math.sin(110*u))*(Math.sin(phase)+.35*Math.sin(2*phase));
 }
 impact(.76,104,.17,.045);
 impact(1.12,91,.2,.05);
 return buffer;
}

export function sound(kind='clap'){
 if(!settings.sound)return;
 const audio=unlockAudio();
 if(!audio)return;
 const gain=audio.createGain(),now=audio.currentTime;
 gain.connect(audio.destination);
 if(kind==='passive'){
  // A short ascending chime, with a soft attack to avoid clicks.
  gain.gain.value=settings.volume
  for(const [hz,offset,level] of [[880,0,.12],[1318.51,.055,.085]]){
   const tone=audio.createOscillator(),envelope=audio.createGain()
   const start=now+offset,end=start+.155
   tone.frequency.value=hz
   envelope.gain.setValueAtTime(0,start)
   envelope.gain.linearRampToValueAtTime(level,start+.007)
   envelope.gain.exponentialRampToValueAtTime(.0001,end)
   tone.connect(envelope).connect(gain)
   tone.start(start)
   tone.stop(end)
  }
  return 210
 }
 if(kind==='clash'){
  gain.gain.value=settings.volume;
  for(const [hz,level,decay] of [[440,.19,.07],[1340,.14,.24],[2190,.1,.3],[3270,.08,.16],[4820,.06,.09]]){
   const tone=audio.createOscillator(),envelope=audio.createGain();
   tone.frequency.value=hz;
   envelope.gain.setValueAtTime(level,now);
   envelope.gain.exponentialRampToValueAtTime(.0001,now+decay);
   tone.connect(envelope).connect(gain);
   tone.start(now);
   tone.stop(now+decay);
  }
  return 300;
 }
 if(kind==='doorOpen'&&!samples.has(kind))samples.set(kind,doorOpenBuffer(audio));
 if(samples.has(kind)){
  if(!samples.get(kind))return;
  const source=audio.createBufferSource();
  source.buffer=samples.get(kind);
  gain.gain.value=settings.volume;
  source.connect(gain);
  source.start(now,kind==='clap' ? .005 : 0); // Skip the quiet lead-in just before the attack.
  if(kind==='round')return ()=>source.stop();
  return source.buffer.duration*1000;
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
