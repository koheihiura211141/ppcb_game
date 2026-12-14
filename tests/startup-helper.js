// Drive the real startup screens before existing battle regression checks.
export async function reachMenu(frame){
 const delay=ms=>new Promise(r=>setTimeout(r,ms)),deadline=performance.now()+20000;
 while(performance.now()<deadline){
  const doc=frame.contentDocument;
  if(doc?.querySelector('#app')?.dataset.phase==='menu')return;
  const root=doc?.querySelector('.startup');
  if(root){const state=root.dataset.state;if(state==='SOUND_SELECT')root.querySelector('.startup-off')?.click();else if(state==='DISCLAIMER'||state==='OPENING')root.click();else if(state==='TITLE')root.querySelector('.startup-start')?.click();}
  await delay(30);
 }
 throw Error('Startup did not reach menu');
}
