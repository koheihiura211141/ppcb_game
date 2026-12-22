export function playEnding({sound,volume},fadeMs=0){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');
  dialog.className='ending-movie';
  dialog.setAttribute('aria-label','エンディング');
  dialog.innerHTML='<video playsinline preload="auto" hidden></video><button class="play" hidden>▶ 再生</button><button class="skip">スキップ ▶▶</button>';
  const video=dialog.querySelector('video'),play=dialog.querySelector('.play');
  video.muted=!sound;
  video.volume=volume;
  function finish(){
   if(!dialog.open)return;
   clearTimeout(timer);
   video.pause();
   video.removeAttribute('src');
   video.load();
   dialog.close();
   dialog.remove();
   resolve();
  }
  function failed(){
   if(!dialog.open)return;
   play.hidden=false;
   play.textContent='再生できませんでした。もう一度再生';
   play.onclick=()=>{video.load();start()};
  }
  async function start(){
   play.hidden=true;
   video.hidden=false;
   try{await video.play()}
   catch(error){
    if(error.name==='NotAllowedError'){
     play.hidden=false;
     play.focus();
    }else failed();
   }
  }
  play.onclick=start;
  dialog.querySelector('.skip').onclick=finish;
  dialog.oncancel=event=>{event.preventDefault();finish()};
  video.onended=finish;
  document.body.append(dialog);
  dialog.showModal();
  video.src=new URL('../assets/story/ending.mp4',import.meta.url);
  let timer;
  if(fadeMs){
   dialog.animate([{opacity:0},{opacity:1}],{duration:fadeMs,easing:'ease-in-out'});
   timer=setTimeout(start,fadeMs);
  }else start();
 });
}
