const frame=document.querySelector('iframe'),output=document.querySelector('pre');const params=new URLSearchParams(location.search);frame.style.width=(Number(params.get('width'))||(params.has('mobile')?390:1280))+'px';
const delay=ms=>new Promise(r=>setTimeout(r,ms));async function ready(doc){for(let n=0;n<500&&doc.querySelector('[data-action]')?.disabled;n++)await delay(5)}let checks=0;const assert=(x,s)=>{checks++;if(!x)throw Error(s)};
try{
 for(let n=0;n<500&&!frame.contentDocument?.querySelector("#app");n++)await delay(20);const doc=frame.contentDocument,w=frame.contentWindow;const errors=[];w.addEventListener('error',e=>errors.push(e.message));w.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
 for(let n=0;n<200&&!doc.querySelector('[data-nav="menu"]');n++)await delay(20);
 for(let n=0;n<200&&!doc.querySelector('.title-art img')?.naturalWidth;n++)await delay(20);
 assert(doc.querySelector('.title-art img')?.naturalWidth>0,'タイトル画像表示');doc.querySelector('[data-nav="menu"]').click();assert(doc.querySelector('#app').dataset.phase==='menu','開始ボタンからメニューへ');
 doc.querySelector('#settings-open').click();doc.querySelector('#speed').value='none';doc.querySelector('#sound').checked=false;doc.querySelector('#settings').close();await delay(30);
 let completed=0;
 for(let id=1;id<=7;id++){
  doc.querySelector('[data-nav="menu"]')?.click();doc.querySelector('[data-nav="select"]').click();assert(doc.querySelectorAll('[data-ai]').length===7,'7AI表示');doc.querySelector(`[data-ai="${id}"]`).click();await ready(doc);
  assert(doc.querySelector('#boy').dataset.pose==='idle'&&doc.querySelector('#boy .sprite-base').style.backgroundImage.includes(['','aligned/clap.png','sporty/clap_01-full-v3.png','glasses/clap_01-jaw-v2.png','specialist/update-v2/01_idle.png','bully/clap-from-gif.png','theorist/clap-neutral-v4.png','aligned/clap.png'][id]),'AI別キャラクター');assert(doc.querySelector('[data-action="2"]').disabled,'チャージ不足無効');assert(doc.documentElement.scrollWidth<=doc.documentElement.clientWidth,'横スクロールなし');
  const columns=w.getComputedStyle(doc.querySelector('.actions')).gridTemplateColumns.split(' ').length;assert(columns===(frame.clientWidth<=700?3:2),'技の列数');
  for(const el of doc.querySelectorAll('.round-panel,.fighter,.meter'))assert(el.scrollWidth<=el.clientWidth+1,'状態表示のはみ出しなし '+el.className+' '+el.scrollWidth+'/'+el.clientWidth);
  if(frame.clientWidth>700){const rail=doc.querySelector('#hud').getBoundingClientRect(),stage=doc.querySelector('.battle-stage').getBoundingClientRect(),commands=doc.querySelector('.battle-controls').getBoundingClientRect();assert(rail.bottom<=stage.top&&stage.right<=commands.left,'上部ラウンド情報・左バトル・右コマンド');}
  for(let t=0;t<500;t++){
   if(doc.querySelector('[data-next="rematch"]')){completed++;break}
   if(doc.querySelector('[data-next="round"]')){doc.querySelector('[data-next="round"]').click();await ready(doc);continue}
   const enabled=[...doc.querySelectorAll('[data-action]:not(:disabled)')];assert(enabled.length>0,'入力受付');const attacks=enabled.filter(b=>+b.dataset.action>=2);const b=attacks.length?attacks.at(-1):enabled[0];b.click();b.click();assert([...doc.querySelectorAll('[data-action]')].every(b=>b.disabled),'演出中ロック');
   for(let n=0;n<200&&doc.querySelector('[data-action]')?.disabled;n++)await delay(5);
  }
  assert(doc.querySelector('[data-next="rematch"]'),'対戦結果まで進行');doc.querySelector('[data-next="rematch"]').click();await ready(doc);assert(doc.querySelector('#hud').textContent.includes('TURN 1'),'再戦リセット');doc.querySelector('[data-nav="title"]').click();
 }
 assert(completed===7,'7AI対戦完了');assert(errors.length===0,'ブラウザエラーなし: '+errors.join());
 doc.querySelector('[data-nav="menu"]')?.click();doc.querySelector('[data-nav="select"]').click();doc.querySelector('[data-ai="1"]').click();await ready(doc);
 output.textContent=`PASS ${checks} UI assertions / ${frame.clientWidth}px / 7AI対戦・再戦・入力ロック・レイアウト・エラーなし`;
}catch(e){output.textContent='FAIL '+e.stack}





