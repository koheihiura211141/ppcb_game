import {loadStory,mountDialogue} from './dialogue.js';
import {preloadRoundCutins,playRoundCutin,resetRoundCutin} from './round-cutin.js';
import {mountRulebook,isRulebookOpen} from './rulebook.js';
import {battleDelay,whenBattleResumed} from './battle-pause.js';
import {Tutorial} from './tutorial.js';
import {mountCharacterSelect,preloadSelectionImages} from './character-select.js';
import {mountMenu,menuReady} from './menu.js';

import {resolve,legal,end,flip} from './battle-engine.js';
import {ai,record,stages,names} from './ai-engine.js';
import {award} from './round-manager.js';
import {settings,saveSettings} from './settings.js';
import {assets,animation,prepareSprites,pose,clap,wait,setCharacter,characterMarkup} from './animation.js';
import {sound,unlockAudio,battleCue,specialReady,actionSoundsReady} from './audio.js';
import {startStartup} from './startup.js?v=white-skip1';
import {$,fighter} from './ui.js';
const soundToggle=document.createElement('button');
soundToggle.id='sound-toggle';
soundToggle.type='button';
const pageControls=document.createElement('nav');
pageControls.className='page-controls';
pageControls.setAttribute('aria-label','音と設定');
document.body.insertBefore(pageControls,$('app'));
soundToggle.innerHTML='<svg viewBox="0 0 40 32" aria-hidden="true" focusable="false"><path class="speaker-body" d="M4 11h7l10-8v26l-10-8H4z"/><g class="speaker-waves"><path d="M26 10a9 9 0 0 1 0 12M30 5a16 16 0 0 1 0 22"/></g><path class="speaker-cross" d="m27 11 10 10m0-10L27 21"/></svg>';
function syncSoundToggle(){
 const button=soundToggle;
 button.title=settings.sound?'音をオフにする':'音をオンにする';
 button.setAttribute('aria-pressed',String(settings.sound));
 button.setAttribute('aria-label',settings.sound?'音をオフにする':'音をオンにする');
}
soundToggle.addEventListener('click',()=>{
 settings.sound=!settings.sound;
 if(settings.sound){if(settings.volume===0)settings.volume=.4;unlockAudio();}
 saveSettings();
});
window.addEventListener('panpan-settings-change',syncSoundToggle);
syncSoundToggle();
const descriptions=['','まずは気軽に。いろいろな技を試してくる。','チャージをためて、通常攻撃をくり返す。','こちらのチャージを警戒して、ガード多め。','じっくりためて必殺技。追い込まれると戦法が変化。','強攻撃を中心に、力強く攻めてくる。','技ごとの期待評価から、堅実な一手を選ぶ。','8ターン先読みと混合戦略。過去の行動にも適応。'];
const icons=['⚡','◆','✊','✹','★'],colors=['#ffd34e','#225f9e','#b83a32','#a84b09','#68419b'];
let id=1,s,score,hist,logs,round,turn,total,dealt,taken,phase='title',hidden,lastDraw=false;
const mobileBattle=window.matchMedia('(max-width:700px)');
function arrangeBattleOverlays(){
 const arena=document.querySelector('.battle-stage .arena'),stage=document.querySelector('.battle-stage');
 if(!arena||!$('callout')||!$('opponent-status'))return;
 if(mobileBattle.matches){
  arena.append($('callout'));stage.append($('opponent-status'));
 }else{
  arena.append($('callout'));document.querySelector('.battle-controls').prepend($('opponent-status'));
 }
}
mobileBattle.addEventListener('change',()=>{arrangeBattleOverlays();arrangeTutorialPanel()});
let disposeMenu,selectionRequest=0;let tutorial=null;
function show(html,battlePage=false){disposeDialogue?.();disposeDialogue=null;document.body.classList.toggle('dialogue-screen',phase==='dialogue');resetRoundCutin();const settingsShortcut=$('settings-open');document.body.prepend(settingsShortcut);selectionRequest++;disposeMenu?.();disposeMenu=null;document.body.classList.toggle('selection-screen',phase==='select');document.body.classList.toggle('menu-screen',phase==='menu');document.body.classList.toggle('title-screen',phase==='title');$('app').classList.toggle('battle-page',battlePage);$('app').innerHTML=html;$('app').dataset.phase=phase;pageControls.hidden=battlePage;if(battlePage){document.querySelector('.battle-navigation').append(settingsShortcut,soundToggle);arrangeBattleOverlays();}else{pageControls.append(settingsShortcut,soundToggle);}window.scrollTo(0,0)}
function title(){storyRun=null;storyRequest++;phase='title';startStartup({menuReady,onMenu:menu,titleOnly:true})}
function menu(){storyRun=null;storyRequest++;tutorial=null;preloadSelectionImages().catch(()=>{});setCharacter(1);phase='menu';show('');disposeMenu=mountMenu($('app'),key=>{if(key==='story')story();if(key==='free')select();if(key==='encyclopedia')encyclopedia();if(key==='tutorial')startTutorial().catch(fatal);if(key==='settings'){phase='settings';show('<section class="help"><h1>設定</h1><button data-nav="menu">もどる</button></section>');$('settings-open').click()}})}
function story(){
 phase='story';
 show(`<section class="story-picker" aria-label="ストーリーモード">
  <h1 aria-label="ストーリーモード"></h1>
  <button data-nav="normal" aria-label="ノーマル" aria-describedby="normal-description"></button>
  <button data-nav="roguelite" aria-label="ローグライト" aria-describedby="roguelite-description"></button>
  <div class="story-note">
   <div id="normal-description"><b>ノーマル：</b>勝ち進んでストーリーを楽しもう！</div>
   <div id="roguelite-description"><b>ローグライト：</b>全員特殊能力アリ。勝つたびに能力GET！</div>
  </div>
  <button data-nav="menu" aria-label="戻る"></button>
 </section>`);
}
let disposeDialogue,storyRun=null,storyData,storyRequest=0;
async function playStoryScene(sceneId,next){
 const request=++storyRequest;
 try{
  storyData??=await loadStory();if(request!==storyRequest)return;
  const scene=storyData.scenes[sceneId??storyData.prologue];
  if(!scene?.dialogues?.some(d=>d.text)){next();return}
  phase='dialogue';show('');
  disposeDialogue=mountDialogue($('app'),scene,storyData.assets,()=>{disposeDialogue=null;next()});
 }catch(error){fatal(error)}
}
async function storyMode(mode){
 tutorial=null;storyRun={mode,index:0};
 await playStoryScene(null,storyBeforeBattle);
}
function storyBeforeBattle(){
 if(!storyRun)return;
 const stage=storyData.stages[storyRun.index];
 playStoryScene(stage.before,()=>start(stage.opponent));
}
function storyAfterBattle(won){
 if(!storyRun)return;const stage=storyData.stages[storyRun.index];
 playStoryScene(won?stage.win:stage.lose,()=>{
  if(!won){phase='story-result';show('<section class="help"><h1>もう一度挑戦しよう</h1><button data-story="retry">再挑戦</button><button data-nav="menu">メニューへ</button></section>');return}
  const next=()=>{if(++storyRun.index<storyData.stages.length)storyBeforeBattle();else playStoryScene(storyData.endingBefore,()=>playStoryScene(storyData.ending,storyEnding))};
  if(storyRun.mode==='ローグライトモード'&&storyRun.index<storyData.stages.length-1){
   const run=storyRun;let resumed=false;const resume=()=>{if(resumed||storyRun!==run)return;resumed=true;next()};
   const event=new CustomEvent('panpan-story-reward',{cancelable:true,detail:{stage:storyRun.index+1,resume}});
   if(!window.dispatchEvent(event))return;
   phase='story-reward';show('<section class="help"><h1>対戦クリア！</h1><p>報酬選択機能は準備中です。</p><button data-story="continue">次の対戦へ</button><button data-nav="menu">メニューへ</button></section>');
   document.querySelector('[data-story="continue"]').onclick=resume;
  }else next();
 });
}
function storyEnding(){phase='story-ending';show('<section class="help"><h1>全対戦クリア！</h1><button data-nav="menu">メニューへ</button></section>')}
function encyclopedia(){phase='encyclopedia';show(`<section class="help"><h1>能力図鑑</h1><p>チャージをためて、相手の一手を読もう。</p><dl><dt>チャージ</dt><dd>チャージを1ためる（最大5）。攻撃を受けると失敗し、蓄積分も1減少。</dd><dt>ガード</dt><dd>通常攻撃・強攻撃を防ぐ。必殺技は1ダメージだけ軽減。</dd><dt>通常攻撃</dt><dd>消費1。チャージ中の相手に1ダメージ。</dd><dt>強攻撃</dt><dd>消費2。チャージ中に2、通常攻撃中に1ダメージ。</dd><dt>必殺技</dt><dd>チャージ4以上で全消費。その数だけダメージ。</dd></dl><button data-nav="menu">もどる</button></section>`)}
async function select(){storyRun=null;
 const request=++selectionRequest;
 try{
  await preloadSelectionImages();
  const prepared=document.createElement('div');
  const dispose=mountCharacterSelect(prepared,{onStart:n=>start(n).catch(fatal),onBack:menu});
  try{await Promise.all([...prepared.querySelectorAll('img')].map(img=>img.decode()));}
  catch(error){dispose();throw error;}
  if(request!==selectionRequest){dispose();return;}
  phase='select';show('');$('app').append(...prepared.childNodes);disposeMenu=dispose;
 }catch(error){if(request===selectionRequest)fatal(error);}
}
function help(){phase='help';show(`<section class="help"><p class="eyebrow">HOW TO PLAY</p><h2>ためる。守る。相手を読む。</h2><p>拍手2回 → 技を選ぶ → 同時公開・結果 → 次の拍手！<br>相手のHPを0にするとラウンド勝利。2本先取で対戦勝利です。</p><ol><li><b>チャージ</b>：チャージ＋1（最大5）。被弾すると増加失敗、蓄積分も1減少。</li><li><b>ガード</b>：通常・強攻撃を完全防御。必殺技は1ダメージだけ軽減。</li><li><b>通常攻撃</b>：消費1。チャージ中の相手に1ダメージ。同じ攻撃とは相殺。</li><li><b>強攻撃</b>：消費2。チャージ中に2、通常攻撃中に1ダメージ。同じ攻撃とは相殺。</li><li><b>必殺技</b>：チャージ4以上で全消費。その数だけダメージ。通常・強攻撃に一方的に勝ちます。同威力の必殺技は相殺、異なる威力は差分ダメージ。</li></ol><p class="note">各ラウンドはHP4・チャージ0から。引き分けは取得数に加えず同じラウンドを再戦。本編にターン制限はありません。</p><button class="primary" data-nav="select">相手を選ぶ →</button><button data-nav="menu">タイトルへ</button></section>`)}
function prepare(){hidden=tutorial&&!tutorial.step.practice?{a:tutorial.step.enemy}:ai(id,flip(s),score[0],hist,Math.random)}
async function beginTurn(){
 phase='clapping';$('app').dataset.turnStage='clap';prepare();pose('idle');$('effect').className='effect';$('callout').textContent='パン、パン！';update();
 await prepareSprites();await whenBattleResumed();await clap();await whenBattleResumed();
 pose('idle');phase='play';$('app').dataset.turnStage='command';$('callout').textContent='コマンドを選ぼう！';update();
}
async function beginRound(){
 phase='round-cutin';$('app').dataset.turnStage='round-cutin';
 pose('idle');$('callout').textContent='';update();
 if(await playRoundCutin(document.querySelector('.battle-stage .arena'),round))await beginTurn();
}
async function start(n=id){
 id=n;setCharacter(id);s=[4,0,4,0];score=[0,0];hist=[];logs=[];round=turn=1;total=dealt=taken=0;
 if(tutorial)s=tutorial.step.initial.slice();phase='loading';show('<section class="battle-loading" role="status" aria-live="polite" aria-busy="true"><h2>対戦準備中…</h2><p>画像を読み込んでいます。</p></section>');
 try{
  await Promise.all([prepareSprites(true),imageReady,...(tutorial?[]:[preloadRoundCutins()])]);
  phase='clapping';battle();if(tutorial){phase='tutorial-before';update();tutorialMessage(tutorial.step.before,true)}else await beginRound();
 }catch(e){fatal(e)}
}
async function startTutorial(){tutorial=new Tutorial();await start(1)}
function arrangeTutorialPanel(){
 const panel=$('tutorial-panel');if(!panel)return;
 // Keep the guide outside the arena and controls at every viewport width.
 document.querySelector('.battle-layout')?.before(panel);
}
function tutorialMessage(text,next=false){
 const panel=$('tutorial-panel');if(!panel)return;
 panel.querySelector('p').textContent=text;
 const nextButton=panel.querySelector('[data-tutorial="next"]');
 nextButton.disabled=!next;
 nextButton.textContent=phase==='tutorial-before'?'始める':'次へ';
 panel.querySelector('strong').textContent='STEP '+(tutorial.index+1)+' / '+tutorial.steps.length+' · '+tutorial.step.title;
}
function mountTutorial(){
 if(!tutorial)return;
 document.querySelector('.section-heading h2').textContent='チュートリアル';
 document.querySelector('[data-nav="title"]').hidden=true;
 const navigation=document.querySelector('.battle-navigation');
 const utilities=document.createElement('div');
 utilities.className='tutorial-utilities';
 utilities.append($('settings-open'),soundToggle);
 navigation.before(utilities);
 navigation.insertAdjacentHTML('beforeend','<button data-tutorial="restart">最初から</button><button data-tutorial="exit">途中終了</button>');
 navigation.querySelector('[data-tutorial="exit"]').textContent=tutorial.index===9?'終了する':'途中終了';
 const panel=document.createElement('section');panel.id='tutorial-panel';panel.className='tutorial-panel';
 panel.innerHTML='<div><strong></strong><p aria-live="polite"></p><nav><button data-tutorial="previous">前へ</button><button data-tutorial="next">次へ</button></nav></div>';

 document.querySelector('.battle-layout').before(panel);arrangeTutorialPanel();
}
function highlightTutorialChanges(){
 if(!tutorial||!['tutorial-after','tutorial-round'].includes(phase))return;
 for(const change of tutorial.feedback||[]){
 const meter=document.querySelector(change.target);if(!meter)continue;
 meter.classList.add('tutorial-meter-focus');
 const value=meter.querySelector('small');
 if(value)value.textContent=change.before+' → '+change.after;
 const note=document.createElement('p');note.className='tutorial-change-note';
 note.textContent='👈 ここを見よう：'+change.label+' '+change.before+' → '+change.after;
 meter.closest('.fighter').append(note);
 }
 if(tutorial.index===8){
 $('hud').classList.add('tutorial-meter-focus');
 const note=document.createElement('small');note.className='tutorial-change-note';note.textContent='ここでラウンドを確認';$('hud').append(note);
 }
}
function tutorialPrevious(){
 // Results go back to this lesson's introduction; introductions go to the preceding lesson.
 if(phase==='tutorial-before'&&tutorial.index>0)tutorial.index--;
 tutorial.canAdvance=false;
 s=tutorial.step.initial.slice();score=[0,0];round=turn=1;hist=[];logs=[];
 phase='tutorial-before';battle();update();tutorialMessage(tutorial.step.before,true);
}
async function tutorialNext(){
 if(phase==='tutorial-complete'){sound('back');menu();return}
 if(phase==='tutorial-before'){await beginTurn();tutorialMessage(tutorial.step.before);return}
 if(phase!=='tutorial-after'||!tutorial.canAdvance)return;
 if(!tutorial.advance()){phase='tutorial-complete';update();tutorialMessage('チュートリアル完了！ 次へでメニューに戻ります。',true);return}
 s=tutorial.step.initial.slice();score=[0,0];round=turn=1;hist=[];logs=[];
 phase='tutorial-before';battle();update();tutorialMessage(tutorial.step.before,true);
}
function battle(){
 show(`<div class="section-heading"><h2>${stages[id]}</h2><aside id="hud" class="round-panel" aria-label="ラウンドとターン"></aside><div class="battle-navigation"><button data-nav="title">タイトルへ</button></div></div>
 <div class="battle-layout">
  <section class="battle-stage" aria-label="バトル表示">
   <div class="arena">${characterMarkup('idle','boy')}<div class="effect" id="effect"></div><div id="opponent-status" class="opponent-status" aria-label="相手の状態"></div></div>
   <div id="callout" class="callout" aria-live="polite">パン、パン！</div>
  </section>
  <aside class="battle-controls">
   <div class="versus-divider"><img src="assets/ui/vs_retro.png" alt="VS" width="614" height="82"></div>
   <section id="player-status" aria-label="プレイヤーの状態"></section>
   <section class="command-panel" aria-label="コマンド選択"><div class="actions">${names.map((n,a)=>`<button data-action="${a}" style="--action:${colors[a]}"><b>${icons[a]}</b>${n}<small>${['消費0 · チャージ＋1','消費0','消費1','消費2','4以上 · 全消費'][a]}</small></button>`).join('')}</div></section>
  </aside>
 </div>
 <div class="result" aria-live="polite"><p id="message">相手のチャージを見て、技を選ぼう。</p><small id="detail">拍手が終わるとコマンド選択。選択後、双方の技を同時公開。</small></div>
 <details class="history" id="history-panel"><summary>直近のバトル履歴</summary><ol id="log"></ol></details>`,true);mountTutorial();mountRulebook(document.querySelector('.battle-navigation'),icons);update();
}
function update(){
 $('app').dataset.phase=phase;if(!$('hud'))return;
 if(tutorial){
 const locked=['loading','animating','clapping'].includes(phase);
 document.querySelectorAll('[data-tutorial="previous"],[data-tutorial="restart"],[data-tutorial="exit"]').forEach(b=>b.disabled=locked||(b.dataset.tutorial==='previous'&&phase==='tutorial-before'&&tutorial.index===0));
 if(locked&&$('tutorial-panel'))$('tutorial-panel').querySelector('[data-tutorial="next"]').disabled=true;
 }
 $('hud').classList.remove('tutorial-meter-focus');
 $('hud').innerHTML=`<strong>ROUND ${round}</strong><hr><strong>TURN ${turn}</strong><small>${phase==='play'?'コマンド選択':phase==='clapping'?'拍手中':'結果表示'}</small>`;
 $('opponent-status').innerHTML=fighter('相手',s[2],s[3],score[1],true);
 $('player-status').innerHTML=fighter('あなた',s[0],s[1],score[0]);
 document.querySelectorAll('[data-action]').forEach(b=>{b.disabled=phase!=='play'||!legal(s[1]).includes(+b.dataset.action)||(tutorial&&!tutorial.allowed(+b.dataset.action));b.classList.toggle('tutorial-highlight',!!tutorial&&phase==='play'&&tutorial.step.highlight?.includes(+b.dataset.action))});
 highlightTutorialChanges();
 $('history-panel').hidden=!settings.history;$('log').innerHTML=logs.slice(0,30).map(l=>`<li>${l}</li>`).join('');
}
const specialImage=new Image();
specialImage.alt='';
specialImage.className='hero-special';
specialImage.src='assets/ui/hero-special.png';
const imageReady=specialImage.decode().catch(()=>false);

async function revealAction(a,b,result){
 const cue=battleCue(a,b,result);
 const cutin=a===4&&settings.motion&&settings.speed!=='none';
 if(settings.sound)await actionSoundsReady;
 await whenBattleResumed();
 if(cutin){
  await Promise.all([imageReady,settings.sound&&specialReady]);
  await whenBattleResumed();
  const effect=$('effect');
  const duration=1200;
  effect.classList.add('fx-4');
  specialImage.style.animationDuration=(duration*(settings.speed==='fast'?animation.fastMultiplier:1))+'ms';
  if(specialImage.naturalWidth)effect.append(specialImage);
  sound('special');
  await wait(duration);
  await whenBattleResumed();
  specialImage.remove();
 }
 const attackMs=cue&&sound(cue);
 const damage=result.x||result.y;
 await Promise.all([
  !cutin&&wait(animation.revealMs),
  damage&&attackMs&&battleDelay(cue==='beam'?1500:attackMs)
 ]);
 await whenBattleResumed();
 if(damage)sound(damage===1?'damage-small':'damage-large');
}
async function act(a){if(isRulebookOpen())return;if(phase!=='play'||!legal(s[1]).includes(a)||(tutorial&&!tutorial.allowed(a)))return;phase='animating';update();const old=s.slice(),b=hidden.a;$('app').dataset.turnStage='reveal';$('callout').textContent=`あなた：${names[a]} ／ 相手：${names[b]}`;const r=resolve(old,a,b);
 const opponentPose=['charge','guard','attack','heavy-attack','special'][b];
 const playerBlocked=a===1&&(b===2||b===3)&&r.x===0;
 pose(opponentPose,playerBlocked?'guard':opponentPose);
 await revealAction(a,b,r);await whenBattleResumed();record(hist,old,a);s=r.s;total++;dealt+=r.y;taken+=r.x;if(r.y)pose(s[2]===0||r.y>=3?'damage-critical':r.y===2?'damage-large':'damage-small');if(settings.motion&&settings.speed!=='none'&&r.x)$('effect').className='effect fx-hit';const clash=a>=2&&b>=2&&!r.x&&!r.y;if(clash&&settings.motion&&settings.speed!=='none')$('effect').className='effect fx-clash';await wait(animation.damageMs);await whenBattleResumed();const extras=[];for(const [who,action,damage,c,nc] of [['あなた',a,r.x,old[1],s[1]],['相手',b,r.y,old[3],s[3]]]){if(action===0)extras.push(`${who}：${damage?'チャージ失敗'+(c?'・蓄積−1':''):nc===c?'チャージMAX':'チャージ成功＋1'}`);if(action===1&&[2,3].includes(who==='あなた'?b:a))extras.push(`${who}：ガード成功`);if(action===1&&(who==='あなた'?b:a)===4)extras.push(`${who}：ガードで1軽減`)}if(clash)extras.push('攻撃相殺');const message=`あなた ${names[a]} ／ 相手 ${names[b]} ｜ 与えたダメージ ${r.y}・受けたダメージ ${r.x}`;logs.unshift(`R${round} T${turn}　${message} ／ ${extras.join('・')} ／ CHG ${old[1]}→${s[1]}・相手 ${old[3]}→${s[3]}`);$('app').dataset.turnStage='result';$('message').textContent=message;$('detail').textContent=extras.join(' ／ ')||'双方のチャージ消費を反映しました。';update();await wait(animation.resultMs);await whenBattleResumed();const v=end(s);if(tutorial){tutorial.feedback=[
 {target:'#player-status .hp',label:'あなたのHP',before:old[0],after:s[0]},
 {target:'#player-status .ch',label:'あなたのチャージ',before:old[1],after:s[1]},
 {target:'#opponent-status .hp',label:'相手のHP',before:old[2],after:s[2]},
 {target:'#opponent-status .ch',label:'相手のチャージ',before:old[3],after:s[3]}
 ].filter(change=>change.before!==change.after);
 if(tutorial.index===2&&r.x===0)tutorial.feedback.unshift({target:'#player-status .hp',label:'ガード成功！ あなたのHPは減らない',before:old[0],after:s[0]});
 }if(tutorial&&!tutorial.step.practice){tutorial.complete({old,state:s,action:a,enemy:b,result:r});phase='tutorial-after';update();tutorialMessage(tutorial.step.after,tutorial.canAdvance);return}if(v!==null){const result=award(score,v);score=result.score;lastDraw=v===0;phase=result.finished?'match':'round';resultScreen(v,result.finished)}else{turn++;await beginTurn()}}
function resultScreen(v,finished){if(tutorial){
 if(finished){tutorial.complete({outcome:v,finished});phase='tutorial-after';update();tutorialMessage(v===1?'正良ジンタに勝利！ 2本先取で対戦の勝利です。':'実践バトル終了。下のボタンから実践を再挑戦できます。',true);return}
 phase='tutorial-round';update();tutorialMessage(v===0?'引き分け。同じラウンドをやり直します。':'ラウンド終了。現在 '+score[0]+' 対 '+score[1]+'。次はHP4・チャージ0からです。',true);return;
 }if(finished&&storyRun){phase='story-result';show(`<section class="help"><h1>対戦${v===1?'勝利！':'敗北'}</h1><p>${score[0]} − ${score[1]}</p><button data-story="result">次へ</button></section>`);document.querySelector('[data-story="result"]').onclick=()=>{if(phase!=='story-result')return;phase='story-transition';storyAfterBattle(v===1)};return}const label=v===0?'引き分け':v===1?'勝利！':'敗北';show(`<section class="result-screen"><p class="eyebrow">${finished?'MATCH RESULT':`ROUND ${round} RESULT`}</p><h1>${finished?'対戦':'ラウンド'}${label}</h1>${characterMarkup(v===1?"defeat":v===-1?"victory":"idle")}<p class="score">${score[0]} − ${score[1]}</p><p>あなた ／ 相手</p>${finished?`<p>合計 ${total}ターン ／ 与えたダメージ ${dealt} ／ 受けたダメージ ${taken}</p>`:'<p>次もHP4・チャージ0から、もう一本。</p>'}<div class="menu">${finished?'<button class="primary" data-next="rematch">同じAIと再戦</button><button data-nav="select">AIを選び直す</button>':'<button class="primary" data-next="round">'+(v===0?'同じラウンドを再戦':'次のラウンドへ →')+'</button>'}<button data-nav="title">タイトルへ</button></div></section>`)}
$('app').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||isRulebookOpen())return;
 if(b.dataset.nav==='title'&&b.closest('.result-screen')){
  sound('back');
  const dialog=$('return-title');
  dialog.onclick=event=>{
   const choice=event.target.closest('button');
   if(!choice)return;
   dialog.close();
   if(choice.value==='yes')title();
  };
  dialog.showModal();
  return;
 }
 if(b.dataset.story==='retry'){storyBeforeBattle();return}if(b.dataset.tutorial){if(['loading','animating','clapping'].includes(phase))return;
 if(b.dataset.tutorial==='exit'){sound('back');menu();return}
 if(b.dataset.tutorial==='previous'){sound('back');tutorialPrevious();return}
 if(b.dataset.tutorial==='restart'){startTutorial().catch(fatal);return}
 if(b.dataset.tutorial==='next'){
 if(phase==='tutorial-round'){if(!lastDraw)round++;s=[4,0,4,0];turn=1;phase='clapping';battle();beginTurn().catch(fatal);tutorialMessage('自由にコマンドを選んで、2本先取を目指そう。');return}
 if(phase==='tutorial-after'&&tutorial.step.practice&&!tutorial.canAdvance){s=tutorial.step.initial.slice();score=[0,0];round=turn=1;hist=[];logs=[];phase='tutorial-before';battle();update();tutorialMessage(tutorial.step.before,true);return}
 tutorialNext().catch(fatal);return}return}
 if(phase==='loading'||phase==='animating'||phase==='clapping'||phase==='round-cutin')return;
 if(['title','menu'].includes(b.dataset.nav))sound('back');
 if(b.dataset.nav)({title,menu,select,help,story,normal:()=>storyMode('通常モード'),roguelite:()=>storyMode('ローグライトモード')}[b.dataset.nav])();if(b.dataset.ai)start(+b.dataset.ai);if(b.dataset.action!==undefined)act(+b.dataset.action).catch(fatal);if(b.dataset.next==='rematch')start();if(b.dataset.next==='round'){if(!lastDraw)round++;s=[4,0,4,0];turn=1;phase='round-cutin';battle();beginRound().catch(fatal)}});
$('settings-open').onclick=()=>{for(const k of ['sound','volume','speed','history','motion']){const el=$(k);if(el.type==='checkbox')el.checked=settings[k];else el.value=settings[k]}$('settings').returnValue='';$('settings').showModal()};
$('settings').addEventListener('close',()=>{for(const k of ['sound','volume','speed','history','motion']){const el=$(k);settings[k]=el.type==='checkbox'?el.checked:k==='volume'?+el.value:el.value}saveSettings();if($('settings').returnValue==='save')sound('back');update();if(phase==='settings')menu()});
function fatal(e){disposeDialogue?.();disposeDialogue=null;phase='error';$('app').textContent='読み込み・動作エラー：'+e.message+'。HTTPサーバーから開いてください。';console.error(e)}
prepareSprites().catch(console.error);
preloadRoundCutins().catch(console.error);
startStartup({menuReady,onMenu:menu});





