import {unlockAudio} from './audio.js';
import {settings} from './settings.js';

// Seconds just before matching beats. Play the lead-in only once.
const loops={
 menu:[2.14,80.685],
 battle:[0.75,62.72],
 showdown:[1.53,112.02],
 'sibling-clash':[21.3,117.375]
};
export function battleMusic(id,mode){
 if(id===7&&mode!=='ローグライトモード')return 'after-school-shenanigans';
 return [1,2,3].includes(id)?'battle':[4,5,6].includes(id)?'showdown':null;
}

async function loadLoop(name){
 const response=await fetch(new URL('../assets/audio/'+name+'.mp3',import.meta.url));
 if(!response.ok)throw Error(response.statusText);
 const buffer=await new OfflineAudioContext(2,1,32000).decodeAudioData(await response.arrayBuffer());
 if(!loops[name])return buffer;
 const [start,end]=loops[name].map(t=>Math.round(t*buffer.sampleRate));
 // Blend into the audio immediately preceding the restart point.
 const length=Math.round(.035*buffer.sampleRate);
 for(let channel=0;channel<buffer.numberOfChannels;channel++){
  const samples=buffer.getChannelData(channel);
  for(let i=length;i>0;i--){
   const weight=i/length;
   samples[end-i]=samples[end-i]*weight+samples[start-i]*(1-weight);
  }
 }
 return buffer;
}

let track=null,active,pending,paused=false;
function volume(){
 return settings.sound&&!paused&&!document.hidden?settings.volume*.42:0;
}
function sync(){
 if(active)active.gain.gain.setTargetAtTime(volume(),active.source.context.currentTime,.015);
 else if(track&&!pending&&volume())music(track);
}
window.addEventListener('panpan-settings-change',sync);
document.addEventListener('visibilitychange',sync);
export async function withMusicPaused(play){
 paused=true;sync();
 try{return await play()}finally{paused=false;sync()}
}

export function prepareMusic(name){
 return name&&settings.sound&&settings.volume&&name!==track?loadLoop(name).catch(()=>null):null;
}

export async function music(name,{immediate=false,prepared}={}){
 if(name===track&&(active||pending))return pending?.catch(()=>{});
 track=name;
 pending=null;
 if(active){
  const {source,gain}=active,now=source.context.currentTime;
  if(immediate)source.stop(now);
  else{
   gain.gain.setTargetAtTime(0,now,.035);
   source.stop(now+.2);
  }
  active=null;
 }
 if(!name||!volume())return;
 const context=unlockAudio();
 if(!context)return;
 const request=pending=prepared!==undefined?Promise.resolve(prepared):loadLoop(name);
 try{
  const buffer=await request;
  if(request!==pending||!buffer)return;
  const source=context.createBufferSource(),gain=context.createGain();
  source.buffer=buffer;
  source.loop=true;
  if(loops[name])[source.loopStart,source.loopEnd]=loops[name];
  source.connect(gain).connect(context.destination);
  gain.gain.value=0;
  gain.gain.setTargetAtTime(volume(),context.currentTime,.018);
  source.start();
  active={source,gain};
 }catch(error){console.warn(name+' music unavailable',error)}
 finally{if(request===pending)pending=null}
}
