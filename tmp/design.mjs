import './serve.mjs';
import {spawn} from 'node:child_process';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const profile=await mkdtemp(path.join(tmpdir(),'panpan-test-'));
const child=spawn(chrome,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--user-data-dir='+profile,'--remote-debugging-port=19489','about:blank'],{stdio:'ignore'});
child.on('error',e=>{console.error(e);process.exit(1)});
async function connect(url){const ws=new WebSocket(url);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});let id=0;const pending=new Map();ws.addEventListener('message',e=>{const data=JSON.parse(e.data);if(data.id){pending.get(data.id)?.(data);pending.delete(data.id)}});return {ws,call:(method,params={})=>new Promise(resolve=>{pending.set(++id,resolve);ws.send(JSON.stringify({id,method,params}))})}}
let version;for(let i=0;i<100;i++){try{version=await fetch('http://localhost:19489/json/version').then(r=>r.json());break}catch{await delay(100)}}

try{
 const tab=(await fetch('http://localhost:19489/json/list').then(r=>r.json())).find(t=>t.url==='about:blank')
 const {call}=await connect(tab.webSocketDebuggerUrl)
 const read=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result?.result.value
 await call('Emulation.setDeviceMetricsOverride',{width:1320,height:1100,deviceScaleFactor:1,mobile:false})
 await call('Page.navigate',{url:'http://localhost:18489/previews/skill-design.html'})
 for(let i=0;i<80&&!await read("document.querySelectorAll('.card').length===6");i++)await delay(100)
 await read('document.fonts.ready.then(()=>true)')
 await delay(2300)
 const height=await read('document.querySelector("main").offsetHeight')
 const shot=await call('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:1320,height,scale:1}})
 ;(await import('node:fs')).writeFileSync('previews/skill-design.png',Buffer.from(shot.result.data,'base64'))
 console.log(height)
 await read('document.querySelector("#all").click()')
 await delay(1850)
 console.log('effects',await read("document.querySelectorAll('.hit').length"))
 await delay(1500)
 console.log('ready',await read("document.querySelectorAll('.card:enabled').length"))
}finally{child.kill();setTimeout(()=>process.exit(),200)}