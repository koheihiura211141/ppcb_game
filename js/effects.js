import {selectionCharacters} from './character-select.js';
import {settings} from './settings.js';
import {shakeDamage,playClash,setCharacter,prepareSprites,characterMarkup,pose,clap,wait} from './animation.js';
import {prepareCutins,revealPose} from './special-cutin.js';
import {playRoundCutin} from './round-cutin.js';
import {sound,unlockAudio,actionSoundsReady} from './audio.js';

const get=id=>document.getElementById(id);
const actor=get('actor'),scene=get('scene'),play=get('play'),stop=get('stop'),status=get('status');
const arena=document.querySelector('.arena');
Object.assign(settings,{sound:false,speed:'normal',motion:true});
for(const {id,name} of selectionCharacters)actor.add(new Option(name,id));
const params=new URLSearchParams(location.search);
for(const field of [actor,scene])if(params.has(field.id))field.value=params.get(field.id);
get('audio').checked=params.has('sound');

function busy(value){
 actor.disabled=scene.disabled=play.disabled=value;
 stop.disabled=!value;
}
async function load(){
 busy(true);
 status.textContent='読み込み中…';
 try{
  setCharacter(+actor.value);
  await Promise.all([prepareSprites(),prepareCutins(actor.value)]);
  arena.innerHTML=characterMarkup('idle','boy')+'<div class="effect" id="effect"></div>';
  busy(false);
  status.textContent='再生できます';
 }catch(error){
  actor.disabled=false;
  status.textContent='読み込み失敗　'+error.message;
 }
}
const cues={charge:'charge',guard:'block',attack:'shot','heavy-attack':'laser',special:'beam',
 hit:'damage-small','damage-small':'damage-small','damage-large':'damage-large','damage-critical':'damage-large'};
function reset(){
 get('effect').className='effect';
 pose('idle');
}
async function preview(key){
 reset();
 if(['both','ai','hero'].includes(key)){
  await revealPose({player:key!=='ai',opponent:key!=='hero'},key==='hero'?'idle':'special');
  sound('beam');
  await wait(1000);
 }else if(key==='clap')await clap();
 else if(['1','2','3'].includes(key))await playRoundCutin(arena,+key);
 else{
  if(key==='hit'||key==='clash'){
   pose('attack');
   if(key==='clash')playClash(get('effect'));
   else get('effect').classList.add('fx-hit');
  }else pose(key);
  const damage={hit:1,'damage-small':1,'damage-large':2,'damage-critical':3}[key];
  if(damage)shakeDamage(arena,damage);
  if(cues[key])sound(cues[key]);
  await wait(1000);
 }
}
actor.onchange=load;
scene.onchange=()=>{reset();status.textContent='再生できます'};
get('audio').onchange=()=>{settings.sound=get('audio').checked};
play.onclick=async()=>{
 settings.sound=get('audio').checked;
 if(settings.sound)unlockAudio();
 busy(true);
 try{
  if(settings.sound)await actionSoundsReady;
  do{
   status.textContent=scene.selectedOptions[0].text+'　再生中';
   await preview(scene.value);
   reset();
   if(get('loop').checked)await wait(400);
  }while(get('loop').checked);
  status.textContent='再生完了';
 }catch(error){status.textContent='再生失敗　'+error.message}
 finally{busy(false)}
};
// Reload only the isolated preview to cancel timers, animations and audio together.
stop.onclick=()=>{
 const query=new URLSearchParams({actor:actor.value,scene:scene.value});
 if(get('audio').checked)query.set('sound','1');
 location.replace(location.pathname+'?'+query);
};
new ResizeObserver(()=>{if(window.frameElement)window.frameElement.style.height=document.body.offsetHeight+6+'px'}).observe(document.body);
load();
