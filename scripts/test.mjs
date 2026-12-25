import './serve.mjs';
import {spawn} from 'node:child_process';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const profile=await mkdtemp(path.join(tmpdir(),'panpan-test-'));
const child=spawn(chrome,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--user-data-dir='+profile,'--remote-debugging-port=9230','about:blank'],{stdio:'ignore'});
child.on('error',e=>{console.error(e);process.exit(1)});
async function connect(url){const ws=new WebSocket(url);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});let id=0;const pending=new Map();ws.addEventListener('message',e=>{const data=JSON.parse(e.data);if(data.id){pending.get(data.id)?.(data);pending.delete(data.id)}});return {ws,call:(method,params={})=>new Promise(resolve=>{pending.set(++id,resolve);ws.send(JSON.stringify({id,method,params}))})}}
let version;for(let i=0;i<100;i++){try{version=await fetch('http://localhost:9230/json/version').then(r=>r.json());break}catch{await delay(100)}}
if(!version)throw Error('Chrome could not start');let failed=false;
try{for(const route of ['tests/roguelite.html','tests/rogue-ai.html','tests/general-ui.html','tests/skill-effects.html','tests/ability-rematch.html','tests/ability-ui.html','tests/dialogue.html','tests/story-integration.html','tests/round-cutin.html','tests/round-cutin-integration.html','tests/rulebook.html','tests/fullscreen-layout.html','tests/tutorial-logic.html','tests/tutorial-navigation.html','tests/selection.html','tests/selection-integration.html','tests/characters.html','tests/specialist-update.html','tests/shared-backgrounds.html','tests/first-action-ready.html','tests/music-ready.html','tests/bully-critical.html','tests/body-audit-repairs.html','tests/clap-seams.html','tests/index.html','tests/action-effects.html','tests/animation.html','tests/clap-faces.html','tests/theorist.html','tests/backgrounds.html','tests/sprite-bottom-alignment.html','tests/fingers-horizontal-repairs.html','tests/cutouts.html','tests/turn-order.html','tests/turn-order.html?ai=6','tests/hearts.html','tests/desktop-layout.html','tests/desktop-layout.html?mobile=1','tests/ui.html','tests/ui.html?mobile=1','tests/developer.html']){
 const target=await fetch('http://localhost:9230/json/new?'+encodeURIComponent('http://localhost:8080/'+route),{method:'PUT'}).then(r=>r.json());
 const session=await connect(target.webSocketDebuggerUrl);
 // Wait for the target document before evaluating in its execution context.
 for(let retry=0;retry<100;retry++){
  const ready=await session.call('Runtime.evaluate',{expression:"location.pathname.startsWith('/tests/') && document.readyState!=='loading'"})
  if(ready.result?.result?.value)break
  await delay(50)
 }
 const response=await session.call('Runtime.evaluate',{expression:`new Promise(resolve=>{let n=0;const timer=setInterval(()=>{const text=document.querySelector('#result')?.textContent||'';if(/^(PASS|FAIL)/.test(text)||n++>12000){clearInterval(timer);resolve(text||'No output')}},20)})`,awaitPromise:true,returnByValue:true});
 const result=response.result?.result?.value||JSON.stringify(response);console.log(route+'\n'+result);if(!result.startsWith('PASS'))failed=true;
 session.ws.close();await fetch('http://localhost:9230/json/close/'+target.id);
}}finally{const browser=await connect(version.webSocketDebuggerUrl);browser.ws.send(JSON.stringify({id:1,method:'Browser.close'}));browser.ws.close()}
process.exit(failed?1:0);
