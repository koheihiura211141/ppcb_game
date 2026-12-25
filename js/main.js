import {loading,finishBoot} from './loading.js'; 
import {trackMatch,trophyStore,trophyKey} from './trophies.js'
import {library,album,celebrate} from './records-ui.js'
import {mountRewards,mountBook} from './ability-ui.js'
import {music,battleMusic,prepareMusic,withMusicPaused} from './music.js';
import {abilities,describe,skillName} from './abilities.js'
import {createMatch,resetRound,basic,status,play} from './ability-match.js'
import {chooseOpponent} from './ability-ai.js'
import {prepareCutins,revealPose,showSkill,showPassives} from './special-cutin.js';
import {playEnding} from './ending.js';
import {loadStory,prepareDialogue,mountDialogue} from './dialogue.js';
import {preloadRoundCutins,playRoundCutin,resetRoundCutin} from './round-cutin.js';
import {mountRulebook,isRulebookOpen} from './rulebook.js';
import {battleDelay,whenBattleResumed} from './battle-pause.js';
import {Tutorial} from './tutorial.js';
import {mountCharacterSelect,preloadSelectionImages,selectionCharacters} from './character-select.js';
import {mountMenu,menuReady} from './menu.js';

import {resolve,legal,end,flip,rules,cost} from './battle-engine.js';
import {record,names} from './ai-engine.js';
import {award} from './round-manager.js';
import {settings,saveSettings,settingsKey} from './settings.js';
import {shakeDamage,playClash,assets,animation,prepareSprites,pose,clap,clapFace,wait,setCharacter,characterMarkup} from './animation.js';
import {sound,unlockAudio,battleCue,actionSoundsReady,bindSelectionSounds} from './audio.js';
import {startStartup} from './startup.js?v=white-skip1';
import {$,fighter} from './ui.js';
const records=trophyStore()
let tracker
const freeOwned=[null,null,null]
let match,opening=[],pendingRound,freeSkills=false
let wallMusicPending=false
let guardedAttacks=0;
function initializeRound(loser){
 guardedAttacks=0;
 tracker?.reset()
 s=[4,0,4,0]
 opening=[]
 pendingRound=null
 if(!match)return
 const next=structuredClone(match)
 const initial=resetRound(next,score,loser)
 opening=initial.events
 if(opening.length)pendingRound={match:next,s:initial.s}
 else {match=next;s=initial.s}
}
function skillResults(events){
 // Keep the display order consistent with the cut-ins, without changing combat order.
 return [...events].sort((a,b)=>Number(abilities[a.id].cost==null)-Number(abilities[b.id].cost==null))
  .map(({side,id,message})=>`<span class="skill-result">${side?'相手':'あなた'}・${skillName(id)} ${message}</span>`).join('')
}
function abilityPanel(){
 const dialog=$('skill-panel')
 dialog.innerHTML='<form method="dialog"><button>閉じる</button></form>'+match.map((p,i)=>
  [...p.ids].map(key=>{
   const active=status(p,key,s[2*i+1],s[3-2*i],s[2*i],s[2-2*i])
   const state=active?.label??({
    rush:'残り'+(abilities.rush.roundLimit-(p.uses.rush||0))+'回',
    vampire:'累計 '+p.blood+'/2',iron:'ガード成功 '+p.guards+'回',siege:'ガード成功 '+p.guards+'回'+(p.ready?'・強化中':''),
    denial:p.used.has(key)?'使用済み':'残り1回',grit:p.used.has(key)?'使用済み':'残り1回',
    miracle:p.turn===1?'初手は無効':'発動確率50％',
    pride:opening.some(event=>event.side===i&&event.id==='pride')?'発動済み':'未発動',
    justice:p.deciding?'敗北で決着':'決着前',wall:'最大HP '+p.max,
    mercy:s[2-2*i]<=match[1-i].max/2?'強化中':'未発動'
   })[key]??''
   return '<b>'+(i?'相手':'あなた')+'　'+(p.sealed?'ラウンド終了まで封印中 ':'')+state+'</b>'+describe(key)
  }).join('')).join('')
 dialog.showModal()
}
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
function show(html,battlePage=false){disposeDialogue?.();disposeDialogue=null;document.body.classList.toggle('dialogue-screen',phase==='dialogue');resetRoundCutin();const settingsShortcut=$('settings-open');document.body.prepend(settingsShortcut);selectionRequest++;disposeMenu?.();disposeMenu=null;document.body.classList.toggle('selection-screen',phase==='select');document.body.classList.toggle('menu-screen',phase==='menu');document.body.classList.toggle('title-screen',phase==='title');$('app').classList.toggle('battle-page',battlePage);$('app').innerHTML=html;
for(const img of $('app').querySelectorAll('img[src]')){
 if(img.complete&&img.naturalWidth)continue;
 img.style.visibility='hidden';
 loading(img.decode(),{immediate:true}).then(()=>{img.style.visibility=''},error=>{
  if(img.isConnected)fatal(error);
 });
}
$('app').dataset.phase=phase;pageControls.hidden=battlePage;if(battlePage){document.querySelector('.battle-navigation').append(settingsShortcut,soundToggle);arrangeBattleOverlays();}else{pageControls.append(settingsShortcut,soundToggle);}window.scrollTo(0,0)}
async function menu(){
 const request=++storyRequest;
 selectionRequest++;
 phase='loading';
 const ready=music('menu');
 if(settings.sound&&settings.volume)await loading(ready,{immediate:true});
 if(request!==storyRequest)return;
 storyRun=null;tutorial=null;preloadSelectionImages().catch(()=>{});setCharacter(1);phase='menu';show('');disposeMenu=mountMenu($('app'),key=>{if(key==='story')story();if(key==='free')select();if(key==='encyclopedia')dataMenu();if(key==='tutorial')startTutorial().catch(fatal);if(key==='settings'){phase='settings';show('<section class="help"><h1>設定</h1><button data-nav="menu">もどる</button></section>');$('settings-open').click()}})}
function story(){
 phase='story';
 show(`<section class="story-picker" aria-label="ストーリーモード">
  <h1 aria-label="ストーリーモード"></h1>
  <button data-nav="normal" aria-label="ノーマル" aria-describedby="normal-description"></button>
  <button data-nav="roguelite" aria-label="ローグライト" aria-describedby="roguelite-description"></button>
  <div class="story-note">
   <div id="normal-description"><b>ノーマル：</b>勝ち進んでストーリーを楽しもう！</div>
   <div id="roguelite-description"><b>ローグライト：</b>全員特殊能力アリ。勝つたびに能力GET！<br><span style="color:#c51616">※一度だけ再戦可能（姉を除く）</span></div>
  </div>
  <button data-nav="menu" aria-label="もどる"></button>
 </section>`);
 bindSelectionSounds($('app').querySelector('.story-picker'));
}
let disposeDialogue,storyRun=null,storyData,storyRequest=0;
async function playStoryScene(sceneId,next){
 const request=++storyRequest;
 try{
  const data=sceneId==null?await loading(loadStory()):storyData;
  if(request!==storyRequest)return;
  storyData=data;
  const scene=storyData.scenes[sceneId??storyData.prologue];
  const dialogues=scene?.dialogues?.filter(d=>d.text&&(!d.mode||d.mode===storyRun?.mode));
  if(!dialogues?.length){next();return}
  await loading(prepareDialogue(scene,dialogues,storyData.assets));
  if(request!==storyRequest)return;
  phase='dialogue';show('');
  disposeDialogue=mountDialogue($('app'),{...scene,dialogues},storyData.assets,()=>{disposeDialogue=null;next()},sceneId===storyData.ending?{beforeClose:()=>{music(null);return playEnding(settings,2000)}}:{});
 }catch(error){fatal(error)}
}
async function storyMode(mode){
 tutorial=null;storyRun={mode,index:0,owned:[null,mode==='ローグライトモード'?'rewind':null,null],acquiredReward:false};
 await playStoryScene(null,storyBeforeBattle);
}
function storyBeforeBattle(){
 if(!storyRun)return;
 const stage=storyData.stages[storyRun.index];
 playStoryScene(stage.before,()=>start(stage.opponent));
}
function canRewind(){
 return storyRun.mode==='ローグライトモード'&&storyData.stages[storyRun.index].opponent!==7&&storyRun.owned.includes('rewind')
}
async function storyAfterBattle(won){
 await loading(music(storyRun?.index===storyData.stages.length-1&&won?'big-sister-defeated':'menu'));
 if(!storyRun)return;const stage=storyData.stages[storyRun.index];
 if(!won)return playStoryScene(stage.lose,()=>{
  const rewind=canRewind()
  const retryLabel=rewind?'この試合に再挑戦。時をかける少年を使う。使用後は消滅。姉には無効。':'再挑戦する'
  phase='story-result';show(`<section class="story-retry${rewind?' rewind':''}">
   <img src="assets/story/${rewind?'rewind':'game-over'}.png" width="1536" height="1024" alt="${rewind?'時をかける少年':'ゲームオーバー'}">
   <button data-story="retry" aria-label="${retryLabel}"></button>
   <button data-confirm-menu data-nav="menu" aria-label="もどる"></button>
  </section>`);
  // Wait for movement so a stationary pointer doesn't select a button on entry.
  for(const button of document.querySelectorAll('.story-retry button')){
   button.onpointermove=e=>button.classList.toggle('pointed',e.pointerType!=='touch');
   button.onpointerleave=()=>button.classList.remove('pointed');
  }
 });
  const next=()=>{if(++storyRun.index<storyData.stages.length)storyBeforeBattle();else playStoryScene(storyData.endingBefore,()=>playStoryScene(storyData.ending,storyEnding))};
  if(storyRun.mode==='ローグライトモード'&&storyRun.index<storyData.stages.length-1){
   phase='story-reward'
   show('<section class="help rewards"></section>')
   mountRewards(document.querySelector('.rewards'),storyRun,stage.opponent,next)
  }else next();
}
function storyEnding(){
 phase='story-ending';
 show(`<section class="story-clear">
  <img src="assets/story/clear.png" alt="全対戦クリア！ 教室でお祝いする仲間たち">
  <button data-nav="menu">メニューへ</button>
 </section>`);
}
function dataMenu(){
 phase='library'
 show('')
 library($('app'),records.earned,index=>{
  if(!index)return encyclopedia()
  phase='album'
  show('')
  album($('app'),records.earned)
 })
}
function encyclopedia(){
 phase='encyclopedia'
 show('<section class="book-page"><div class="book-heading"><h1>能力図鑑</h1><button data-nav="library">もどる</button></div><div class="skill-book"></div></section>')
 disposeMenu=mountBook(document.querySelector('.skill-book'))
}
async function select(){storyRun=null;
 const request=++selectionRequest;
 try{
  await loading(Promise.all([music('menu'),preloadSelectionImages()]));
  const prepared=document.createElement('div');
  const dispose=mountCharacterSelect(prepared,{owned:freeOwned,onStart:(n,enabled)=>{freeSkills=enabled;start(n).catch(fatal)},onBack:menu});
  try{await loading(Promise.all([...prepared.querySelectorAll('img')].map(img=>img.decode())));}
  catch(error){dispose();throw error;}
  if(request!==selectionRequest){dispose();return;}
  phase='select';show('');$('app').append(...prepared.childNodes);disposeMenu=dispose;
 }catch(error){if(request===selectionRequest)fatal(error);}
}
function help(){phase='help';show(`<section class="help"><p class="eyebrow">HOW TO PLAY</p><h2>ためる。守る。相手を読む。</h2><p>拍手2回 → 技を選ぶ → 同時公開・結果 → 次の拍手！<br>相手のHPを0にするとラウンド勝利。2本先取で対戦勝利です。</p><ol><li><b>チャージ</b>：チャージ＋1（最大5、特殊能力アリは10）。被弾すると増加失敗、蓄積分も1減少。</li><li><b>ガード</b>：通常・強攻撃を完全防御。必殺技は1ダメージだけ軽減。</li><li><b>通常攻撃</b>：消費1。チャージ中の相手に1ダメージ。同じ攻撃とは相殺。</li><li><b>強攻撃</b>：消費2。チャージ中に2、通常攻撃中に1ダメージ。同じ攻撃とは相殺。</li><li><b>必殺技</b>：チャージ4以上で全消費。その数だけダメージ。通常・強攻撃に一方的に勝ちます。同威力の必殺技は相殺、異なる威力は差分ダメージ。</li></ol><p class="note">各ラウンドはHP4・チャージ0から。引き分けは取得数に加えず同じラウンドを再戦。本編にターン制限はありません。</p><button class="primary" data-nav="select">相手を選ぶ →</button><button data-nav="menu" data-confirm-menu>メニューに戻る</button></section>`)}
function prepare(){
 hidden=tutorial&&!tutorial.step.practice?{a:tutorial.step.enemy}:chooseOpponent(id,flip(s),score[0],hist,Math.random,match)
}
async function beginTurn(){
 phase='clapping';$('app').dataset.turnStage='clap';prepare();pose('idle');$('effect').className='effect';$('callout').textContent='パン、パン！';update();
 await loading(prepareSprites());await whenBattleResumed();
 const face=tutorial&&!tutorial.step.practice?null:clapFace(id,s,match?.[0].max??rules.initialHP,hidden.a,guardedAttacks,Math.random,hidden);
 await clap(face);await whenBattleResumed();
 pose('idle');phase='play';$('app').dataset.turnStage='command';$('callout').textContent='コマンドを選ぼう！';update();
}
async function beginRound(){
 phase='round-cutin';$('app').dataset.turnStage='round-cutin';
 pose('idle');$('callout').textContent='';update();
 const arena=document.querySelector('.battle-stage .arena')
 if(await playRoundCutin(arena,round)){
  if(pendingRound){
   let switchMusic=false,prepared
   await showPassives(arena,opening,(skill,side)=>{
    if(wallMusicPending&&side===1&&skill==='wall'){
     wallMusicPending=false
     switchMusic=true
     music(null,{immediate:true})
     prepared=prepareMusic('sibling-clash')
    }
   })
   if(!arena.isConnected)return
   match=pendingRound.match;s=pendingRound.s;pendingRound=null
   const messages=skillResults(opening)
   logs.unshift(messages)
   $('callout').innerHTML=messages
   update()
   await wait(800)
   const buffer=await loading(prepared)
   if(!arena.isConnected)return
   if(switchMusic)music('sibling-clash',{prepared:buffer})
  }
  await beginTurn()
 }
}
async function start(n=id){
 id=n;setCharacter(id);s=[4,0,4,0];score=[0,0];hist=[];logs=[];round=turn=1;total=dealt=taken=0;
 match=createMatch(tutorial?'tutorial':storyRun?.mode??'free',id,freeSkills,(storyRun?.owned??freeOwned).filter(Boolean))
 // The browser regression pages embed the game and drive it programmatically.
 const testFrame=window.parent!==window&&new URL(document.referrer||location.href).pathname.includes('/tests/')
 tracker=tutorial||testFrame?null:trackMatch(records,{enemy:id,abilitiesEnabled:!!match,run:storyRun,
  full:match?.[0].ids.size===3,last:!!storyRun&&storyRun.index===storyData.stages.length-1})
 initializeRound()
 if(tutorial)s=tutorial.step.initial.slice();phase='loading';show('<span role="status" aria-busy="true" aria-label="対戦準備中"></span>');
 try{
  const track=storyRun?.mode==='ローグライトモード'&&id===7?'showdown':battleMusic(id,storyRun?.mode);
  const [buffer]=await loading(Promise.all([prepareMusic(track),prepareSprites(true),prepareCutins(id),...(tutorial?[]:[preloadRoundCutins()])]),{immediate:true});
  wallMusicPending=storyRun?.mode==='ローグライトモード'&&id===7
  await music(track,{prepared:buffer});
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
 panel.querySelector('strong').textContent='STEP '+(tutorial.index+1)+'　'+tutorial.step.title;
}
function mountTutorial(){
 if(!tutorial)return;
 document.querySelector('.section-heading h2').textContent='チュートリアル';
 document.querySelector('[data-confirm-menu]').hidden=true;
 const navigation=document.querySelector('.battle-navigation');
 const utilities=document.createElement('div');
 utilities.className='tutorial-utilities';
 utilities.append($('settings-open'),soundToggle);
 navigation.before(utilities);
 navigation.insertAdjacentHTML('beforeend','<button data-tutorial="restart">最初から</button><button data-tutorial="exit">途中終了</button>');
 navigation.querySelector('[data-tutorial="exit"]').textContent=tutorial.step.practice?'終了する':'途中終了';
 const panel=document.createElement('section');panel.id='tutorial-panel';panel.className='tutorial-panel';
 panel.innerHTML='<div><strong></strong><p aria-live="polite"></p><nav><button data-tutorial="previous">前へ</button><button data-tutorial="next">次へ</button></nav></div>';

 const jump=document.createElement('select');
 jump.setAttribute('aria-label','チュートリアルの項目に移動');
 jump.add(new Option('目次',''));
 tutorial.steps.forEach((step,i)=>jump.add(new Option((i+1)+'．'+step.title,String(i))));
 jump.onchange=()=>{
  if(jump.value!==''&&!jump.disabled)showTutorialStep(Number(jump.value));
 };
 panel.querySelector('nav').prepend(jump);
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
 note.textContent=change.label+' '+change.before+' → '+change.after;
 meter.after(note);
 }
 if(tutorial.index===8){
 $('hud').classList.add('tutorial-meter-focus');
 const note=document.createElement('small');note.className='tutorial-change-note';note.textContent='ここでラウンドを確認';$('hud').append(note);
 }
}
function tutorialPrevious(){
 // Results go back to this lesson's introduction; introductions go to the preceding lesson.
 if(phase==='tutorial-before'&&tutorial.index>0)tutorial.index--;
 showTutorialStep(tutorial.index);
}
function showTutorialStep(index){
 tutorial.index=index;
 tutorial.canAdvance=false;
 tutorial.feedback=[];
 score=[0,0];round=turn=1;hist=[];logs=[];
 const {ability,initial,before}=tutorial.step;
 match=ability?createMatch('free',0,true,[ability]):null;
 initializeRound();
 s=initial.slice();
 phase='tutorial-before';battle();tutorialMessage(before,true);
}
async function tutorialNext(){
 if(phase==='tutorial-complete'){sound('back');menu();return}
 if(phase==='tutorial-before'){await beginTurn();tutorialMessage(tutorial.step.before);return}
 if(phase!=='tutorial-after'||!tutorial.canAdvance)return;
 if(!tutorial.advance()){phase='tutorial-complete';update();tutorialMessage('チュートリアル完了！ 次へでメニューに戻ります。',true);return}
 showTutorialStep(tutorial.index);
}
function battle(){
 show(`<div class="section-heading"><h2>${selectionCharacters[id-1].name}</h2><aside id="hud" class="round-panel" aria-label="ラウンドとターン"></aside><div class="battle-navigation"><button data-nav="menu" data-confirm-menu>メニューに戻る</button></div></div>
 <div class="battle-layout">
  <section class="battle-stage" aria-label="バトル表示">
   <div class="arena">${characterMarkup('idle','boy')}<div class="effect" id="effect"></div><div id="opponent-status" class="opponent-status" aria-label="相手の状態"></div></div>
   <div id="callout" class="callout" aria-live="polite">パン、パン！</div>
  </section>
  <aside class="battle-controls">
   <div class="versus-divider"><img src="assets/ui/vs_retro.png" alt="VS" width="614" height="82"></div>
   <section id="player-status" aria-label="プレイヤーの状態"></section>
   <section class="command-panel" aria-label="コマンド選択"><div class="actions">${names.map((n,a)=>`<button data-action="${a}" style="--action:${colors[a]}"><b aria-hidden="true">${icons[a]}</b>${n}<small></small></button>`).join('')}</div></section>
  </aside>
 </div>
 ${match?'<dialog class="skill-paper" id="skill-panel"></dialog><div id="owned-skills"></div>':''}
 <div class="result" aria-live="polite"><p id="message">相手のチャージを見て、技を選ぼう。</p><small id="detail">拍手が終わるとコマンド選択。選択後、双方の技を同時公開。</small></div>
 <details class="history" id="history-panel"><summary>直近のバトル履歴</summary><ol id="log"></ol></details>`,true);mountTutorial();mountRulebook(document.querySelector('.battle-navigation'),icons);update();
 if(storyRun&&!tutorial)bindStorySkip($('hud'));
}
function bindStorySkip(hud){
 hud.style.touchAction='manipulation';
 hud.style.userSelect='none';
 let taps=0,firstTap=0,lastTurn;
 hud.addEventListener('click',()=>{
  if(phase!=='play'||!storyRun||tutorial)return;
  const now=performance.now();
  if(turn!==lastTurn||now-firstTap>2000){
   firstTap=now;lastTurn=turn;taps=0;
  }
  if(++taps===5){
   score[0]=rules.roundsToWin;
   resultScreen(1,true);
  }
 });
}
function update(){
 $('app').dataset.phase=phase;if(!$('hud'))return;
 if(tutorial){
 const locked=['loading','animating','clapping'].includes(phase);
 $('tutorial-panel').querySelector('select').disabled=locked;
 document.querySelectorAll('[data-tutorial="previous"],[data-tutorial="restart"],[data-tutorial="exit"]').forEach(b=>b.disabled=locked||(b.dataset.tutorial==='previous'&&phase==='tutorial-before'&&tutorial.index===0));
 if(locked&&$('tutorial-panel'))$('tutorial-panel').querySelector('[data-tutorial="next"]').disabled=true;
 }
 $('hud').classList.remove('tutorial-meter-focus');
 const phaseLabel=tutorial?'':`<small>${phase==='play'?'コマンド選択':phase==='clapping'?'拍手中':'結果表示'}</small>`;
 $('hud').innerHTML=`<strong>ROUND ${round}</strong><hr><strong>TURN ${turn}</strong>${phaseLabel}`;
 $('opponent-status').innerHTML=fighter(match?'<button id="skill-open">能力詳細</button>':'相手',s[2],s[3],score[1],true,pendingRound?4:match?.[1].max,Math.max(rules.maxCharge,s[3]));
 $('player-status').innerHTML=fighter('あなた',s[0],s[1],score[0],false,pendingRound?4:match?.[0].max,Math.max(rules.maxCharge,s[1]));
 if(pendingRound&&match)$('skill-open').disabled=true
 if(match&&!pendingRound){
  $('skill-open').onclick=abilityPanel
  $('skill-open').disabled=phase!=='play'
  $('owned-skills').innerHTML=[...match[0].ids].map(key=>{
   const st=status(match[0],key,s[1],s[3],s[0],s[2])
   return st?`<button data-active="${key}" ${phase==='play'&&st.ok?'':'disabled'}>${abilities[key].name}　消費${st.pay}${isFinite(st.left)?'・残'+st.left+'回':''}${st.cooldown?'・待ち'+st.cooldown:''}</button>`:skillName(key)
  }).join(' ')
  if(tutorial&&phase==='play')$('owned-skills').querySelector('[data-active]')?.classList.add('tutorial-highlight');
  const p=match[0]
  $('owned-skills').append([p.free&&'攻撃消費0 残り'+p.free+'ターン',p.locked&&'チャージ禁止',p.sealed&&'ラウンド終了まで封印中'].filter(Boolean).join('・'))
 }
 const abilitiesActive=match&&!pendingRound
 const enemyReady=abilitiesActive?basic(match[1],4,s[3]).ok:s[3]>=rules.specialMinimum
 if(enemyReady){
  const meter=$('opponent-status').querySelector('.ch')
  meter.classList.add('special-ready')
  meter.querySelector('span').textContent='必殺可'
 }
 document.querySelectorAll('[data-action]').forEach(b=>{
  const a=+b.dataset.action
  const charge=s[1]
  const choice=abilitiesActive?basic(match[0],a,charge):{
   ok:legal(charge).includes(a),pay:cost(a,charge),minimum:rules.specialMinimum
  }
  const need=a===4?choice.minimum:choice.pay
  let hint='消費 '+choice.pay
  if(a===0)hint=!choice.ok?'禁止中':charge>=rules.maxCharge?'上限到達':'＋1'
  else if(a===4)hint=(choice.ok?'発動可':'あと '+(need-charge))+'・全消費'
  else if(!choice.ok)hint='あと '+(need-charge)
  b.querySelector('small').textContent=hint
  b.disabled=phase!=='play'||!choice.ok||(tutorial&&!tutorial.allowed(a))
  b.classList.toggle('tutorial-highlight',!!tutorial&&phase==='play'&&tutorial.step.highlight?.includes(a))
 })
 highlightTutorialChanges();
 $('history-panel').hidden=!settings.history;$('log').innerHTML=logs.slice(0,30).map(l=>`<li>${l}</li>`).join('');
}
async function revealAction(a,b,result){
 const cue=battleCue(a,b,result)??'block';
 if(settings.sound)await loading(actionSoundsReady);
 await whenBattleResumed();
 const attackMs=cue&&sound(cue);
 const damage=result.x||result.y;
 await Promise.all([
  wait(animation.revealMs),
  damage&&attackMs&&battleDelay(cue==='beam'?1500:attackMs)
 ]);
 await whenBattleResumed();

}
async function act(cmd){
 if(isRulebookOpen()||phase!=='play')return
 if(tutorial&&!tutorial.allowed(cmd))return
 if(typeof cmd==='string'?!match||!status(match[0],cmd,s[1],s[3],s[0],s[2])?.ok:!(match?basic(match[0],cmd,s[1]).ok:legal(s[1]).includes(cmd)))return
 phase='animating';update()
 const old=s.slice(),commands=[cmd,hidden.a]
 const arena=$('effect').parentElement
 for(const [side,key] of commands.entries()){
  if(typeof key!=='string')continue
  $('callout').textContent=''
  await showSkill(arena,key,side)
  if(!arena.isConnected)return
 }
 // Resolve once, but publish counters and meters only after passive names.
 const next=match&&structuredClone(match)
 const r=next?play(next,old,commands):resolve(old,...commands)
 const [a,b]=r.actions??commands
 const [mine,theirs]=commands.map(k=>abilities[k]?skillName(k):names[k])
 $('app').dataset.turnStage='reveal'
 $('callout').innerHTML=`あなた：${mine} ／ 相手：${theirs}`
 const opponentPose=['charge','guard','attack','heavy-attack','special'][b]??'idle';
 const playerBlocked=a===1&&(b===2||b===3)&&r.x===0;
 await revealPose({player:a===4,opponent:b===4},opponentPose,playerBlocked?'guard':opponentPose);
 if(!arena.isConnected)return
 await revealAction(a,b,r)
 if(r.events?.length)await showPassives(arena,r.events)
 await whenBattleResumed()
 if(!arena.isConnected)return
 match=next
 if(playerBlocked)guardedAttacks++;
 const damage=r.x||r.y
 if(damage)sound(damage===1?'damage-small':'damage-large')
 tracker?.turn(old,commands,r,match?.[1].max??rules.initialHP)
 record(hist,old,a);s=r.s;total++;dealt+=r.y;taken+=r.x;
 if(match&&id===3&&a===4&&end(s)===1)match[1].lostToSpecial=true
 shakeDamage($('effect').parentElement,Math.max(r.x,r.y));
 if(r.y)pose(s[2]===0||r.y>=3?'damage-critical':r.y===2?'damage-large':'damage-small');if(settings.motion&&settings.speed!=='none'&&r.x)$('effect').className='effect fx-hit';const clash=a>=2&&b>=2&&!r.x&&!r.y&&(!match||r.clash);if(clash)playClash($('effect'));await wait(animation.damageMs);await whenBattleResumed();const results=r.events?.length?skillResults(r.events):''
 const extras=[]
 if(!match)for(const [who,action,damage,c,nc] of [['あなた',a,r.x,old[1],s[1]],['相手',b,r.y,old[3],s[3]]]){if(action===0)extras.push(`${who}：${damage?'チャージ失敗'+(c?'・蓄積−1':''):nc===c?'チャージMAX':'チャージ成功＋1'}`);if(action===1&&[2,3].includes(who==='あなた'?b:a))extras.push(`${who}：ガード成功`);if(action===1&&(who==='あなた'?b:a)===4)extras.push(`${who}：ガードで1軽減`)}if(match){
  for(const [i,action] of [a,b].entries()){
   const diff=s[i*2+1]-old[i*2+1]
   if(action===1&&[2,3].includes(i?a:b)&&!(i?r.y:r.x)&&commands[1-i]!=='pierce')extras.push((i?'相手':'あなた')+' ガード成功')
   if(action===0)extras.push((i?'相手':'あなた')+' チャージ '+(diff>0?'＋':'')+diff)
  }
  if(results)$('callout').innerHTML=results
 }
 if(clash)extras.push('攻撃相殺')
 const message=`あなた ${mine} ／ 相手 ${theirs} ｜ 与えたダメージ ${r.y}・受けたダメージ ${r.x}`
 const summary=results?message+results:message+' ／ '
 const historyDetails=extras.join('・')
 logs.unshift(`R${round} T${turn}　${summary}${historyDetails}${results?(historyDetails?'<br>':''):' ／ '}CHG ${old[1]}→${s[1]}・相手 ${old[3]}→${s[3]}`)
 $('app').dataset.turnStage='result'
 $('message').innerHTML=message
 $('detail').innerHTML=results+extras.join(' ／ ')||'双方のチャージ消費を反映しました。'
 update();await wait(r.events?.length?Math.max(animation.resultMs,1200):animation.resultMs);await whenBattleResumed();const v=end(s);if(tutorial){tutorial.feedback=[
 {target:'#player-status .hp',label:'あなたのHP',before:old[0],after:s[0]},
 {target:'#player-status .ch',label:'あなたのチャージ',before:old[1],after:s[1]},
 {target:'#opponent-status .hp',label:'相手のHP',before:old[2],after:s[2]},
 {target:'#opponent-status .ch',label:'相手のチャージ',before:old[3],after:s[3]}
 ].filter(change=>change.before!==change.after);
 if(tutorial.step.ability==='rush')tutorial.feedback.unshift({target:'#player-status .ch',label:'チャージを維持',before:old[1],after:s[1]});
 if(tutorial.index===2&&r.x===0)tutorial.feedback.unshift({target:'#player-status .hp',label:'ガード成功！ あなたのHPは減らない',before:old[0],after:s[0]});
 }if(tutorial&&!tutorial.step.practice){tutorial.complete({old,state:s,action:a,enemy:b,result:r});phase='tutorial-after';update();tutorialMessage(tutorial.step.after,tutorial.canAdvance);return}
 if(v===null){turn++;await beginTurn();return}
 const result=award(score,v)
 score=result.score
 lastDraw=v===0
 phase=result.finished?'match':'round'
 tracker?.round(v,score,s[2])
 resultScreen(v,result.finished)
 if(result.finished&&tracker)await celebrate(tracker.drain())
}
const matchWinPortraits={
 1:['jinta','09'],2:['hikaru','13'],3:['shigeo','13'],4:['tsukiko','09'],
 5:['takeshi','13'],6:['chris','09'],7:['sister','15']
};
function resultCharacter(v,finished){
 if(v===1 && (finished || id===6)){
  const [character,expression]=finished?matchWinPortraits[id]:['chris','07'];
  return `<div class="character" data-character="${character}"><img class="result-portrait" src="assets/story/portraits/${character}/${expression}.png" alt="${selectionCharacters[id-1].name}"></div>`;
 }
 return characterMarkup(v===1?'defeat':v===-1?'victory':'idle');
}
function resultScreen(v,finished){if(tutorial){
 if(finished){tutorial.complete({outcome:v,finished});phase='tutorial-after';update();tutorialMessage(v===1?'正良ジンタに勝利！ 2本先取で対戦の勝利です。':'実践バトル終了。下のボタンから実践を再挑戦できます。',true);return}
 phase='tutorial-round';update();tutorialMessage(v===0?'引き分け。同じラウンドをやり直します。':'ラウンド終了。現在 '+score[0]+' 対 '+score[1]+'。次はHP4・チャージ0からです。',true);return;
 }if(finished&&storyRun){phase='story-result';show(`<section class="help result-screen"><h1>対戦${v===1?'勝利！':'敗北'}</h1>${resultCharacter(v,finished)}<p>${score[0]} − ${score[1]}</p><button data-story="result">次へ</button></section>`);document.querySelector('[data-story="result"]').onclick=()=>{if(phase!=='story-result')return;phase='story-transition';storyAfterBattle(v===1)};return}const label=v===0?'引き分け':v===1?'勝利！':'敗北';show(`<section class="result-screen"><p class="eyebrow">${finished?'MATCH RESULT':`ROUND ${round} RESULT`}</p><h1>${finished?'対戦':'ラウンド'}${label}</h1>${resultCharacter(v,finished)}<p class="score">${score[0]} − ${score[1]}</p><p>あなた ／ 相手</p>${finished?`<p>合計 ${total}ターン ／ 与えたダメージ ${dealt} ／ 受けたダメージ ${taken}</p>`:match?'<p>次のラウンドへ！</p>':'<p>次もHP4・チャージ0から、もう一本。</p>'}<div class="menu">${finished?'<button class="primary" data-next="rematch">同じAIと再戦</button><button data-nav="select">AIを選び直す</button>':'<button class="primary" data-next="round">'+(v===0?'同じラウンドを再戦':'次のラウンドへ →')+'</button>'}<button data-nav="menu" data-confirm-menu>メニューに戻る</button></div></section>`)}
$('app').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||isRulebookOpen())return;
 if(phase==='loading'||phase==='animating'||phase==='clapping'||phase==='round-cutin')return;
 if(b.hasAttribute('data-confirm-menu')){
  sound('back');
  const dialog=$('return-title');
  dialog.onclick=event=>{
   const choice=event.target.closest('button');
   if(!choice)return;
   dialog.close();
   if(choice.value==='yes')menu();
  };
  dialog.showModal();
  return;
 }
 if(b.dataset.story==='retry'){
  if(!storyRun||phase!=='story-result')return
  phase='story-transition'
  if(canRewind()){
   storyRun.owned[storyRun.owned.indexOf('rewind')]=null
   start(storyData.stages[storyRun.index].opponent).catch(fatal)
  }else if(storyRun.mode==='ローグライトモード')storyMode(storyRun.mode)
  else storyBeforeBattle()
  return
 }
 if(b.dataset.tutorial){if(['loading','animating','clapping'].includes(phase))return;
 if(b.dataset.tutorial==='exit'){sound('back');menu();return}
 if(b.dataset.tutorial==='previous'){sound('back');tutorialPrevious();return}
 if(b.dataset.tutorial==='restart'){startTutorial().catch(fatal);return}
 if(b.dataset.tutorial==='next'){
 if(phase==='tutorial-round'){if(!lastDraw)round++;s=[4,0,4,0];turn=1;phase='clapping';battle();beginTurn().catch(fatal);tutorialMessage('自由にコマンドを選んで、2本先取を目指そう。');return}
 if(phase==='tutorial-after'&&tutorial.step.practice&&!tutorial.canAdvance){showTutorialStep(tutorial.index);return}
 tutorialNext().catch(fatal);return}return}

 if(['menu','library'].includes(b.dataset.nav))sound('back');
 if(b.dataset.active)act(b.dataset.active).catch(fatal);if(b.dataset.nav)({menu,library:dataMenu,select,help,story,normal:()=>storyMode('通常モード'),roguelite:()=>storyMode('ローグライトモード')}[b.dataset.nav])();if(b.dataset.ai)start(+b.dataset.ai);if(b.dataset.action!==undefined)act(+b.dataset.action).catch(fatal);if(b.dataset.next==='rematch')start();if(b.dataset.next==='round'){if(!lastDraw)round++;initializeRound(lastDraw?null:s[0]===0?0:1);turn=1;phase='round-cutin';battle();beginRound().catch(fatal)}});
$('reset-data').onclick=()=>{
 $('reset-error').hidden=true;
 $('reset-confirm').showModal();
};
$('reset-accept').onclick=()=>{
 try{
  localStorage.removeItem(settingsKey);
  localStorage.removeItem(trophyKey);
 }catch{
  $('reset-error').hidden=false;
  return;
 }
 location.reload();
};
$('watch-ending').onclick=()=>withMusicPaused(()=>playEnding({sound:$('sound').checked,volume:+$('volume').value}));
$('settings-open').onclick=()=>{for(const k of ['sound','volume','speed','dialogueSpeed','history','motion']){const el=$(k);if(el.type==='checkbox')el.checked=settings[k];else el.value=settings[k]}$('settings').returnValue='';$('settings').showModal()};
$('settings').addEventListener('close',()=>{for(const k of ['sound','volume','speed','dialogueSpeed','history','motion']){const el=$(k);settings[k]=el.type==='checkbox'?el.checked:k==='volume'?+el.value:el.value}saveSettings();if($('settings').returnValue==='save')sound('back');update();if(phase==='settings')menu()});
function fatal(e){music(null);disposeDialogue?.();disposeDialogue=null;phase='error';$('app').textContent='読み込み・動作エラー：'+e.message+(location.protocol==='file:'&&e instanceof TypeError?'。HTTPサーバーから開いてください。':'');console.error(e)}
prepareSprites().catch(console.error);
preloadRoundCutins().catch(console.error);
try{startStartup({menuReady,onMenu:menu})}finally{finishBoot()}
