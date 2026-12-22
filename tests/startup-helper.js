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
export async function selectOpponent(doc,id){
 doc.querySelector('[data-menu="free"]').click()
 for(let i=0;i<600&&!doc.querySelector('[data-character]');i++)await new Promise(r=>setTimeout(r,30))
 if(doc.querySelectorAll('[data-character]').length!==7)throw Error('7AI表示')
 doc.querySelector(`[data-character="${id}"]`).click()
 if(!doc.querySelector('[data-skill="1"][aria-checked="true"]'))throw Error('特殊能力なしが初期値')
 doc.querySelector('.selection-yes').click()
}