const panel=document.getElementById('game-loading');
let pending=0,delay;

// Track foreground waits only. A stalled request must release its own slot.
export function beginLoading(){
 if(!panel)return ()=>{};
 if(++pending===1){
  delay=setTimeout(()=>panel.classList.add('visible'),180);
 }
 const timeout=setTimeout(end,30000);
 let done=false;
 function end(){
  if(done)return;
  done=true;
  clearTimeout(timeout);
  if(--pending===0){
   clearTimeout(delay);
   panel.classList.remove('visible');
  }
 }
 return end;
}

export async function loading(promise){
 const end=beginLoading();
 try{return await promise}
 finally{end()}
}

// This module runs before the main module graph finishes loading.
export const finishBoot=panel?beginLoading():()=>{};