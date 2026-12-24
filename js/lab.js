import {csv} from './lab-export.js'
import {abilities,kits} from './abilities.js'
import {names,stages,defaults} from './legacy-core.js'
import {ids,roster} from './lab-engine.js'

const $=id=>document.getElementById(id)
const fmt=n=>n==null?'—':n.toFixed(2)
const pct=n=>n==null?'—':(100*n).toFixed(2)+'%'
const label=k=>abilities[k]?.name??names[k]
const options=keys=>keys.map(k=>`<option value="${k}">${label(k)}</option>`).join('')
const sides=[0,1]
const slot=type=>`<label>${type==='active'?'アクティブ':'パッシブ'}<select><option value="">なし</option>${options(Object.keys(abilities).filter(k=>!abilities[k].storyOnly&&abilities[k].type===type))}</select></label>`
$('pair').innerHTML=sides.map(i=>`<article><label>PLAYER 0${i+1}<select id="char${i}">${ids.map(id=>`<option value="${id}">${roster[id]} · ${stages[id]}</option>`).join('')}</select></label>
<div id="kit${i}" class="flex">${slot('active')+slot('passive').repeat(2)}</div></article>`).join('')
const slots=i=>[...$(`kit${i}`).querySelectorAll('select')]
for(const i of sides){
 const el=$(`char${i}`)
 el.value=i?7:1
 el.onchange=()=>slots(i).forEach((box,j)=>box.value=kits[el.value][j]??'')
 el.onchange()
}
$('mode').onchange=$('enabled').onchange=()=>{
 $('pair').hidden=$('mode').value==='grid'
 $('gridNote').hidden=!$('pair').hidden
 sides.forEach(i=>$(`kit${i}`).hidden=!$('enabled').checked)
}
const conditions=[
 [],
 ['自5','自0','その他'],['自0','自5','その他'],
 ['敵あり 自5','敵あり 自0','敵あり その他','敵0 自5','敵0 自1〜3','敵0 自0','敵0 自4'],
 ['自5','自4 敵HP≤3かつ敵<4','自4 上記以外で敵0','自4 その他','自0〜3 敵0','自0〜3 敵あり'],
 ['自5','自2〜4 敵あり','自2〜4 敵0','自1 敵あり','自1 敵0','自0 敵あり','自0 敵0']
]
function field(path,v,max=10000,min=0,step='any'){
 return `<input type="number" aria-label="${path}" data-path="${path}" value="${v}" min="${min}" max="${max}" step="${step}" required>`
}
function table(head,rows){
 return `<div class="scroll"><table><thead><tr>${head.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}
function reset(){
 const d=defaults
 $('editor').innerHTML=Object.entries(d.weights).map(([id,rows])=>`<details><summary>${roster[id]}</summary>${table(['条件（チャージ）',...names],rows.map((row,j)=>[conditions[id][j],...row.map((v,k)=>field('weights.'+id+'.'+j+'.'+k,v))]))}</details>`).join('')+
 `<div class="flex">${['unlockHeavy','ai6Mix','adapt','noise'].map(k=>`<label>${k}${field(k,d[k],1)}</label>`).join('')}
 ${d.rank.map((v,i)=>`<label>順位 ${i+1}${field('rank.'+i,v)}</label>`).join('')}
 ${Object.entries(d.eval).map(([k,v])=>`<label>評価 ${k}${field('eval.'+k,v,10000,-10000)}</label>`).join('')}
 <label>探索深度${field('depth',d.depth,32,1,1)}</label><label>反復数${field('iterations',d.iterations,2000,1,1)}</label></div>`
}
$('reset').onclick=reset
reset()
let report,worker,clock,start
function status(msg){
 $('status').textContent=`${msg} · ${((performance.now()-start)/1000).toFixed(1)} 秒`
}
function stop(msg){
 worker.terminate()
 clearInterval(clock)
 $('setup').disabled=$('start').disabled=false
 $('stop').disabled=true
 status(msg)
}
$('stop').onclick=()=>stop('中断')
$('form').onsubmit=e=>{
 e.preventDefault()
 const config=structuredClone(defaults)
 for(const input of $('editor').querySelectorAll('input')){
  const path=input.dataset.path.split('.'),key=path.pop()
  path.reduce((o,k)=>o[k],config)[key]=input.valueAsNumber
 }
 const grid=$('mode').value==='grid',enabled=$('enabled').checked
 const loadouts=sides.map(i=>slots(i).map(el=>el.value).filter(Boolean))
 if(!grid&&enabled&&loadouts.some(row=>new Set(row).size!==row.length)){
  $('status').textContent='同じパッシブを2つ指定できません'
  return
 }
 const options={config,grid,enabled,compare:$('compare').checked,characters:grid?null:sides.map(i=>+$(`char${i}`).value),
  loadouts:grid||!enabled?null:loadouts,seed:+$('seed').value,count:+$('count').value,limit:+$('limit').value}
 worker=new Worker('./js/lab-worker.js',{type:'module'})
 $('setup').disabled=$('start').disabled=$('json').disabled=$('csv').disabled=true
 $('stop').disabled=false
 $('results').textContent='シミュレーション中…'
 $('bar').value=0
 start=performance.now()
 status('準備中')
 clock=setInterval(()=>status(pct($('bar').value)),200)
 worker.onerror=e=>stop(e.message||'Worker 読み込み失敗')
 worker.onmessage=({data})=>{
  if(data.ready)return worker.postMessage(options)
  if(data.error)return stop(data.error)
  if(!data.report){$('bar').value=data.progress;return}
  report=data.report
  $('bar').value=1
  stop('完了 100%')
  $('json').disabled=$('csv').disabled=false
  render()
 }

}
function heat(run){
 return table(['P1 ↓ / P2 →',...ids.map(id=>roster[id]),'両側平均'],ids.map((id,i)=>[roster[id],...ids.map((_,j)=>{
  const k=i*7+j,v=run.rows[k].players[0].winRate
  return `<button data-index="${k}" style="background:${v==null?'#eee':`hsl(${v<.5?18:168} 65% ${95-60*Math.abs(v-.5)}%)`}">${pct(v)}</button>`
 }),pct(run.averages[i])]))
}
function render(){
 const {options:o,runs}=report
 $('results').innerHTML=`<p>SEED ${o.seed}　/　上限 ${o.limit} T　/　能力${o.enabled?'あり':'なし'}　/　全 ${(runs.length*runs[0].rows.length*o.count).toLocaleString()} 試合</p>`+
 (o.grid?'<p>セルは P1 勝率。選択すると詳細を表示します。緑は50%以上、橙は50%未満です。</p>'+runs.map((r,i)=>`<h3>${runs.length===2&&!i?'初期':'設定'} AI</h3>${heat(r)}`).join(''):'')+'<div id="detail"></div>'
 $('results').querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>{detail(+b.dataset.index);$('detail').scrollIntoView()})
 detail(0)
}
function detail(index){
 const rows=report.runs.map(r=>r.rows[index]),last=rows.at(-1)
 const show=(fn,format=String)=>rows.map(r=>format(fn(r))).join(' → ')
 const card=(title,fn,format)=>`<article>${title}<b>${show(fn,format)}</b></article>`
 $('detail').innerHTML=`<h2>${last.characters.map(id=>roster[id]).join('　vs　')}</h2>${rows.length===2?'<p>初期 AI → 設定 AI</p>':''}
 <div class="cards">${card('試合数',r=>r.games)}${sides.map(i=>card('P'+(i+1)+' 勝率',r=>r.players[i].winRate,pct)).join('')}${card('平均決着ターン',r=>r.meanTurns,fmt)}${card('平均ラウンド',r=>r.meanRounds,fmt)}${card('試合引き分け',r=>r.draws)}${card('上限超過',r=>r.capped)}</div>
 <h3>ラウンド別勝率</h3>${table(['ラウンド','P1','P2','引き分け数'],Array.from({length:Math.max(...rows.map(r=>r.byRound.length))},(_,j)=>[j+1,...sides.map(i=>show(r=>r.byRound[j]?.rates[i],pct)),show(r=>r.byRound[j]?.draws??0)]))}
 <div class="duo">${sides.map(i=>{
  const get=r=>r.players[i]
  const keys=[...names.keys(),...(last.loadouts?.[i]??[]).filter(k=>abilities[k].type==='active')]
  const metric=(k,key,format)=>show(r=>get(r).commands[k]?.[key]??(key==='uses'||key==='rate'?0:null),format)
  return `<div><h3>P${i+1}　${roster[last.characters[i]]}</h3>
  <p>${show(r=>get(r).wins)} 勝　${show(r=>get(r).losses)} 敗　最大 ${show(r=>get(r).maxStreak)} 連勝</p>
  ${table(['コマンド','回数','使用率','平均与ダメージ','成功率'],keys.map(k=>[label(k),metric(k,'uses'),metric(k,'rate',pct)+rows.map(r=>`<i style="width:${100*(get(r).commands[k]?.rate||0)}%"></i>`).join(''),metric(k,'meanDamage',fmt),metric(k,'successRate',pct)]))}
  ${last.loadouts?table(['能力','発動','成功率'],last.loadouts[i].map(k=>[label(k),show(r=>get(r).skills[k]?.uses??0),show(r=>get(r).skills[k]?.successRate,pct)])):''}</div>`
 }).join('')}</div>`
}
for(const ext of ['csv','json'])$(ext).onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([ext==='csv'?csv(report):JSON.stringify(report,null,2)],{type:ext==='csv'?'text/csv':'application/json'}))
 a.download=`panpan-${report.options.seed}.${ext}`
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$("start").disabled=false
