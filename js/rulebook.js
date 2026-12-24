import {rules,legal,resolve} from './battle-engine.js';
import {basics,commands,commandNames} from './rulebook-content.js';
import {setBattlePaused} from './battle-pause.js';
import {sound} from './audio.js';
let book,opener;
export const isRulebookOpen=()=>!!book?.open;
export function mountRulebook(navigation,icons){
 if(!book){
  book=document.createElement('dialog');book.id='rulebook';book.setAttribute('aria-labelledby','rulebook-title');
  book.innerHTML=`<header><h2 id="rulebook-title">ルールブック</h2><button type="button" data-close aria-label="ルールブックを閉じる">閉じる ×</button></header><p class="rulebook-pause">戦闘を一時停止中 · 閉じると続きから再開します</p><nav role="tablist" aria-label="ルールの種類">${['基本ルール','コマンド','相性表'].map((n,i)=>`<button type="button" role="tab" id="rule-tab-${i}" aria-controls="rule-panel-${i}" aria-selected="${i===0}" tabindex="${i===0?0:-1}" data-tab="${i}">${n}</button>`).join('')}</nav>${[0,1,2].map(i=>`<section role="tabpanel" id="rule-panel-${i}" aria-labelledby="rule-tab-${i}" tabindex="0" ${i?'hidden':''}></section>`).join('')}`;
  document.body.append(book);
  book.querySelector('#rule-panel-0').innerHTML=basics.map(([title,text])=>`<article><h3>${title}</h3><p>${text}</p></article>`).join('');
  book.querySelector('#rule-panel-1').innerHTML=commands.map((c,i)=>`<article><h3><span aria-hidden="true">${icons[i]}</span> ${commandNames[i]}</h3><dl><dt>必要チャージ</dt><dd>${c.need}</dd><dt>消費チャージ</dt><dd>${c.use}</dd><dt>効果</dt><dd>${c.effect}</dd><dt>ダメージ</dt><dd>${c.damage}</dd><dt>特殊条件</dt><dd>${c.special}</dd></dl></article>`).join('');
  book.querySelector('#rule-panel-2').innerHTML=`<p>行＝自分、列＝相手。各マスに受けるダメージとチャージの変化を表示します。HPは双方${rules.initialHP}として計算します。</p><div class="rulebook-charges">${['自分','相手'].map((n,i)=>`<label>${n}のチャージ <select data-charge="${i}">${Array.from({length:rules.maxCharge+1},(_,c)=>`<option ${c===rules.specialMinimum?'selected':''}>${c}</option>`).join('')}</select></label>`).join('')}</div><p>選べない組み合わせは「選択不可」と表示。チャージ妨害は被弾したチャージの増加失敗と蓄積分の減少です。</p><div class="rulebook-table" tabindex="0" aria-label="相性表（横スクロール可能）"></div>`;
  book.querySelector('[data-close]').onclick=()=>{sound('back');book.close();};
  book.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();book.close()}});
  book.addEventListener('close',()=>{if(book.open)return;setBattlePaused(false);document.body.classList.remove('rulebook-paused');if(opener?.isConnected)opener.focus()});
  function selectTab(index){book.querySelectorAll('[data-tab]').forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;book.querySelector(`#rule-panel-${i}`).hidden=i!==index})}
  book.querySelectorAll('[data-tab]').forEach((tab,i)=>{
   tab.onclick=()=>selectTab(i);
   tab.onkeydown=e=>{const next=e.key==='ArrowRight'?(i+1)%3:e.key==='ArrowLeft'?(i+2)%3:e.key==='Home'?0:e.key==='End'?2:null;if(next!==null){e.preventDefault();selectTab(next);book.querySelector(`[data-tab="${next}"]`).focus()}};
  });
  const draw=()=>{
   const [c,f]=[...book.querySelectorAll('[data-charge]')].map(el=>+el.value);
   book.querySelector('.rulebook-table').innerHTML=`<table><caption>ダメージ・チャージの相性表</caption><thead><tr><th scope="col">自分 ＼ 相手</th>${commandNames.map(n=>`<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>${commandNames.map((n,a)=>`<tr><th scope="row">${n}</th>${commandNames.map((_,b)=>{
    if(!legal(c).includes(a)||!legal(f).includes(b))return '<td>選択不可</td>';
    const r=resolve([rules.initialHP,c,rules.initialHP,f],a,b);
    return `<td>被ダメージ<br>自分 ${r.x} / 相手 ${r.y}<br>チャージ<br>自分 ${c}→${r.s[1]}<br>相手 ${f}→${r.s[3]}${a===0&&r.x?'<br>自分：チャージ妨害':''}${b===0&&r.y?'<br>相手：チャージ妨害':''}</td>`;
   }).join('')}</tr>`).join('')}</tbody></table>`;
  };
  book.querySelectorAll('[data-charge]').forEach(el=>el.onchange=draw);draw();
 }
 const button=document.createElement('button');button.type='button';button.className='rulebook-open';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','rulebook');
 button.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v15M12 5C8 2 4 3 2 4v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1Z"/></svg>ルール';
 button.onclick=e=>{e.stopPropagation();if(book.open)return;opener=button;setBattlePaused(true);document.body.classList.add('rulebook-paused');book.showModal();book.querySelector('[data-close]').focus()};navigation.append(button);
}
