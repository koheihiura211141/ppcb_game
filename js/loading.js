const panel=document.getElementById('game-loading');
let pending=0,delay;

// Keep the overlay until every foreground operation settles.
export function beginLoading({immediate=false}={}){
 if(!panel)return ()=>{};
 pending++;
 if(immediate){
  clearTimeout(delay);
  panel.classList.add('visible');
 }else if(pending===1){
  delay=setTimeout(()=>panel.classList.add('visible'),180);
 }

 let done=false;
 function end(){
  if(done)return;
  done=true;

  if(--pending===0){
   clearTimeout(delay);
   panel.classList.remove('visible');
  }
 }
 return end;
}

export async function loading(promise,options){
 const end=beginLoading(options);
 try{return await promise}
 finally{end()}
}

// This module runs before the main module graph finishes loading.
export const finishBoot=panel?beginLoading():()=>{};