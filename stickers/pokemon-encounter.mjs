import {loadVocabularyVoice} from '../vocabulary-voice.mjs?v=4';
import {
 POKEBALLS,pokeballById,pokeballSvg,realmForKey,legendaryFor,
 isLegendaryUnlocked,pokemonArt
} from './pokemon-catalog.mjs?v=7';
import {sfx,createStardustMarkup} from './sticker-fx.mjs?v=4';
import {
 buildEnglishQuestion,buildThreeRoundWarmup,
 renderWordIllustration,renderBlankWordMarkup
} from './english-quiz.mjs?v=1';

const cloud=window.PowerUpCloud;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const wait=ms=>new Promise(r=>setTimeout(r,ms));

const REALM_WEATHER={
 misty_cove:{glyphs:['🍃','✦','🫧','🍃'],drop:'🌿 迷雾树果气息',hue:'#86efac'},
 articuno_ice:{glyphs:['❄️','✦','❅','❄️'],drop:'❄️ 急冻冰晶圣羽',hue:'#7dd3fc'},
 zapdos_thunder:{glyphs:['⚡','✦','⚡','⋆'],drop:'⚡ 雷鸣金色电羽',hue:'#fde047'},
 moltres_lava:{glyphs:['🔥','✦','⋆','🔥'],drop:'🔥 不熄圣火流羽',hue:'#fb923c'},
 mewtwo_crystal:{glyphs:['🔮','✦','◈','⋆'],drop:'🔮 超能紫晶星核',hue:'#d8b4fe'},
 mew_eden:{glyphs:['🫧','✦','🌸','✨'],drop:'✨ 梦幻七彩星泡',hue:'#f9a8d4'}
};

const BERRY_MODES=['picture','word','fill'];
let berryModeCursor=0;

function goldenBerrySvg(extraClass=''){
 return `<svg class="enc-berry-svg ${extraClass}" viewBox="0 0 64 64" aria-hidden="true">
  <defs>
   <radialGradient id="gBerry" cx="36%" cy="32%" r="65%">
    <stop offset="0%" stop-color="#fff9c4"/>
    <stop offset="45%" stop-color="#fbbf24"/>
    <stop offset="100%" stop-color="#d97706"/>
   </radialGradient>
  </defs>
  <path d="M32 15 C25 6,15 9,20 18 C24 14,28 16,32 19 Z" fill="#4ade80" stroke="#166534" stroke-width="2"/>
  <path d="M32 15 C39 6,49 9,44 18 C40 14,36 16,32 19 Z" fill="#22c55e" stroke="#166534" stroke-width="2"/>
  <path d="M32 7 L32 18" stroke="#15803d" stroke-width="3" stroke-linecap="round"/>
  <circle cx="25" cy="30" r="9.5" fill="url(#gBerry)" stroke="#92400e" stroke-width="2"/>
  <circle cx="39" cy="30" r="9.5" fill="url(#gBerry)" stroke="#92400e" stroke-width="2"/>
  <circle cx="21" cy="42" r="9" fill="url(#gBerry)" stroke="#92400e" stroke-width="2"/>
  <circle cx="43" cy="42" r="9" fill="url(#gBerry)" stroke="#92400e" stroke-width="2"/>
  <circle cx="32" cy="36" r="10.5" fill="url(#gBerry)" stroke="#92400e" stroke-width="2"/>
  <circle cx="32" cy="49" r="9.5" fill="url(#gBerry)" stroke="#92400e" stroke-width="2"/>
  <circle cx="28" cy="32" r="3" fill="#ffffffb8"/>
  <circle cx="22" cy="27" r="2.2" fill="#ffffffaa"/>
 </svg>`;
}

function weatherParticlesHtml(realmKey){
 const cfg=REALM_WEATHER[realmKey]||REALM_WEATHER.misty_cove;
 return Array.from({length:14},(_,i)=>{
  const g=cfg.glyphs[i%cfg.glyphs.length];
  const left=((i*7.3+5)%94).toFixed(1);
  const delay=((i*0.43)%4.2).toFixed(2);
  const dur=(3.8+(i%5)*0.75).toFixed(2);
  const size=11+(i%4)*3;
  return `<i class="enc-weather-mote" style="--wl:${left}%;--wd:${delay}s;--wt:${dur}s;--ws:${size}px;color:${cfg.hue}">${g}</i>`;
 }).join('');
}

let encDialog=null;
let encState=null;
let rafId=null;
let dragCleanup=null;
let voiceReady=null;
let onGotoWorkshopCallback=null;
const quizAudio=typeof Audio!=='undefined'?new Audio():null;
let quizObjectUrl=null;

function snap(){return cloud.state().snapshot;}
function canAct(){
 if(!encState)return false;
 if(encState.isPractice)return Boolean(snap());
 return cloud.state().status==='connected'&&!cloud.state().busy;
}
function activeInventory(f){
 if(encState?.isPractice)return encState.practiceInv||{pokeball:0,greatball:0,ultraball:0,masterball:0};
 return f?.pokeball_inventory||{energy:0,pokeball:0,greatball:0,ultraball:0,masterball:0};
}
function countBalls(inv){
 return (inv?.pokeball||0)+(inv?.greatball||0)+(inv?.ultraball||0)+(inv?.masterball||0);
}
function showToast(msg){
 const t=document.getElementById('toast');
 if(!t)return;
 t.textContent=msg;
 t.classList.add('visible');
 setTimeout(()=>t.classList.remove('visible'),4000);
}

export function setEncounterWorkshopNavigator(fn){
 onGotoWorkshopCallback=fn;
}

async function playWordVoice(targetWord){
 if(!targetWord||!quizAudio)return;
 try{
  quizAudio.pause();
  if(quizObjectUrl){URL.revokeObjectURL(quizObjectUrl);quizObjectUrl=null;}
  voiceReady??=loadVocabularyVoice();
  const voice=await voiceReady;
  const src=voice(targetWord,'word');
  if(!src)return;
  if(src instanceof Blob){quizObjectUrl=URL.createObjectURL(src);quizAudio.src=quizObjectUrl;}
  else quizAudio.src=src;
  await quizAudio.play();
 }catch{}
}

function nextBerryQuiz(snapshot,excludeKeys=new Set()){
 const mode=BERRY_MODES[(berryModeCursor++)%BERRY_MODES.length];
 const q=buildEnglishQuestion(snapshot,{mode,excludeKeys});
 q.timeLeft=15;
 q.timer=null;
 return q;
}

function stopQuizTimer(){
 if(encState?.quiz?.timer){
  clearInterval(encState.quiz.timer);
  encState.quiz.timer=null;
 }
}

function startBerryTimer(quiz){
 stopQuizTimer();
 quiz.timer=setInterval(()=>{
  if(!encState||encState.phase!=='ready'||encState.quiz!==quiz||quiz.answered||quiz.skipped){
   stopQuizTimer();
   return;
  }
  quiz.timeLeft=Math.max(0,quiz.timeLeft-1);
  if(quiz.timeLeft===0){
   quiz.skipped=true;
   stopQuizTimer();
   renderEncounterDialog();
  }else{
   const timerEl=encDialog?.querySelector('[data-enc-timer]');
   if(timerEl)timerEl.textContent=`${quiz.timeLeft}s`;
  }
 },1000);
}

function stopStageLoop(){
 if(rafId){cancelAnimationFrame(rafId);rafId=null;}
 if(dragCleanup){dragCleanup();dragCleanup=null;}
}

function pickDefaultBall(inv){
 for(const id of ['ultraball','greatball','pokeball','masterball']){
  if((inv?.[id]||0)>0)return id;
 }
 return 'pokeball';
}

function gradeFromRingScale(scale,curveball=false){
 const eff=curveball?Math.max(0.24,scale-0.13):scale;
 if(eff<=0.41)return {id:'excellent',label:'EXCELLENT!!',badge:'🌟 完美靶心 +2%',bonus:2,color:'#38bdf8'};
 if(eff<=0.68)return {id:'great',label:'GREAT! ✦',badge:'✦ 精准小圈 +1%',bonus:1,color:'#fbbf24'};
 return {id:'nice',label:'NICE!',badge:'👍 稳稳命中',bonus:0,color:'#4ade80'};
}

function renderQuestionBodyHtml(q,actionName){
 if(q.mode==='picture'){
  return `<div class="eq-options eq-options-picture">
   ${q.options.map(opt=>{
    const picked=q.answered&&q.chosenId===opt.id;
    const stateCls=q.answered?(opt.isCorrect?'is-right':picked?'is-wrong':'is-dim'):'';
    return `<button type="button" class="eq-pic-btn ${stateCls}" data-enc-action="${actionName}" data-id="${esc(opt.id)}" ${q.answered?'disabled':''}>
     ${renderWordIllustration(opt.wordObj,'eq-pic-frame')}
     ${q.answered?`<small lang="en">${esc(opt.wordObj.word)}</small>`:''}
    </button>`;
   }).join('')}
  </div>`;
 }

 if(q.mode==='fill'){
  return `<div class="eq-fill-layout">
   <div class="eq-fill-prompt-card">
    ${renderWordIllustration(q.target,'eq-fill-thumb')}
    ${renderBlankWordMarkup(q.blank,q.answered?q.chosenId:null,q.won)}
   </div>
   <div class="eq-options eq-options-letters">
    ${q.options.map(opt=>{
     const picked=q.answered&&q.chosenId===opt.id;
     const stateCls=q.answered?(opt.isCorrect?'is-right':picked?'is-wrong':'is-dim'):'';
     return `<button type="button" class="eq-letter-btn ${stateCls}" lang="en" data-enc-action="${actionName}" data-id="${esc(opt.id)}" ${q.answered?'disabled':''}>${esc(opt.letters)}</button>`;
    }).join('')}
   </div>
  </div>`;
 }

 // 'word': 4 English sight-word cards
 return `<div class="eq-options eq-options-words">
  ${q.options.map(opt=>{
   const picked=q.answered&&q.chosenId===opt.id;
   const stateCls=q.answered?(opt.isCorrect?'is-right':picked?'is-wrong':'is-dim'):'';
   return `<button type="button" class="eq-word-btn ${stateCls}" lang="en" data-enc-action="${actionName}" data-id="${esc(opt.id)}" ${q.answered?'disabled':''}>${esc(opt.label)}</button>`;
  }).join('')}
 </div>`;
}

export function openLegendaryEncounter(stickerId,{practice=false}={}){
 const f=snap();
 if(!f){window.dispatchEvent(new Event('powerup:open-family'));return;}
 const leg=legendaryFor(stickerId);
 if(!leg)return;
 const records=f.pokemon_claims||[];
 const alreadyCaught=records.some(c=>c.sticker_id===leg.id);
 const isPractice=Boolean(practice||alreadyCaught);

 if(!isPractice&&!isLegendaryUnlocked(leg,records)){
  showToast(`还需要更多终极进化伙伴才能解锁${realmForKey(leg.realm)?.short||'这片秘境'}门票哦！`);
  return;
 }

 ensureEncounterDialog();
 stopQuizTimer();
 stopStageLoop();

 if(isPractice){
  const rounds=buildThreeRoundWarmup(f);
  encState={
   stickerId:leg.id,
   isPractice:true,
   practiceInv:{pokeball:0,greatball:0,ultraball:0,masterball:0},
   practiceBonusBp:0,
   practiceAttempts:0,
   warmup:{rounds,index:0,score:0,transitioning:false,usedKeys:new Set(rounds.map(r=>r.target.key))},
   selectedBall:'greatball',
   quiz:null,
   phase:'warmup', // 'warmup' | 'ready' | 'throwing' | 'caught' | 'escaped'
   introFlash:false,
   ringScale:0.86,
   wildOffsetX:0,
   wildOffsetY:0,
   curveCharged:false,
   cheerCount:0,
   throwGrade:null,
   throwCurve:false,
   lastResult:null,
   startedAt:performance.now()
  };
  renderEncounterDialog();
  if(!encDialog.open)encDialog.showModal();
  setTimeout(()=>{
   if(encDialog?.open&&encState?.phase==='warmup'){
    playWordVoice(encState.warmup.rounds[0].target);
   }
  },360);
  return;
 }

 // Real Capture Mode
 encState={
  stickerId:leg.id,
  isPractice:false,
  practiceInv:null,
  practiceBonusBp:0,
  practiceAttempts:0,
  warmup:null
 };
 enterReadyPhase({isPracticeContinuation:false});
 if(!encDialog.open)encDialog.showModal();
}

function enterReadyPhase({isPracticeContinuation=false}={}){
 const f=snap();
 const inv=encState?.isPractice?encState.practiceInv:(f?.pokeball_inventory||{});
 const usedKeys=encState?.warmup?.usedKeys||new Set();
 const quiz=nextBerryQuiz(f,usedKeys);
 usedKeys.add(quiz.target.key);

 if(!encState||!isPracticeContinuation){
  const stickerId=encState?.stickerId;
  const isPractice=!!encState?.isPractice;
  const practiceInv=encState?.practiceInv||{pokeball:0,greatball:0,ultraball:0,masterball:0};
  const practiceBonusBp=encState?.practiceBonusBp||0;
  const practiceAttempts=encState?.practiceAttempts||0;
  encState={
   stickerId,
   isPractice,
   practiceInv,
   practiceBonusBp,
   practiceAttempts,
   warmup:encState?.warmup||null,
   selectedBall:pickDefaultBall(inv),
   quiz,
   phase:'ready',
   introFlash:true,
   ringScale:0.86,
   wildOffsetX:0,
   wildOffsetY:0,
   curveCharged:false,
   cheerCount:0,
   throwGrade:null,
   throwCurve:false,
   lastResult:null,
   startedAt:performance.now()
  };
 }else{
  encState.selectedBall=pickDefaultBall(inv);
  encState.quiz=quiz;
  encState.phase='ready';
  encState.introFlash=true;
  encState.curveCharged=false;
  encState.cheerCount=0;
  encState.startedAt=performance.now();
 }

 renderEncounterDialog();
 sfx.legendaryAppear();

 setTimeout(()=>{
  if(encState&&encState.introFlash){
   encState.introFlash=false;
   encDialog?.querySelector('#encWildAnchor')?.classList.remove('is-intro-silhouette');
  }
 },660);

 setTimeout(()=>{
  if(encDialog?.open&&encState?.phase==='ready'&&encState.quiz===quiz){
   playWordVoice(quiz.target);
  }
 },460);

 startBerryTimer(quiz);
}

function startFreshWarmupRound(){
 const f=snap();
 if(!encState)return;
 stopQuizTimer();
 stopStageLoop();
 const rounds=buildThreeRoundWarmup(f);
 encState.warmup={
  rounds,
  index:0,
  score:0,
  transitioning:false,
  usedKeys:new Set(rounds.map(r=>r.target.key))
 };
 encState.phase='warmup';
 renderEncounterDialog();
 setTimeout(()=>{
  if(encDialog?.open&&encState?.phase==='warmup'){
   playWordVoice(rounds[0].target);
  }
 },300);
}

async function handleWarmupAnswer(chosenId){
 if(!encState||encState.phase!=='warmup'||!encState.warmup||encState.warmup.transitioning)return;
 const wm=encState.warmup;
 const curQ=wm.rounds[wm.index];
 if(!curQ||curQ.answered)return;

 curQ.answered=true;
 curQ.chosenId=chosenId;
 const opt=curQ.options.find(o=>o.id===chosenId);
 curQ.won=Boolean(opt?.isCorrect);
 if(curQ.won){
  wm.score++;
  sfx.aimHit('great');
 }else{
  sfx.ballMissBounce();
 }
 playWordVoice(curQ.target);
 wm.transitioning=true;
 renderEncounterDialog();

 await wait(880);
 if(!encState||encState.phase!=='warmup'||encState.warmup!==wm)return;

 if(wm.index<wm.rounds.length-1){
  wm.index++;
  wm.transitioning=false;
  renderEncounterDialog();
  setTimeout(()=>{
   if(encDialog?.open&&encState?.phase==='warmup'&&encState.warmup===wm){
    playWordVoice(wm.rounds[wm.index].target);
   }
  },220);
  return;
 }

 // All 3 warmup questions answered! Award Practice Balls based on score!
 wm.transitioning=false;
 if(wm.score===0){
  showToast('再听一听！答对至少 1 道英语题即可充满友谊练习球哦 ✧');
  startFreshWarmupRound();
  return;
 }

 const addBalls=wm.score===3
  ?{pokeball:0,greatball:2,ultraball:1}
  :wm.score===2
  ?{pokeball:1,greatball:2,ultraball:0}
  :{pokeball:2,greatball:0,ultraball:0};

 encState.practiceInv={
  pokeball:(encState.practiceInv?.pokeball||0)+addBalls.pokeball,
  greatball:(encState.practiceInv?.greatball||0)+addBalls.greatball,
  ultraball:(encState.practiceInv?.ultraball||0)+addBalls.ultraball,
  masterball:0
 };
 const rewardDesc=wm.score===3
  ?'1 颗高级练习球 + 2 颗超级练习球'
  :wm.score===2
  ?'2 颗超级练习球 + 1 颗普通练习球'
  :'2 颗普通练习球';
 showToast(`🎉 英语闯关答对 ${wm.score}/3！获赠 ${rewardDesc}！`);
 enterReadyPhase({isPracticeContinuation:true});
}

function closeEncounterDialog(){
 stopQuizTimer();
 stopStageLoop();
 if(quizAudio)quizAudio.pause();
 encState=null;
 if(encDialog?.open)encDialog.close();
}

function renderEncounterDialog(){
 if(!encDialog||!encState)return;
 stopStageLoop();

 const f=snap();
 const leg=legendaryFor(encState.stickerId);
 const realm=realmForKey(leg.realm);
 const weather=REALM_WEATHER[leg.realm]||REALM_WEATHER.misty_cove;
 const isPractice=!!encState.isPractice;
 const inv=activeInventory(f);
 const totalBalls=countBalls(inv);
 const encRecord=(f?.legendary_encounters||[]).find(e=>e.sticker_id===leg.id)||{attempts:0,bonus_bp:0};
 const bonusBp=isPractice
  ?(encState.practiceBonusBp||0)
  :(encState.lastResult?.next_bonus_bp??encRecord.bonus_bp??0);

 const quiz=encState.quiz;
 const berryBonus=quiz?.won?2:0;
 const curBall=pokeballById(encState.selectedBall);
 const hasSelectedBall=(inv[curBall.id]||0)>0;
 const minChance=curBall.id==='masterball'?100:Math.min(100,leg.rates[curBall.id]+berryBonus+bonusBp);
 const maxSkillChance=curBall.id==='masterball'?100:Math.min(100,leg.rates[curBall.id]+berryBonus+2+bonusBp);
 const ballPrefix=isPractice?'练习':'';

 // Interactive Foreground Ball Launcher on the Stage (during phase === 'ready')
 const stageLauncherHtml=(encState.phase==='ready'&&totalBalls>0&&hasSelectedBall)?`
  <svg class="enc-trajectory-svg" id="encTrajectorySvg" viewBox="0 0 1000 562" preserveAspectRatio="none" aria-hidden="true">
   <path id="encTrajectoryPath" d="" fill="none" stroke="#fef08acc" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 12"/>
  </svg>
  <div class="enc-stage-launcher" id="encStageLauncher">
   <div class="enc-launch-chevrons" aria-hidden="true"><i>⌃</i><i>⌃</i><i>⌃</i></div>
   <div class="enc-hand-ball-wrap" id="encHandBall" role="button" tabindex="0" aria-label="按住精灵球画圈蓄力或向上划出抛投">
    <span class="enc-curve-orbit" aria-hidden="true"><i>✦</i><i>⋆</i><i>✦</i></span>
    <div class="enc-hand-ball-art">${pokeballSvg(curBall.id)}</div>
   </div>
   <span class="enc-hand-hint" id="encHandHint">👆 按住${ballPrefix}球<strong>画圈蓄力弧线球</strong> · 向上划出命中光圈！</span>
  </div>`:'';

 // Stage Center Overlay for Warmup / Caught / Escaped
 let stageSpecialHtml='';
 if(encState.phase==='caught'){
  const dexNo=String(leg.form.dex).padStart(3,'0');
  stageSpecialHtml=`<div class="enc-dex-celebration">
   <div class="enc-confetti-burst" aria-hidden="true">${createStardustMarkup(30,'#fde047')}</div>
   <article class="enc-dex-card tone-${leg.form.tone}">
    <div class="enc-dex-ribbon"><span>✦ ${isPractice?'FRIENDLY REPLAY':'POKÉDEX NEW PARTNER'} · NO.${dexNo}</span><span>${pokeballSvg(curBall.id)}</span></div>
    <div class="enc-dex-portrait">${pokemonArt(leg.form)}</div>
    <h3>🎉 咔哒✦ ${esc(leg.form.name)} ${isPractice?'重温收服大成功！':'收服成功！'}</h3>
    <div class="enc-dex-tags">
     <span>${isPractice?'🎯 友谊切磋（未消耗真球）':`📍 ${esc(realm.short)}分基地已解锁`}</span>
     ${quiz?.won?'<span>🍓 金莓果安抚 +2%</span>':''}
     ${encState.throwGrade?`<span>${esc(encState.throwGrade.badge)}</span>`:''}
     ${encState.throwCurve?'<span>🌀 旋转弧线球</span>':''}
     ${encState.cheerCount>0?`<span>👏 星光助威 ×${encState.cheerCount}</span>`:''}
    </div>
   </article>
  </div>`;
 }else if(encState.phase==='escaped'){
  stageSpecialHtml=`<div class="enc-escape-drop">
   <div class="enc-feather-orb" style="--orb-hue:${weather.hue}">
    <span>${esc(weather.glyphs[0])}</span>
   </div>
   <strong>掉落了「${esc(weather.drop)}」</strong>
   <small>${isPractice?'本局切磋体力已被削弱':'神兽体力已被削弱'} · 下球捕获率累计 <b>+${encState.lastResult?.next_bonus_bp??bonusBp}%</b></small>
  </div>`;
 }

 // Bottom Dock Controls
 let controlsHtml='';
 if(encState.phase==='warmup'){
  const wm=encState.warmup;
  const curQ=wm.rounds[wm.index];
  const stepBadges=['① 听音选图','② 听音辨词','③ 拼读补全'].map((label,idx)=>{
   const r=wm.rounds[idx];
   const cls=idx===wm.index?'is-current':r.answered?(r.won?'is-won':'is-missed'):'';
   return `<span class="eq-step-pill ${cls}">${label}${r.answered?(r.won?' ✓':' ·'):''}</span>`;
  }).join('');

  controlsHtml=`<div class="enc-warmup-panel">
   <div class="enc-warmup-head">
    <div>
     <div class="eq-steps-bar">${stepBadges}</div>
     <h3>🎧 英语闯关赢「友谊练习球」<small>（不扣背包真球 · 全对送高级练习球！）</small></h3>
     <p class="eq-prompt-line"><strong lang="en">${esc(curQ.promptEn)}</strong><span>${esc(curQ.promptSub)}</span></p>
    </div>
    <button type="button" class="enc-audio-btn is-big-listen" data-enc-action="replay-warmup">🔊 Listen</button>
   </div>
   ${renderQuestionBodyHtml(curQ,'answer-warmup')}
  </div>`;
 }else if(encState.phase==='ready'){
  let berryBanner='';
  if(quiz&&!quiz.answered&&!quiz.skipped){
   berryBanner=`<div class="enc-quiz-box is-berry-card">
    <div class="enc-quiz-top">
     <div class="enc-berry-lead">
      <span class="enc-berry-icon">${goldenBerrySvg()}</span>
      <div>
       <strong>🍓 Golden Berry! <span lang="en">${esc(quiz.promptEn)}</span></strong>
       <small>${esc(quiz.promptSub)} · 答对神兽减速 + 捕获率 <b>+2%</b>（再投靶心最高 <b>+4%</b>）</small>
      </div>
     </div>
     <div class="enc-quiz-tools">
      <button type="button" class="enc-audio-btn" data-enc-action="replay-quiz">🔊 Listen</button>
      <span class="enc-timer" data-enc-timer>${quiz.timeLeft}s</span>
     </div>
    </div>
    ${renderQuestionBodyHtml(quiz,'answer-quiz')}
   </div>`;
  }else if(quiz?.won){
   berryBanner=`<div class="enc-quiz-result is-won">🍓 Golden Berry fed! <b lang="en">${esc(quiz.target.word)}</b> — 神兽已安静减速，捕获率 <strong>+2%</strong> · 盯准缩圈中心再拿 <strong>+2%</strong>！</div>`;
  }else if(quiz){
   berryBanner=`<div class="enc-quiz-result">💡 Word: <b lang="en">${esc(quiz.target.word)}</b> · 现在盯准神兽身上的缩圈准星，投出 <strong>Excellent (+2%)</strong> 吧！</div>`;
  }

  const shownBalls=isPractice?POKEBALLS.filter(b=>b.id!=='masterball'):POKEBALLS;
  const ballSelector=shownBalls.map(b=>{
   const qty=inv[b.id]||0;
   const bMin=b.id==='masterball'?100:Math.min(100,leg.rates[b.id]+berryBonus+bonusBp);
   const bMax=b.id==='masterball'?100:Math.min(100,leg.rates[b.id]+berryBonus+2+bonusBp);
   const active=encState.selectedBall===b.id;
   return `<button type="button" class="enc-ball-choice ${active?'is-active':''} ${qty<1?'is-empty':''}" data-enc-action="select-ball" data-ball="${b.id}" aria-pressed="${active}">
    <span class="enc-ball-icon">${pokeballSvg(b.id)}<em>×${qty}</em></span>
    <strong>${ballPrefix}${esc(b.name)}</strong>
    <small>${b.id==='masterball'?'必中 100%':`成功率 ${bMin}%~${bMax}%`}</small>
   </button>`;
  }).join('');

  controlsHtml=`
   ${berryBanner}
   <div class="enc-dock-row">
    <div class="enc-ball-selector ${isPractice?'is-three-cols':''}">${ballSelector}</div>
    ${totalBalls===0?(isPractice?`<div class="enc-no-ball-bar">
     <p>本轮练习球用完啦！再听 3 个英语单词就能立刻免费续充练习球！</p>
     <button type="button" class="primary" data-enc-action="refill-practice">🎧 再闯 3 题领练习球 →</button>
    </div>`:`<div class="enc-no-ball-bar">
     <p>背包里还没有精灵球哦！先用 3 个新词或 6 个旧词复习合成一颗吧。</p>
     <button type="button" class="primary" data-enc-action="go-workshop">⚡ 前往精灵球充能工坊 →</button>
    </div>`):`<div class="enc-quick-fire-bar">
     <div class="enc-quick-fire-copy">
      <strong>${hasSelectedBall?`已装备：${ballPrefix}${esc(curBall.name)}（当前 ${minChance}% · 完美靶心可达 ${maxSkillChance}%）`:`暂无${ballPrefix}${esc(curBall.name)}，请点上方有库存的球`}</strong>
      <small>${hasSelectedBall?'既可在画面里拖球画圈上划抛投，也可盯准光圈缩小时点右侧发射！':'点选有库存的球即可装填上场'}</small>
     </div>
     <button type="button" class="primary enc-throw-btn" data-enc-action="throw" ${hasSelectedBall&&canAct()?'':'disabled'}>🎯 锁定光圈发射 ↗</button>
    </div>`}
   </div>`;
 }else if(encState.phase==='throwing'){
  controlsHtml=`<div class="enc-cheer-bar">
   <div class="enc-cheer-status">
    <p id="encLiveStatus">精灵球飞出去了……屏住呼吸！</p>
    <div class="enc-seal-steps" id="encSealSteps" aria-label="三段摇晃封印进度">
     <span data-seal="1">① 第一震</span>
     <span data-seal="2">② 第二震</span>
     <span data-seal="3">③ 终极锁死</span>
    </div>
   </div>
   <button type="button" class="enc-cheer-btn" id="encCheerBtn" data-enc-action="cheer">
    <span class="enc-cheer-spark">👏</span>
    <span>连点注入星光助威！<b id="encCheerCount">×0</b></span>
   </button>
  </div>`;
 }else if(encState.phase==='caught'){
  controlsHtml=`<div class="enc-outcome-box is-caught">
   <p>${isPractice?`✨ 友谊切磋重温完成！没有消耗背包里的真实精灵球，随时可以再和${esc(leg.form.name)}玩一局！`:`✨ ${esc(leg.form.name)}已降临「${esc(realm.short)}」圣坛，你也可以把其他宝可梦派驻到这座新秘境岛啦！`}</p>
   <div class="enc-outcome-actions">
    ${isPractice?`<button type="button" class="primary" data-enc-action="replay-again">🔄 再听 3 词重温一局</button>`:''}
    <button type="button" class="${isPractice?'secondary':'primary'}" data-enc-action="view-on-realm">🗺️ 去秘境圣坛看${esc(leg.form.name)} ✧</button>
   </div>
  </div>`;
 }else if(encState.phase==='escaped'){
  const r=encState.lastResult||{shakes:1,next_bonus_bp:bonusBp};
  const nearMiss=r.shakes>=2?`好险！！精灵球已经剧烈摇晃了 ${r.shakes} 下，差一点点就锁住了！`:`砰！${leg.form.name}爆开红光挣脱了精灵球，飞回云层深处！`;
  controlsHtml=`<div class="enc-outcome-box is-escaped">
   <h3>💨 ${esc(nearMiss)}</h3>
   <p>🔥 ${isPractice?`本局切磋已削弱它的体力——接下来捕获率累计提升 <strong>+${r.next_bonus_bp}%</strong>！`:`刚才的战斗与助威没有白费——下次挑战它的捕获率已永久累计提升 <strong>+${r.next_bonus_bp}%</strong>！`}</p>
   <div class="enc-outcome-actions">
    ${isPractice
     ?(totalBalls>0
       ?`<button type="button" class="primary" data-enc-action="continue-practice">🎺 还剩 ${totalBalls} 颗练习球 · 继续抛球！</button>`
       :`<button type="button" class="primary" data-enc-action="refill-practice">🎧 再听 3 个英语词续充练习球 →</button>`)
     :`${totalBalls>0?`<button type="button" class="primary" data-enc-action="retry-summon">🎺 背包还有 ${totalBalls} 颗球 · 乘胜追击！</button>`:''}
       <button type="button" class="${totalBalls>0?'secondary':'primary'}" data-enc-action="go-workshop">⚡ 去工坊充能兑高级球</button>`}
   </div>
  </div>`;
 }

 const hideWild=encState.phase==='escaped'||encState.phase==='caught';
 const moodBadge=encState.phase==='warmup'
  ?'<span class="enc-mood-pill is-calm">🎵 等待你的英语充能挑战</span>'
  :quiz?.won
   ?'<span class="enc-mood-pill is-calm">🍓 安抚镇静中 · 易瞄准 (+2%)</span>'
   :'<span class="enc-mood-pill is-alert">⚡ 高度警戒 · 移动闪避中</span>';

 encDialog.innerHTML=`<div class="enc-arena" data-phase="${encState.phase}" data-realm="${esc(leg.realm)}" data-practice="${isPractice}">
  <div class="enc-stage" id="encStage" style="background-image:url('${esc(realm.img)}')">
   <div class="enc-stage-overlay"></div>
   <div class="enc-weather-layer" aria-hidden="true">${weatherParticlesHtml(leg.realm)}</div>
   <header class="enc-topbar">
    <div class="enc-title-badges">
     <span class="enc-realm-badge">${esc(realm.label)}</span>
     <span class="enc-tier-badge">${isPractice?'🎯 友谊切磋重温（不扣真球）':`${esc(leg.tier)} · ${esc(leg.tierLabel)}`}</span>
     ${bonusBp>0?`<span class="enc-pity-badge">🔥 削弱加成 +${bonusBp}%</span>`:''}
    </div>
    <button type="button" class="enc-close-btn" data-enc-action="close" ${encState.phase==='throwing'?'disabled':''} aria-label="离开秘境遭遇">✕</button>
   </header>

   <div class="enc-wild-anchor ${encState.introFlash?'is-intro-silhouette':''} ${quiz?.won?'is-berry-calmed':''} ${encState.phase==='warmup'?'is-warmup-idle':''}" id="encWildAnchor" ${hideWild?'style="opacity:0;pointer-events:none"':''}>
    <div class="enc-wild-aura"></div>
    <div class="enc-wild-sprite" id="encWildSprite">${pokemonArt(leg.form)}</div>
    ${encState.phase==='ready'?`<div class="enc-aim-reticle" id="encAimReticle" aria-hidden="true">
     <span class="enc-aim-outer"></span>
     <span class="enc-aim-inner" id="encAimInner"></span>
     <em class="enc-aim-tag" id="encAimTag">GREAT ✦</em>
    </div>`:''}
    <div class="enc-berry-hearts" id="encBerryHearts" aria-hidden="true"><i>♥</i><i>♪</i><i>✦</i><i>♥</i></div>
    <div class="enc-wild-caption">
     <span class="enc-wild-name">${isPractice?`伙伴 ${esc(leg.form.name)}`:`野生 ${esc(leg.form.name)}`}</span>
     ${(encState.phase==='ready'||encState.phase==='warmup')?moodBadge:''}
    </div>
   </div>

   <div class="enc-flying-berry" id="encFlyingBerry" hidden>${goldenBerrySvg()}</div>
   <div class="enc-hit-callout" id="encHitCallout" hidden></div>

   <div class="enc-capture-stage" id="encCaptureStage" hidden>
    <div class="enc-beam" id="encCaptureBeam"></div>
    <div class="enc-laser-tendrils" id="encLaserTendrils" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="enc-dust-ring" id="encDustRing" aria-hidden="true"></div>
    <div class="enc-stage-ball" id="encStageBall">${pokeballSvg(curBall.id)}</div>
    <div class="enc-cheer-ripples" id="encCheerRipples" aria-hidden="true"></div>
    <div class="enc-catch-stars" id="encCatchStars" aria-hidden="true"><span>★</span><span>✦</span><span>★</span></div>
   </div>

   ${stageSpecialHtml}
   ${stageLauncherHtml}
  </div>
  <div class="enc-controls">${controlsHtml}</div>
 </div>`;

 if(encState.phase==='ready'){
  startInteractiveStageLoop();
  bindInteractiveBallPhysics();
 }
}

function startInteractiveStageLoop(){
 const wildEl=encDialog?.querySelector('#encWildAnchor');
 const innerRing=encDialog?.querySelector('#encAimInner');
 const aimTag=encDialog?.querySelector('#encAimTag');
 const stageEl=encDialog?.querySelector('#encStage');
 if(!wildEl||!stageEl)return;

 const leg=legendaryFor(encState.stickerId);
 const tierSpeed=leg.tier==='T3'?1.28:leg.tier==='T2'?1.05:0.85;

 const tick=now=>{
  if(!encState||encState.phase!=='ready'||!encDialog?.open)return;
  const elapsed=(now-encState.startedAt)/1000;
  const calmed=!!encState.quiz?.won;
  const stageW=stageEl.clientWidth||680;

  if(!reducedMotion.matches){
   const ampX=Math.min(135,stageW*(calmed?0.065:0.165));
   const speed=(calmed?0.68:1.42)*tierSpeed;
   const ox=Math.sin(elapsed*speed)*ampX+Math.sin(elapsed*speed*0.47)*(ampX*0.22);
   const oy=Math.cos(elapsed*speed*1.6)*(calmed?4:9);
   encState.wildOffsetX=ox;
   encState.wildOffsetY=oy;
   wildEl.style.transform=`translate3d(${ox.toFixed(1)}px,${oy.toFixed(1)}px,0)`;
  }else{
   encState.wildOffsetX=0;
   encState.wildOffsetY=0;
  }

  const ringPeriod=calmed?2.9:2.05;
  const phase=(elapsed%ringPeriod)/ringPeriod;
  const scale=1.0-phase*0.76;
  encState.ringScale=scale;

  if(innerRing&&aimTag){
   const g=gradeFromRingScale(scale,encState.curveCharged);
   innerRing.style.transform=`scale(${scale.toFixed(3)})`;
   innerRing.style.borderColor=g.color;
   innerRing.style.boxShadow=`0 0 14px ${g.color}88, inset 0 0 10px ${g.color}44`;
   const labelText=encState.curveCharged?`🌀 ${g.label}`:g.label;
   if(aimTag.textContent!==labelText){
    aimTag.textContent=labelText;
    aimTag.style.color=g.color;
   }
  }

  rafId=requestAnimationFrame(tick);
 };
 rafId=requestAnimationFrame(tick);
}

function bindInteractiveBallPhysics(){
 const stageEl=encDialog?.querySelector('#encStage');
 const handBall=encDialog?.querySelector('#encHandBall');
 const pathEl=encDialog?.querySelector('#encTrajectoryPath');
 const hintEl=encDialog?.querySelector('#encHandHint');
 if(!stageEl||!handBall)return;

 let activeId=null;
 let originX=0,originY=0;
 let lastX=0,lastY=0,lastT=0;
 let velX=0,velY=0;
 let spinAccum=0,prevAngle=null;
 const trail=[];

 const updateTrajectory=(dx,dy)=>{
  if(!pathEl)return;
  if(dy>-10){pathEl.setAttribute('d','');return;}
  const sx=500+(dx/Math.max(300,stageEl.clientWidth))*1000;
  const sy=475+(dy/Math.max(260,stageEl.clientHeight))*562;
  const curveBend=encState?.curveCharged?-135:0;
  const tx=Math.max(110,Math.min(890,500+(dx*2.2/Math.max(300,stageEl.clientWidth))*1000));
  const ty=Math.max(135,Math.min(340,235+(dy+70)*0.45));
  const cx=(sx+tx)/2+curveBend;
  const cy=Math.min(sy,ty)-115;
  pathEl.setAttribute('d',`M ${sx.toFixed(0)} ${sy.toFixed(0)} Q ${cx.toFixed(0)} ${cy.toFixed(0)} ${tx.toFixed(0)} ${ty.toFixed(0)}`);
 };

 const onDown=e=>{
  if(!encState||encState.phase!=='ready'||!canAct())return;
  activeId=e.pointerId;
  const rect=handBall.getBoundingClientRect();
  originX=rect.left+rect.width/2;
  originY=rect.top+rect.height/2;
  lastX=e.clientX;lastY=e.clientY;lastT=performance.now();
  velX=0;velY=0;spinAccum=0;prevAngle=null;trail.length=0;
  handBall.classList.add('is-grabbed');
  try{handBall.setPointerCapture(activeId);}catch{}
 };

 const onMove=e=>{
  if(activeId===null||e.pointerId!==activeId||!encState)return;
  const now=performance.now();
  const dt=Math.max(8,now-lastT);
  velX=0.6*(e.clientX-lastX)/dt+0.4*velX;
  velY=0.6*(e.clientY-lastY)/dt+0.4*velY;
  lastX=e.clientX;lastY=e.clientY;lastT=now;

  trail.push([e.clientX,e.clientY]);
  if(trail.length>12)trail.shift();
  if(trail.length>=4){
   let cx=0,cy=0;
   for(const [px,py] of trail){cx+=px;cy+=py;}
   cx/=trail.length;cy/=trail.length;
   const dist=Math.hypot(e.clientX-cx,e.clientY-cy);
   if(dist>7){
    const ang=Math.atan2(e.clientY-cy,e.clientX-cx);
    if(prevAngle!==null){
     let dAng=ang-prevAngle;
     if(dAng>Math.PI)dAng-=Math.PI*2;
     if(dAng<-Math.PI)dAng+=Math.PI*2;
     spinAccum+=Math.abs(dAng);
     if(!encState.curveCharged&&spinAccum>3.3){
      encState.curveCharged=true;
      handBall.classList.add('is-curve-charged');
      sfx.curveSpinTick();
      if(hintEl)hintEl.innerHTML='🌀 <strong>弧线旋转球已蓄满！</strong>看准缩圈向上划出！';
     }
    }
    prevAngle=ang;
   }
  }

  const dx=Math.max(-150,Math.min(150,e.clientX-originX));
  const dy=Math.max(-175,Math.min(55,e.clientY-originY));
  const rot=encState.curveCharged?(now*0.72)%360:dx*0.24;
  handBall.style.transform=`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg)`;
  updateTrajectory(dx,dy);
 };

 const onUp=e=>{
  if(activeId===null||e.pointerId!==activeId)return;
  try{handBall.releasePointerCapture(activeId);}catch{}
  activeId=null;
  handBall.classList.remove('is-grabbed');
  if(pathEl)pathEl.setAttribute('d','');
  if(!encState||encState.phase!=='ready')return;

  const dx=e.clientX-originX;
  const dy=e.clientY-originY;
  if(dy<-26||velY<-0.32){
   const stageRect=stageEl.getBoundingClientRect();
   const projectedX=(stageRect.width/2)+dx*1.75+velX*135;
   const targetCenterX=(stageRect.width/2)+(encState.wildOffsetX||0);
   const missDelta=projectedX-targetCenterX;
   const forgivingRadius=Math.max(115,stageRect.width*0.23);

   if(Math.abs(missDelta)>forgivingRadius){
    playMissBounceAnimation(handBall,missDelta,hintEl);
    return;
   }
   handBall.style.transform='';
   executeThrow({fromSwipe:true});
  }else{
   handBall.style.transition='transform .24s cubic-bezier(.22,1.3,.36,1)';
   handBall.style.transform='';
   setTimeout(()=>{if(handBall)handBall.style.transition='';},250);
  }
 };

 handBall.addEventListener('pointerdown',onDown);
 handBall.addEventListener('pointermove',onMove);
 handBall.addEventListener('pointerup',onUp);
 handBall.addEventListener('pointercancel',onUp);
 dragCleanup=()=>{
  handBall.removeEventListener('pointerdown',onDown);
  handBall.removeEventListener('pointermove',onMove);
  handBall.removeEventListener('pointerup',onUp);
  handBall.removeEventListener('pointercancel',onUp);
 };
}

function playMissBounceAnimation(handBall,missDelta,hintEl){
 sfx.ballMissBounce();
 const side=missDelta>0?1:-1;
 handBall.animate([
  {transform:'translate3d(0,0,0) scale(1)'},
  {transform:`translate3d(${side*145}px,-190px,0) scale(.62) rotate(${side*260}deg)`,offset:0.46},
  {transform:`translate3d(${side*170}px,-95px,0) scale(.68) rotate(${side*380}deg)`,offset:0.66},
  {transform:`translate3d(${side*110}px,-125px,0) scale(.74) rotate(${side*460}deg)`,offset:0.82},
  {transform:'translate3d(0,0,0) scale(1) rotate(0deg)'}
 ],{duration:720,easing:'cubic-bezier(.25,.8,.35,1)'});
 handBall.style.transform='';
 if(hintEl){
  hintEl.innerHTML='😅 <strong>扔偏滚回来啦（不扣球）！</strong>瞄准神兽身上的光圈再划一次！';
 }
}

async function handleBerryQuizAnswer(chosenId){
 if(!encState||encState.phase!=='ready'||!encState.quiz||encState.quiz.answered)return;
 stopQuizTimer();
 const quiz=encState.quiz;
 quiz.answered=true;
 quiz.chosenId=chosenId;
 const opt=quiz.options.find(o=>o.id===chosenId);
 const won=Boolean(opt?.isCorrect);
 quiz.won=won;
 renderEncounterDialog();

 if(won){
  const berryEl=encDialog?.querySelector('#encFlyingBerry');
  const heartsEl=encDialog?.querySelector('#encBerryHearts');
  const wildEl=encDialog?.querySelector('#encWildAnchor');
  if(berryEl&&wildEl){
   berryEl.hidden=false;
   sfx.berryToss();
   const tx=encState.wildOffsetX||0;
   const ty=encState.wildOffsetY||0;
   await berryEl.animate([
    {transform:'translate(-50%,165px) scale(.85) rotate(0deg)',opacity:1},
    {transform:`translate(calc(-50% + ${(tx*0.5).toFixed(0)}px),-68px) scale(1.18) rotate(-180deg)`,offset:0.55,opacity:1},
    {transform:`translate(calc(-50% + ${tx.toFixed(0)}px),calc(-18px + ${ty.toFixed(0)}px)) scale(.45) rotate(-340deg)`,opacity:0.9}
   ],{duration:480,easing:'cubic-bezier(.22,.88,.36,1)'}).finished.catch(()=>{});
   berryEl.hidden=true;
   if(heartsEl){
    heartsEl.classList.add('is-popping');
    setTimeout(()=>heartsEl.classList.remove('is-popping'),950);
   }
  }
  playWordVoice(quiz.target);
 }else{
  sfx.ballMissBounce();
  playWordVoice(quiz.target);
 }
}

function simulatePracticeThrow(leg,ballId,totalAimBonus){
 encState.practiceInv={
  ...encState.practiceInv,
  [ballId]:Math.max(0,(encState.practiceInv?.[ballId]||0)-1)
 };
 encState.practiceAttempts=(encState.practiceAttempts||0)+1;
 const baseRate=leg.rates[ballId]??18;
 const chance=ballId==='masterball'?100:Math.min(100,baseRate+totalAimBonus+(encState.practiceBonusBp||0));
 const roll=Math.floor(Math.random()*100)+1;
 if(roll<=chance){
  encState.practiceBonusBp=0;
  return {
   caught:true,
   shakes:3,
   chance,
   base_rate:baseRate,
   aim_bonus:totalAimBonus,
   attempts:encState.practiceAttempts,
   next_bonus_bp:0,
   sticker_id:leg.id,
   map_zone:leg.realm
  };
 }
 const shakes=roll<=chance+24?2:1;
 const cap=leg.tier==='T1'?35:leg.tier==='T2'?32:27;
 const nextBp=Math.min(cap,(encState.practiceBonusBp||0)+leg.pityStep);
 encState.practiceBonusBp=nextBp;
 return {
  caught:false,
  shakes,
  chance,
  base_rate:baseRate,
  aim_bonus:totalAimBonus,
  attempts:encState.practiceAttempts,
  next_bonus_bp:nextBp,
  sticker_id:leg.id,
  map_zone:leg.realm
 };
}

function triggerCheerTap(){
 if(!encState||encState.phase!=='throwing'||!encDialog?.open)return;
 encState.cheerCount=(encState.cheerCount||0)+1;
 sfx.cheerTap(encState.cheerCount);

 const cntEl=encDialog.querySelector('#encCheerCount');
 if(cntEl)cntEl.textContent=`×${encState.cheerCount}`;

 const stageBall=encDialog.querySelector('#encStageBall');
 if(stageBall){
  stageBall.classList.remove('is-cheer-glow');
  void stageBall.offsetWidth;
  stageBall.classList.add('is-cheer-glow');
 }

 const ripples=encDialog.querySelector('#encCheerRipples');
 if(ripples){
  const mote=document.createElement('i');
  const glyphs=['✦','♥','★','✧'];
  mote.className='enc-cheer-mote';
  mote.textContent=glyphs[encState.cheerCount%glyphs.length];
  const angle=Math.random()*Math.PI*2;
  const dist=54+Math.random()*36;
  mote.style.setProperty('--cx',`${(Math.cos(angle)*dist).toFixed(0)}px`);
  mote.style.setProperty('--cy',`${(Math.sin(angle)*dist).toFixed(0)}px`);
  ripples.append(mote);
  setTimeout(()=>mote.remove(),650);
 }
}

async function executeThrow(){
 if(!encState||encState.phase!=='ready'||!canAct())return;
 const f=snap();
 const inv=activeInventory(f);
 const ballId=encState.selectedBall;
 if((inv[ballId]||0)<1){
  showToast('这颗精灵球已经用完啦，请换一种球或继续充能！');
  return;
 }

 const leg=legendaryFor(encState.stickerId);
 const hitOffsetX=encState.wildOffsetX||0;
 const hitOffsetY=encState.wildOffsetY||0;
 const isCurve=!!encState.curveCharged;
 const grade=gradeFromRingScale(encState.ringScale??0.72,isCurve);
 const berryBonus=encState.quiz?.won?2:0;
 const totalAimBonus=Math.min(4,berryBonus+grade.bonus);

 stopQuizTimer();
 stopStageLoop();

 const stickerId=encState.stickerId;
 const quizWon=!!encState.quiz?.won;
 const isPractice=!!encState.isPractice;
 encState.phase='throwing';
 encState.throwGrade=grade;
 encState.throwCurve=isCurve;
 encState.cheerCount=0;
 renderEncounterDialog();

 const stageEl=encDialog.querySelector('#encStage');
 const wild=encDialog.querySelector('#encWildAnchor');
 const capStage=encDialog.querySelector('#encCaptureStage');
 const stageBall=encDialog.querySelector('#encStageBall');
 const calloutEl=encDialog.querySelector('#encHitCallout');
 const tendrilsEl=encDialog.querySelector('#encLaserTendrils');
 const dustEl=encDialog.querySelector('#encDustRing');
 const statusEl=encDialog.querySelector('#encLiveStatus');

 if(wild)wild.style.transform=`translate3d(${hitOffsetX.toFixed(1)}px,${hitOffsetY.toFixed(1)}px,0)`;
 capStage.hidden=false;
 sfx.ballThrow();

 const curveArcX=isCurve?-110:0;
 const flightAnim=stageBall.animate([
  {transform:'translate3d(0,185px,0) scale(1.06) rotate(0deg)'},
  {transform:`translate3d(${(hitOffsetX*0.5+curveArcX).toFixed(0)}px,-64px,0) scale(.8) rotate(${isCurve?-280:200}deg)`,offset:0.54},
  {transform:`translate3d(${hitOffsetX.toFixed(0)}px,${(hitOffsetY-12).toFixed(0)}px,0) scale(.68) rotate(${isCurve?-540:360}deg)`}
 ],{duration:470,easing:'cubic-bezier(.22,.86,.36,1)',fill:'forwards'});

 let result;
 try{
  if(isPractice){
   await flightAnim.finished.catch(()=>wait(470));
   result=simulatePracticeThrow(leg,ballId,totalAimBonus);
  }else{
   const [rpcRes]=await Promise.all([
    cloud.throwPokeball(stickerId,ballId,quizWon,totalAimBonus),
    flightAnim.finished.catch(()=>wait(470))
   ]);
   result=rpcRes;
  }
 }catch(err){
  encState.phase='ready';
  encState.curveCharged=false;
  renderEncounterDialog();
  showToast(err.message);
  return;
 }

 if(!encState||!encDialog.open)return;

 sfx.aimHit(grade.id);
 if(calloutEl){
  calloutEl.hidden=false;
  calloutEl.style.setProperty('--hit-color',grade.color);
  calloutEl.innerHTML=`<strong>${esc(grade.label)}</strong><span>${esc(grade.badge)}${isCurve?' · 🌀弧线球':''}</span>`;
  calloutEl.style.transform=`translate3d(${hitOffsetX.toFixed(0)}px,${(hitOffsetY-52).toFixed(0)}px,0)`;
  setTimeout(()=>{if(calloutEl)calloutEl.hidden=true;},860);
 }

 flightAnim.cancel();
 stageBall.style.transform=`translate3d(${hitOffsetX.toFixed(0)}px,${(hitOffsetY-12).toFixed(0)}px,0) scale(.82)`;
 stageBall.classList.add('is-absorbing');
 tendrilsEl?.classList.add('is-active');
 wild?.classList.add('is-absorbed');
 if(statusEl)statusEl.textContent=`${grade.label} 红光激光网展开，把${leg.form.name}收进精灵球里了！`;
 await wait(620);
 if(!encState||!encDialog.open)return;

 stageBall.classList.remove('is-absorbing');
 tendrilsEl?.classList.remove('is-active');
 stageBall.style.transform='';
 await stageBall.animate([
  {transform:`translate3d(${hitOffsetX.toFixed(0)}px,${(hitOffsetY-12).toFixed(0)}px,0) scale(.82)`},
  {transform:'translate3d(0,30px,0) scale(.92,.82)',offset:0.44},
  {transform:'translate3d(0,-14px,0) scale(.86,.9)',offset:0.66},
  {transform:'translate3d(0,30px,0) scale(.9,.86)',offset:0.84},
  {transform:'translate3d(0,28px,0) scale(.88)'}
 ],{duration:520,easing:'cubic-bezier(.28,.84,.42,1)'}).finished.catch(()=>{});
 if(!encState||!encDialog.open)return;

 stageBall.classList.add('is-landed');
 dustEl?.classList.add('is-puffing');
 stageEl?.classList.add('is-zoom-tension');
 if(statusEl)statusEl.textContent='👏 快连点精灵球或下方按钮，注入星光封锁力！';
 await wait(220);

 const shakes=Math.max(1,Math.min(3,Number(result.shakes||1)));
 for(let i=1;i<=shakes;i++){
  if(!encState||!encDialog.open)return;
  const sealEl=encDialog.querySelector(`[data-seal="${i}"]`);
  sealEl?.classList.add('is-pulsing');
  if(statusEl)statusEl.textContent=i===3?'咚……… 最后一下终极判定！！':`咚……（第 ${i} 下摇晃 · 快连点助威！）`;
  stageBall.classList.remove('shake-left','shake-right');
  void stageBall.offsetWidth;
  stageBall.classList.add(i%2===1?'shake-left':'shake-right');
  sfx.ballShake(i);
  await wait(i===3?920:780);
  sealEl?.classList.remove('is-pulsing');
  if(result.caught||i<shakes)sealEl?.classList.add('is-lit');
 }

 if(!encState||!encDialog.open)return;
 encState.lastResult=result;

 if(result.caught){
  stageBall.classList.remove('shake-left','shake-right');
  stageBall.classList.add('is-locked-caught');
  encDialog.querySelector('#encCatchStars')?.classList.add('is-bursting');
  sfx.ballCatchSuccess();
  if(statusEl)statusEl.textContent='咔哒✦ 三段封印全部锁死！收服成功！！';
  await wait(1150);
  if(!encState||!encDialog.open)return;
  encState.phase='caught';
  renderEncounterDialog();
 }else{
  stageEl?.classList.remove('is-zoom-tension');
  stageBall.classList.add('is-broken-open');
  if(wild){
   wild.style.transform='translate3d(0,0,0)';
   wild.classList.remove('is-absorbed');
   wild.classList.add('is-fleeing');
  }
  sfx.ballBreakFree();
  if(statusEl)statusEl.textContent='砰！！红光冲破了球扣，飞上云霄逃走了！';
  await wait(900);
  if(!encState||!encDialog.open)return;
  encState.phase='escaped';
  renderEncounterDialog();
 }
}

function ensureEncounterDialog(){
 if(encDialog)return;
 encDialog=document.getElementById('legendaryEncounterDialog');
 if(!encDialog){
  encDialog=document.createElement('dialog');
  encDialog.id='legendaryEncounterDialog';
  encDialog.className='legendary-encounter-dialog';
  document.body.append(encDialog);
 }
 encDialog.addEventListener('cancel',e=>{
  if(encState?.phase==='throwing')e.preventDefault();
  else closeEncounterDialog();
 });
 encDialog.addEventListener('pointerdown',e=>{
  if(encState?.phase==='throwing'&&e.target.closest('#encStage')){
   triggerCheerTap();
  }
 });
 encDialog.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-enc-action]');
  if(!btn||btn.disabled||!encState)return;
  const act=btn.dataset.encAction;
  if(act==='close')closeEncounterDialog();
  else if(act==='replay-warmup'){
   const curQ=encState.warmup?.rounds?.[encState.warmup.index];
   if(curQ)playWordVoice(curQ.target);
  }else if(act==='answer-warmup'){
   handleWarmupAnswer(btn.dataset.id);
  }else if(act==='replay-quiz'){
   if(encState.quiz)playWordVoice(encState.quiz.target);
  }else if(act==='answer-quiz'){
   handleBerryQuizAnswer(btn.dataset.id);
  }else if(act==='select-ball'){
   encState.selectedBall=btn.dataset.ball;
   encState.curveCharged=false;
   renderEncounterDialog();
  }else if(act==='throw'){
   executeThrow();
  }else if(act==='cheer'){
   triggerCheerTap();
  }else if(act==='continue-practice'){
   enterReadyPhase({isPracticeContinuation:true});
  }else if(act==='refill-practice'||act==='replay-again'){
   if(act==='replay-again')encState.practiceBonusBp=0;
   startFreshWarmupRound();
  }else if(act==='retry-summon'){
   openLegendaryEncounter(encState.stickerId);
  }else if(act==='go-workshop'){
   closeEncounterDialog();
   if(typeof onGotoWorkshopCallback==='function')onGotoWorkshopCallback();
  }else if(act==='view-on-realm'){
   const leg=legendaryFor(encState.stickerId);
   const existingClaim=(snap()?.pokemon_claims||[]).find(c=>c.sticker_id===leg.id);
   const claimId=encState.lastResult?.claim_id||existingClaim?.id;
   closeEncounterDialog();
   window.dispatchEvent(new CustomEvent('powerup:goto-realm',{detail:{realm:existingClaim?.map_zone||leg.realm,claimId,stickerId:leg.id}}));
  }
 });
}
