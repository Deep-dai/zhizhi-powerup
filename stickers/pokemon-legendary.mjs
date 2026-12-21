import {VOCABULARY,RETIRED_VOCABULARY} from '../words-data.mjs?v=9';
import {loadVocabularyVoice} from '../vocabulary-voice.mjs?v=4';
import {
 QUIZ_AIM_BONUS,POKEBALLS,pokeballById,pokeballSvg,SECRET_REALMS,realmForKey,legendaries,legendaryFor,
 countUltimatePartners,countCaughtTrioBirds,isLegendaryUnlocked,pokemonArt
} from './pokemon-catalog.mjs?v=7';
import {extractUnallocatedPool} from './word-pool.mjs?v=2';
import {sfx} from './sticker-fx.mjs?v=3';

const cloud=window.PowerUpCloud;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byWord=new Map([...VOCABULARY,...RETIRED_VOCABULARY].map(w=>[w.key,w]));

let workshopOpen=false;
let fuelTab='new'; // 'new' | 'review'
let selectedNew=[];
let selectedReview=[];
let reviewUnitFilter='all';
let craftingBusy=false;

// Encounter dialog state
let encDialog=null;
let encState=null; // { stickerId, selectedBall, quiz: { target, options, answered, won, timeLeft, timer }, phase, resultMessage, lastResult }
let voiceReady=null;
const quizAudio=typeof Audio!=='undefined'?new Audio():null;
let quizObjectUrl=null;

function snap(){return cloud.state().snapshot;}
function canWrite(){return cloud.state().status==='connected'&&!cloud.state().busy&&!craftingBusy;}
function showToast(msg){
 const t=document.getElementById('toast');
 if(!t)return;
 t.textContent=msg;
 t.classList.add('visible');
 setTimeout(()=>t.classList.remove('visible'),4000);
}

function unitOfKey(key,meta){
 if(meta?.unit)return String(meta.unit);
 const m=/^unit(\d+):/.exec(String(key||''));
 return m?m[1]:'其他';
}

function extractReviewablePool(snapshot){
 if(!snapshot)return [];
 const raw=Array.isArray(snapshot.reviewable_words)?snapshot.reviewable_words:[];
 const list=[];
 const seen=new Set();
 for(const item of raw){
  const key=typeof item==='string'?item:item?.word_key;
  if(!key||seen.has(key))continue;
  seen.add(key);
  const w=byWord.get(key);
  if(!w)continue;
  list.push({key,word:w.word,zh:w.zh,unit:unitOfKey(key,w),raw:w});
 }
 return list;
}

async function playWordVoice(wordKey){
 const w=byWord.get(wordKey);
 if(!w||!quizAudio)return;
 try{
  quizAudio.pause();
  if(quizObjectUrl){URL.revokeObjectURL(quizObjectUrl);quizObjectUrl=null;}
  voiceReady??=loadVocabularyVoice();
  const voice=await voiceReady;
  const src=voice(w,'word');
  if(!src)return;
  if(src instanceof Blob){quizObjectUrl=URL.createObjectURL(src);quizAudio.src=quizObjectUrl;}
  else quizAudio.src=src;
  await quizAudio.play();
 }catch{}
}

function notifyWorkshopChange(){
 window.dispatchEvent(new CustomEvent('powerup:legendary-ui-change'));
}

export function legendaryUiSignature(snapshot){
 const inv=snapshot?.pokeball_inventory||{};
 const revLen=(snapshot?.reviewable_words||[]).length;
 const encs=snapshot?.legendary_encounters||[];
 return JSON.stringify([
  inv,revLen,snapshot?.review_cooldown_count||0,encs,
  workshopOpen,fuelTab,selectedNew,selectedReview,reviewUnitFilter,craftingBusy
 ]);
}

export function renderBallWorkshop(snapshot){
 if(!snapshot){
  return `<section class="legendary-workshop is-guest" aria-labelledby="ballWorkshopTitle">
   <div class="workshop-head">
    <div>
     <p class="eyebrow">新学单词 + 温故复习 · 双通道合成精灵球</p>
     <h2 id="ballWorkshopTitle">精灵球充能工坊</h2>
     <p class="workshop-sub">连接家庭账号后，可用新学单词（+2点/词）或复习已学旧词（+1点/词）合成四档精灵球，前往秘境收服传说神兽！</p>
    </div>
    <div class="workshop-balls-preview">${POKEBALLS.map(b=>`<span class="pball-mini-chip">${pokeballSvg(b.id)}<b>${esc(b.name)}</b></span>`).join('')}</div>
   </div>
  </section>`;
 }

 const inv=snapshot.pokeball_inventory||{energy:0,pokeball:0,greatball:0,ultraball:0,masterball:0};
 const newPool=extractUnallocatedPool(snapshot);
 const revPool=extractReviewablePool(snapshot);
 const newValid=new Set(newPool.map(w=>w.key));
 const revValid=new Set(revPool.map(w=>w.key));
 selectedNew=selectedNew.filter(k=>newValid.has(k));
 selectedReview=selectedReview.filter(k=>revValid.has(k));

 const isParent=snapshot.member?.role==='parent';
 const totalBalls=(inv.pokeball||0)+(inv.greatball||0)+(inv.ultraball||0)+(inv.masterball||0);

 const ballCards=POKEBALLS.map(b=>{
  const count=inv[b.id]||0;
  const canCraft=canWrite()&&inv.energy>=b.cost;
  return `<div class="workshop-ball-card ball-${b.id}">
   <div class="workshop-ball-art">${pokeballSvg(b.id)}<span class="workshop-ball-qty">×${count}</span></div>
   <div class="workshop-ball-meta">
    <strong>${esc(b.name)}</strong>
    <small>${b.cost} 点能量（${b.newWords}新词 或 ${b.reviewWords}复习）</small>
   </div>
   <button type="button" class="workshop-craft-btn" data-leg-action="craft-ball" data-ball="${b.id}" ${canCraft?'':'disabled'}>
    ${inv.energy>=b.cost?`消耗 ${b.cost} 点合成`:`还差 ${b.cost-inv.energy} 点`}
   </button>
  </div>`;
 }).join('');

 let drawerHtml='';
 if(workshopOpen){
  if(fuelTab==='new'){
   const gained=selectedNew.length*2;
   const exactBall=POKEBALLS.find(b=>b.cost===gained);
   drawerHtml=`<div class="workshop-drawer-body">
    <div class="workshop-toolbar">
     <span class="workshop-rule">待核销新词池共 <strong>${newPool.length}</strong> 词 · 每个新词充能 <strong>+2 点</strong>（核销后不再重复用于普通贴纸）</span>
     <div class="workshop-quick-btns">
      <button type="button" data-leg-action="pick-new-n" data-n="3" ${newPool.length>=3?'':'disabled'}>选3词(红球)</button>
      <button type="button" data-leg-action="pick-new-n" data-n="6" ${newPool.length>=6?'':'disabled'}>选6词(超级球)</button>
      <button type="button" data-leg-action="pick-new-n" data-n="10" ${newPool.length>=10?'':'disabled'}>选10词(高级球)</button>
      <button type="button" data-leg-action="clear-new" ${selectedNew.length?'':'disabled'}>清空</button>
     </div>
    </div>
    ${newPool.length?`<div class="word-pool-grid">${newPool.map(w=>{
     const sel=selectedNew.includes(w.key);
     return `<button type="button" class="word-pool-chip ${sel?'is-selected':''}" data-leg-action="toggle-new" data-key="${esc(w.key)}" aria-pressed="${sel}">
      <span class="word-pool-chip-top"><small class="word-pool-unit-tag">U${esc(w.unit)}</small><span class="word-pool-check">${sel?'✓ +2点':'+2点'}</span></span>
      <b lang="en">${esc(w.word)}</b><span class="word-pool-zh">${esc(w.zh)}</span>
     </button>`;
    }).join('')}</div>`:`<p class="workshop-empty">当前没有待核销的新词啦，可以切换到旁边的「旧词复习充能」或去单词抽屉学新词！</p>`}
    <div class="workshop-submit-bar">
     <span>已选 <strong>${selectedNew.length}</strong> 个新词 → 获得 <strong>+${gained} 点</strong>球果能量</span>
     <div class="workshop-submit-actions">
      ${exactBall?`<button type="button" class="primary" data-leg-action="submit-new-and-craft" data-ball="${exactBall.id}" ${canWrite()&&selectedNew.length?'':'disabled'}>核销并直接合成 1 颗${esc(exactBall.name)} ✧</button>`:''}
      <button type="button" class="${exactBall?'secondary':'primary'}" data-leg-action="submit-new" ${canWrite()&&selectedNew.length?'':'disabled'}>充能 +${gained} 点</button>
     </div>
    </div>
   </div>`;
  }else{
   const units=[...new Set(revPool.map(w=>w.unit))].sort((a,b)=>Number(a)-Number(b));
   if(reviewUnitFilter!=='all'&&!units.includes(reviewUnitFilter))reviewUnitFilter='all';
   const visibleRev=reviewUnitFilter==='all'?revPool:revPool.filter(w=>w.unit===reviewUnitFilter);
   const gained=selectedReview.length;
   const exactBall=POKEBALLS.find(b=>b.cost===gained);
   drawerHtml=`<div class="workshop-drawer-body">
    <div class="workshop-toolbar">
     <div class="word-pool-units">
      <button type="button" class="word-pool-unit-pill ${reviewUnitFilter==='all'?'is-active':''}" data-leg-action="rev-unit" data-unit="all">全部可复习 (${revPool.length})</button>
      ${units.map(u=>`<button type="button" class="word-pool-unit-pill ${reviewUnitFilter===u?'is-active':''}" data-leg-action="rev-unit" data-unit="${esc(u)}">U${esc(u)} (${revPool.filter(x=>x.unit===u).length})</button>`).join('')}
     </div>
     <div class="workshop-quick-btns">
      <button type="button" data-leg-action="random-rev" data-n="6" ${revPool.length>=1?'':'disabled'}>🎲 随机抽6词(红球)</button>
      <button type="button" data-leg-action="random-rev" data-n="12" ${revPool.length>=6?'':'disabled'}>🎲 随机抽12词(超级球)</button>
      <button type="button" data-leg-action="clear-rev" ${selectedReview.length?'':'disabled'}>清空</button>
     </div>
    </div>
    <p class="workshop-rule">点 ♪ 可播放发音考孩子 · 每个复习通过的旧词 <strong>+1 点能量</strong>（同一词 7 天内不重复计分；近7天已充能 ${snapshot.review_cooldown_count||0} 词）</p>
    ${visibleRev.length?`<div class="word-pool-grid is-review-grid">${visibleRev.map(w=>{
     const sel=selectedReview.includes(w.key);
     return `<div class="workshop-rev-chip ${sel?'is-selected':''}">
      <button type="button" class="workshop-rev-main" data-leg-action="toggle-rev" data-key="${esc(w.key)}" aria-pressed="${sel}">
       <span class="word-pool-chip-top"><small class="word-pool-unit-tag">U${esc(w.unit)}</small><span class="word-pool-check">${sel?'✓ 已勾 +1':'点此勾选'}</span></span>
       <b lang="en">${esc(w.word)}</b><span class="word-pool-zh">${esc(w.zh)}</span>
      </button>
      <button type="button" class="workshop-rev-audio" data-leg-action="play-word" data-key="${esc(w.key)}" aria-label="播放 ${esc(w.word)} 发音">♪</button>
     </div>`;
    }).join('')}</div>`:`<p class="workshop-empty">当前没有可充能的旧词（可能都在 7 天冷却期内，或尚未积累已核销旧词）。</p>`}
    <div class="workshop-submit-bar">
     <span>${isParent?`已勾选 <strong>${selectedReview.length}</strong> 个复习通过旧词 → <strong>+${gained} 点</strong>能量`:'提示：旧词复习抽查需由家长账号确认通过'}</span>
     <div class="workshop-submit-actions">
      ${exactBall&&isParent?`<button type="button" class="primary" data-leg-action="submit-rev-and-craft" data-ball="${exactBall.id}" ${canWrite()&&selectedReview.length?'':'disabled'}>家长确认并直接合成${esc(exactBall.name)} ✧</button>`:''}
      <button type="button" class="${exactBall&&isParent?'secondary':'primary'}" data-leg-action="submit-rev" ${isParent&&canWrite()&&selectedReview.length?'':'disabled'}>${isParent?`家长确认复习通过 (+${gained}点)`:'需家长账号确认'}</button>
     </div>
    </div>
   </div>`;
  }
 }

 return `<section id="pokemon-ball-workshop" class="legendary-workshop" aria-labelledby="ballWorkshopTitle">
  <div class="workshop-head">
   <div>
    <p class="eyebrow">1 新词 = 2 点 · 1 旧词复习 = 1 点（7天冷却）</p>
    <h2 id="ballWorkshopTitle">精灵球充能工坊</h2>
   </div>
   <div class="workshop-status-pills">
    <span class="workshop-energy-badge">⚡ 球果能量 <strong>${inv.energy}</strong> 点</span>
    <span class="workshop-bag-badge">🎒 背包精灵球 <strong>${totalBalls}</strong> 颗</span>
    <button type="button" class="secondary workshop-toggle-btn" data-leg-action="toggle-workshop" aria-expanded="${workshopOpen}">
     ${workshopOpen?'收起单词充能台 ↑':`⚡ 用单词充能（新词 ${newPool.length} · 可复习 ${revPool.length}）↓`}
    </button>
   </div>
  </div>
  <div class="workshop-balls-grid">${ballCards}</div>
  ${workshopOpen?`<div class="workshop-drawer">
   <div class="workshop-tabs" role="tablist">
    <button type="button" class="${fuelTab==='new'?'is-active':''}" data-leg-action="fuel-tab" data-tab="new">🌟 用待核销新词充能 (+2点/词 · 可用 ${newPool.length})</button>
    <button type="button" class="${fuelTab==='review'?'is-active':''}" data-leg-action="fuel-tab" data-tab="review">📖 抽查已学旧词复习充能 (+1点/词 · 可用 ${revPool.length})</button>
   </div>
   ${drawerHtml}
  </div>`:''}
 </section>`;
}

export function renderLegendaryCompass(snapshot){
 const records=snapshot?.pokemon_claims||[];
 const ultCount=countUltimatePartners(records);
 const birdCount=countCaughtTrioBirds(records);
 const encMap=new Map((snapshot?.legendary_encounters||[]).map(e=>[e.sticker_id,e]));
 const caughtCount=legendaries.filter(l=>records.some(c=>c.sticker_id===l.id)).length;

 const cards=legendaries.map(leg=>{
  const claim=records.find(c=>c.sticker_id===leg.id);
  const unlocked=snapshot?isLegendaryUnlocked(leg,records):false;
  const realm=realmForKey(leg.realm);
  const enc=encMap.get(leg.id)||{attempts:0,bonus_bp:0};

  if(claim){
   const curZone=claim.map_zone==='main'?'主世界六大洲':(realmForKey(claim.map_zone)?.short||realm?.short||'秘境');
   return `<article class="legendary-card is-caught tone-${leg.form.tone}">
    <div class="legendary-card-top">
     <span class="legendary-tier-pill is-caught">🟣 已收服 · ${esc(leg.tierLabel)}</span>
     <small>驻扎：${esc(curZone)}</small>
    </div>
    <button type="button" class="legendary-art-btn" data-pk="open" data-id="${leg.id}">
     ${pokemonArt(leg.form)}
     <strong>${esc(leg.form.name)}</strong>
     <small>点开查看详情或跨地图派驻 ↗</small>
    </button>
   </article>`;
  }

  if(unlocked){
   return `<article class="legendary-card is-unlocked tone-${leg.form.tone}">
    <div class="legendary-card-top">
     <span class="legendary-tier-pill is-unlocked">🧭 秘境已开启 · ${esc(leg.tier)}</span>
     ${enc.bonus_bp>0?`<span class="legendary-pity-pill">🔥 体力已削弱 +${enc.bonus_bp}%</span>`:`<small>${esc(realm?.short||'')}</small>`}
    </div>
    <div class="legendary-mystery-figure is-unlocked" aria-label="尚未现身的神秘传说宝可梦">
     ${pokemonArt(leg.form,'is-silhouette-glow')}
     <span class="legendary-question-badge">气息浮现</span>
    </div>
    <div class="legendary-card-body">
     <strong>??? · ${esc(realm?.short||'未知秘境')}之主</strong>
     <p>${esc(leg.clue)}</p>
     <div class="legendary-rates-line" title="各等级精灵球基础捕获率">
      <span>🔴${leg.rates.pokeball}%</span>
      <span>🔵${leg.rates.greatball}%</span>
      <span>🟡${leg.rates.ultraball}%</span>
      <span>🟣100%</span>
     </div>
    </div>
    <div class="legendary-card-actions">
     <button type="button" class="secondary" data-leg-action="goto-realm" data-realm="${esc(leg.realm)}">🗺️ 去空岛</button>
     <button type="button" class="primary" data-leg-action="summon" data-id="${leg.id}">🎺 召唤抓捕</button>
    </div>
   </article>`;
  }

  // Locked: strict mystery fog + dark silhouette + clear ticket goal!
  const needText=leg.reqBirds>0
   ?`需 ${leg.reqUlt} 位终极形态伙伴 + 收服 ${leg.reqBirds} 只三圣鸟`
   :`需拥有 ${leg.reqUlt} 位终极形态伙伴解锁门票`;
  return `<article class="legendary-card is-locked">
   <div class="legendary-card-top">
    <span class="legendary-tier-pill">🔒 迷雾封锁 · ${esc(leg.tier)}</span>
    <small>${esc(realm?.short||'未知秘境')}</small>
   </div>
   <div class="legendary-mystery-figure is-locked" aria-hidden="true">
    ${pokemonArt(leg.form,'is-silhouette-dark')}
    <span class="legendary-question-badge">???</span>
   </div>
   <div class="legendary-card-body">
    <strong>未知的${esc(leg.tierLabel)}</strong>
    <p>${esc(leg.clue)}</p>
    <span class="legendary-ticket-req">🎫 门票：${esc(needText)}</span>
   </div>
  </article>`;
 }).join('');

 return `<section id="pokemon-legendary-realms" class="pokemon-collection legendary-compass-section" aria-labelledby="legendaryCompassTitle">
  <div class="pokemon-section-heading">
   <div>
    <p class="eyebrow">终极进化解锁门票 · 精灵球召唤收服 · 收服后秘境永久化作新分基地</p>
    <h2 id="legendaryCompassTitle">远古神兽秘境远征</h2>
   </div>
   <p>🏅 终极形态伙伴 ${ultCount} / 9 · 三圣鸟 ${birdCount} / 3 · 已收服 ${caughtCount} / ${legendaries.length}</p>
  </div>
  <div class="legendary-compass-grid">${cards}</div>
 </section>`;
}

// --- Full-Screen Legendary Encounter & Swipe-to-Throw Arena ---

function buildListeningQuiz(snapshot){
 const masteredKeys=new Set((snapshot?.progress||[]).filter(p=>p.mastered).map(p=>p.word_key));
 let candidates=VOCABULARY.filter(w=>masteredKeys.has(w.key)&&w.zh);
 if(candidates.length<4)candidates=VOCABULARY.filter(w=>w.zh);
 const target=candidates[Math.floor(Math.random()*candidates.length)];
 const distractors=VOCABULARY.filter(w=>w.key!==target.key&&w.zh!==target.zh)
  .sort(()=>Math.random()-0.5)
  .slice(0,3);
 const options=[target,...distractors].sort(()=>Math.random()-0.5);
 return {
  target,
  options,
  answered:false,
  won:false,
  skipped:false,
  timeLeft:10,
  timer:null
 };
}

function stopQuizTimer(){
 if(encState?.quiz?.timer){
  clearInterval(encState.quiz.timer);
  encState.quiz.timer=null;
 }
}

function pickDefaultBall(inv){
 for(const id of ['greatball','ultraball','pokeball','masterball']){
  if((inv?.[id]||0)>0)return id;
 }
 return 'pokeball';
}

export function openLegendaryEncounter(stickerId){
 const f=snap();
 if(!f){window.dispatchEvent(new Event('powerup:open-family'));return;}
 const leg=legendaryFor(stickerId);
 if(!leg)return;
 const records=f.pokemon_claims||[];
 if(records.some(c=>c.sticker_id===leg.id)){
  showToast(`${leg.form.name}已经被你收服啦！`);
  return;
 }
 if(!isLegendaryUnlocked(leg,records)){
  showToast(`还需要更多终极进化伙伴才能解锁${realmForKey(leg.realm)?.short||'这片秘境'}门票哦！`);
  return;
 }

 ensureEncounterDialog();
 stopQuizTimer();

 const inv=f.pokeball_inventory||{};
 const quiz=buildListeningQuiz(f);
 encState={
  stickerId:leg.id,
  selectedBall:pickDefaultBall(inv),
  quiz,
  phase:'ready', // 'ready' | 'throwing' | 'caught' | 'escaped'
  shakesDone:0,
  totalShakes:0,
  lastResult:null
 };

 renderEncounterDialog();
 if(!encDialog.open)encDialog.showModal();
 sfx.legendaryAppear();
 setTimeout(()=>{if(encDialog?.open&&encState?.phase==='ready')playWordVoice(quiz.target.key);},420);

 quiz.timer=setInterval(()=>{
  if(!encState||encState.quiz!==quiz||quiz.answered||quiz.skipped){stopQuizTimer();return;}
  quiz.timeLeft=Math.max(0,quiz.timeLeft-1);
  if(quiz.timeLeft===0){
   quiz.skipped=true;
   stopQuizTimer();
   renderEncounterDialog();
  }else{
   const timerEl=encDialog.querySelector('[data-enc-timer]');
   if(timerEl)timerEl.textContent=`${quiz.timeLeft}s`;
  }
 },1000);
}

function closeEncounterDialog(){
 stopQuizTimer();
 if(quizAudio)quizAudio.pause();
 encState=null;
 if(encDialog?.open)encDialog.close();
}

function renderEncounterDialog(){
 if(!encDialog||!encState)return;
 const f=snap();
 const leg=legendaryFor(encState.stickerId);
 const realm=realmForKey(leg.realm);
 const inv=f?.pokeball_inventory||{energy:0,pokeball:0,greatball:0,ultraball:0,masterball:0};
 const totalBalls=(inv.pokeball||0)+(inv.greatball||0)+(inv.ultraball||0)+(inv.masterball||0);
 const encRecord=(f?.legendary_encounters||[]).find(e=>e.sticker_id===leg.id)||{attempts:0,bonus_bp:0};
 const bonusBp=encState.lastResult?.next_bonus_bp??encRecord.bonus_bp??0;
 const quiz=encState.quiz;
 const quizBonus=quiz.won?QUIZ_AIM_BONUS:0;
 const curBall=pokeballById(encState.selectedBall);
 const curChance=curBall.id==='masterball'?100:Math.min(100,leg.rates[curBall.id]+quizBonus+bonusBp);

 let quizBanner='';
 if(encState.phase==='ready'){
  if(!quiz.answered&&!quiz.skipped){
   quizBanner=`<div class="enc-quiz-box">
    <div class="enc-quiz-top">
     <span>🎯 <strong>10秒听音精准瞄准</strong>（答对本球成功率 <strong>+${QUIZ_AIM_BONUS}%</strong>！）</span>
     <div>
      <button type="button" class="enc-audio-btn" data-enc-action="replay-quiz">🔊 再听一次</button>
      <span class="enc-timer" data-enc-timer>${quiz.timeLeft}s</span>
     </div>
    </div>
    <div class="enc-quiz-options">
     ${quiz.options.map(opt=>`<button type="button" class="enc-quiz-opt" data-enc-action="answer-quiz" data-key="${esc(opt.key)}">${esc(opt.zh)}</button>`).join('')}
    </div>
   </div>`;
  }else if(quiz.won){
   quizBanner=`<div class="enc-quiz-result is-won">🎯 听音瞄准成功（<b lang="en">${esc(quiz.target.word)}</b> = ${esc(quiz.target.zh)}）！本球捕获率已额外 <strong>+${QUIZ_AIM_BONUS}%</strong>！</div>`;
  }else{
   quizBanner=`<div class="enc-quiz-result">💡 正确答案：<b lang="en">${esc(quiz.target.word)}</b>（${esc(quiz.target.zh)}）· 现在直接选球抛出吧！</div>`;
  }
 }

 let controlsHtml='';
 if(encState.phase==='ready'){
  const ballSelector=POKEBALLS.map(b=>{
   const qty=inv[b.id]||0;
   const ch=b.id==='masterball'?100:Math.min(100,leg.rates[b.id]+quizBonus+bonusBp);
   const active=encState.selectedBall===b.id;
   return `<button type="button" class="enc-ball-choice ${active?'is-active':''}" data-enc-action="select-ball" data-ball="${b.id}" aria-pressed="${active}">
    <span class="enc-ball-icon">${pokeballSvg(b.id)}<em>×${qty}</em></span>
    <strong>${esc(b.name)}</strong>
    <small>成功率 ${ch}%</small>
   </button>`;
  }).join('');

  const hasSelectedBall=(inv[curBall.id]||0)>0;
  controlsHtml=`
   ${quizBanner}
   <div class="enc-ball-selector">${ballSelector}</div>
   ${totalBalls===0?`<div class="enc-no-ball-bar">
    <p>背包里还没有精灵球哦！先用 3 个新词或 6 个旧词复习合成一颗吧。</p>
    <button type="button" class="primary" data-enc-action="go-workshop">⚡ 前往精灵球充能工坊 →</button>
   </div>`:`<div class="enc-throw-zone">
    <div class="enc-throw-pad" id="encThrowPad" data-has-ball="${hasSelectedBall}">
     <div class="enc-active-ball">${pokeballSvg(curBall.id)}</div>
     <div class="enc-throw-copy">
      <strong>${hasSelectedBall?`已装备：${esc(curBall.name)}（本次捕获率 ${curChance}%）`:`背包里暂无${esc(curBall.name)}，请点选其他有库存的球`}</strong>
      <small>${hasSelectedBall?'👆 按住精灵球向上划动抛出，或直接点右侧发射按钮！':`基础 ${leg.rates[curBall.id]}%`}</small>
     </div>
     <button type="button" class="primary enc-throw-btn" data-enc-action="throw" ${hasSelectedBall&&canWrite()?'':'disabled'}>向上抛球收服 ↗</button>
    </div>
   </div>`}`;
 }else if(encState.phase==='throwing'){
  controlsHtml=`<div class="enc-status-banner"><p id="encLiveStatus">精灵球飞出去了……屏住呼吸！</p></div>`;
 }else if(encState.phase==='caught'){
  controlsHtml=`<div class="enc-outcome-box is-caught">
   <h3>🎉 咔哒✦ 收服成功！${esc(leg.form.name)}成为你的伙伴啦！</h3>
   <p>${esc(leg.form.name)}已经正式降落到「${esc(realm.short)}」圣坛上，这座秘境岛也永久开放为你的新分基地啦！</p>
   <div class="enc-outcome-actions">
    <button type="button" class="primary" data-enc-action="view-on-realm">🗺️ 去秘境地图看${esc(leg.form.name)} ✧</button>
   </div>
  </div>`;
 }else if(encState.phase==='escaped'){
  const r=encState.lastResult||{shakes:1,next_bonus_bp:bonusBp};
  const nearMiss=r.shakes>=2?`好险！精灵球已经剧烈摇晃了 ${r.shakes} 下，就差最后一下！`:`砰！${leg.form.name}挣脱了精灵球，飞回秘境云层深处消失了！`;
  controlsHtml=`<div class="enc-outcome-box is-escaped">
   <h3>💨 ${esc(nearMiss)}</h3>
   <p>🔥 这次交手削弱了它的体力——下次挑战它的捕获率已永久累计提升 <strong>+${r.next_bonus_bp}%</strong>！</p>
   <div class="enc-outcome-actions">
    ${totalBalls>0?`<button type="button" class="primary" data-enc-action="retry-summon">🎺 背包还有 ${totalBalls} 颗球 · 再次召唤追击！</button>`:''}
    <button type="button" class="${totalBalls>0?'secondary':'primary'}" data-enc-action="go-workshop">⚡ 去精灵球工坊充能兑高级球</button>
   </div>
  </div>`;
 }

 encDialog.innerHTML=`<div class="enc-arena" data-phase="${encState.phase}">
  <div class="enc-stage" style="background-image:url('${esc(realm.img)}')">
   <div class="enc-stage-overlay"></div>
   <header class="enc-topbar">
    <div class="enc-title-badges">
     <span class="enc-realm-badge">${esc(realm.label)}</span>
     <span class="enc-tier-badge">${esc(leg.tier)} · ${esc(leg.tierLabel)}</span>
     ${bonusBp>0?`<span class="enc-pity-badge">🔥 削弱加成 +${bonusBp}%</span>`:''}
    </div>
    <button type="button" class="enc-close-btn" data-enc-action="close" ${encState.phase==='throwing'?'disabled':''} aria-label="离开秘境遭遇">✕</button>
   </header>
   <div class="enc-wild-anchor" id="encWildAnchor" ${encState.phase==='escaped'?'style="opacity:0;pointer-events:none"':''}>
    <div class="enc-wild-aura"></div>
    <div class="enc-wild-sprite" id="encWildSprite">${pokemonArt(leg.form)}</div>
    <span class="enc-wild-name">野生 ${esc(leg.form.name)}</span>
   </div>
   <div class="enc-capture-stage" id="encCaptureStage" hidden>
    <div class="enc-beam" id="encCaptureBeam"></div>
    <div class="enc-stage-ball" id="encStageBall">${pokeballSvg(curBall.id)}</div>
    <div class="enc-catch-stars" id="encCatchStars" aria-hidden="true"><span>★</span><span>✦</span><span>★</span></div>
   </div>
  </div>
  <div class="enc-controls">${controlsHtml}</div>
 </div>`;

 bindSwipeThrow();
}

function bindSwipeThrow(){
 const pad=encDialog?.querySelector('#encThrowPad');
 if(!pad||pad.dataset.hasBall!=='true')return;
 let startY=null,startX=null;
 pad.addEventListener('pointerdown',e=>{
  if(e.target.closest('button'))return;
  startY=e.clientY;startX=e.clientX;
 });
 pad.addEventListener('pointerup',e=>{
  if(startY===null)return;
  const dy=e.clientY-startY,dx=e.clientX-startX;
  startY=null;startX=null;
  if(dy<-32&&Math.abs(dy)>Math.abs(dx)*0.7){
   executeThrow();
  }
 });
}

const wait=ms=>new Promise(r=>setTimeout(r,ms));

async function executeThrow(){
 if(!encState||encState.phase!=='ready'||!canWrite())return;
 const f=snap();
 const inv=f?.pokeball_inventory||{};
 const ballId=encState.selectedBall;
 if((inv[ballId]||0)<1){
  showToast('这颗精灵球已经用完啦，请换一种精灵球或去工坊合成！');
  return;
 }
 stopQuizTimer();
 const stickerId=encState.stickerId;
 const quizWon=!!encState.quiz?.won;
 encState.phase='throwing';
 renderEncounterDialog();

 const wild=encDialog.querySelector('#encWildAnchor');
 const capStage=encDialog.querySelector('#encCaptureStage');
 const stageBall=encDialog.querySelector('#encStageBall');
 const statusEl=encDialog.querySelector('#encLiveStatus');

 capStage.hidden=false;
 stageBall.classList.add('is-arc-flying');
 sfx.ballThrow();

 let result;
 try{
  const [rpcRes]=await Promise.all([
   cloud.throwPokeball(stickerId,ballId,quizWon),
   wait(520)
  ]);
  result=rpcRes;
 }catch(err){
  encState.phase='ready';
  renderEncounterDialog();
  showToast(err.message);
  return;
 }

 if(!encState||!encDialog.open)return;

 // Lid opens + red beam pulls wild Legendary inside!
 stageBall.classList.remove('is-arc-flying');
 stageBall.classList.add('is-absorbing');
 wild.classList.add('is-absorbed');
 if(statusEl)statusEl.textContent='红光打开！把神兽收进精灵球里了……';
 await wait(640);
 if(!encState||!encDialog.open)return;

 stageBall.classList.remove('is-absorbing');
 stageBall.classList.add('is-landed');
 await wait(260);

 // 1..3 dramatic shakes!
 const shakes=Math.max(1,Math.min(3,Number(result.shakes||1)));
 for(let i=1;i<=shakes;i++){
  if(!encState||!encDialog.open)return;
  if(statusEl)statusEl.textContent=`咚……（第 ${i} 下摇晃）`;
  stageBall.classList.remove('shake-left','shake-right');
  void stageBall.offsetWidth;
  stageBall.classList.add(i%2===1?'shake-left':'shake-right');
  sfx.ballShake(i);
  await wait(780);
 }

 if(!encState||!encDialog.open)return;
 encState.lastResult=result;

 if(result.caught){
  stageBall.classList.remove('shake-left','shake-right');
  stageBall.classList.add('is-locked-caught');
  encDialog.querySelector('#encCatchStars')?.classList.add('is-bursting');
  sfx.ballCatchSuccess();
  if(statusEl)statusEl.textContent='咔哒✦ 锁死成功！！';
  await wait(1150);
  if(!encState||!encDialog.open)return;
  encState.phase='caught';
  renderEncounterDialog();
 }else{
  stageBall.classList.add('is-broken-open');
  wild.classList.remove('is-absorbed');
  wild.classList.add('is-fleeing');
  sfx.ballBreakFree();
  if(statusEl)statusEl.textContent='砰！！挣脱了精灵球！';
  await wait(880);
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
 encDialog.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-enc-action]');
  if(!btn||btn.disabled||!encState)return;
  const act=btn.dataset.encAction;
  if(act==='close')closeEncounterDialog();
  else if(act==='replay-quiz')playWordVoice(encState.quiz.target.key);
  else if(act==='answer-quiz'){
   if(encState.quiz.answered)return;
   stopQuizTimer();
   encState.quiz.answered=true;
   encState.quiz.won=btn.dataset.key===encState.quiz.target.key;
   if(encState.quiz.won)sfx.mapHop('sun');
   renderEncounterDialog();
  }else if(act==='select-ball'){
   encState.selectedBall=btn.dataset.ball;
   renderEncounterDialog();
  }else if(act==='throw'){
   executeThrow();
  }else if(act==='retry-summon'){
   openLegendaryEncounter(encState.stickerId);
  }else if(act==='go-workshop'){
   closeEncounterDialog();
   workshopOpen=true;
   notifyWorkshopChange();
   setTimeout(()=>document.getElementById('pokemon-ball-workshop')?.scrollIntoView({behavior:'smooth',block:'center'}),60);
  }else if(act==='view-on-realm'){
   const leg=legendaryFor(encState.stickerId);
   const claimId=encState.lastResult?.claim_id;
   closeEncounterDialog();
   window.dispatchEvent(new CustomEvent('powerup:goto-realm',{detail:{realm:leg.realm,claimId,stickerId:leg.id}}));
  }
 });
}

// Delegated workshop & compass click listener
document.addEventListener('click',async event=>{
 const btn=event.target.closest('button[data-leg-action]');
 if(!btn||btn.disabled)return;
 const act=btn.dataset.legAction;
 const f=snap();

 try{
  if(act==='toggle-workshop'){
   workshopOpen=!workshopOpen;
   notifyWorkshopChange();
  }else if(act==='fuel-tab'){
   fuelTab=btn.dataset.tab||'new';
   notifyWorkshopChange();
  }else if(act==='toggle-new'){
   const k=btn.dataset.key;
   selectedNew=selectedNew.includes(k)?selectedNew.filter(x=>x!==k):[...selectedNew,k];
   notifyWorkshopChange();
  }else if(act==='pick-new-n'){
   const n=Number(btn.dataset.n||3);
   selectedNew=extractUnallocatedPool(f).slice(0,n).map(w=>w.key);
   notifyWorkshopChange();
  }else if(act==='clear-new'){
   selectedNew=[];
   notifyWorkshopChange();
  }else if(act==='rev-unit'){
   reviewUnitFilter=btn.dataset.unit||'all';
   notifyWorkshopChange();
  }else if(act==='toggle-rev'){
   const k=btn.dataset.key;
   selectedReview=selectedReview.includes(k)?selectedReview.filter(x=>x!==k):[...selectedReview,k];
   notifyWorkshopChange();
  }else if(act==='random-rev'){
   const n=Number(btn.dataset.n||6);
   const pool=extractReviewablePool(f);
   const shuffled=[...pool].sort(()=>Math.random()-0.5);
   selectedReview=shuffled.slice(0,Math.min(n,shuffled.length)).map(w=>w.key);
   notifyWorkshopChange();
  }else if(act==='clear-rev'){
   selectedReview=[];
   notifyWorkshopChange();
  }else if(act==='play-word'){
   playWordVoice(btn.dataset.key);
  }else if(act==='craft-ball'){
   const ball=pokeballById(btn.dataset.ball);
   craftingBusy=true;notifyWorkshopChange();
   try{
    await cloud.craftPokeball({craftBall:ball.id});
    sfx.mapHop('sun');
    showToast(`✨ 成功合成 1 颗${ball.name}！`);
   }finally{craftingBusy=false;notifyWorkshopChange();}
  }else if(act==='submit-new'||act==='submit-new-and-craft'){
   if(!selectedNew.length)return;
   const craftBall=act==='submit-new-and-craft'?btn.dataset.ball:null;
   const count=selectedNew.length;
   craftingBusy=true;notifyWorkshopChange();
   try{
    await cloud.craftPokeball({newWords:selectedNew,craftBall});
    selectedNew=[];
    sfx.mapHop('sun');
    showToast(craftBall?`✨ 核销 ${count} 个新词并成功合成 1 颗${pokeballById(craftBall).name}！`:`⚡ 成功充能 +${count*2} 点球果能量！`);
   }finally{craftingBusy=false;notifyWorkshopChange();}
  }else if(act==='submit-rev'||act==='submit-rev-and-craft'){
   if(!selectedReview.length)return;
   const craftBall=act==='submit-rev-and-craft'?btn.dataset.ball:null;
   const count=selectedReview.length;
   craftingBusy=true;notifyWorkshopChange();
   try{
    await cloud.craftPokeball({reviewWords:selectedReview,craftBall});
    selectedReview=[];
    sfx.mapHop('sun');
    showToast(craftBall?`✨ 复习通过 ${count} 词并成功合成 1 颗${pokeballById(craftBall).name}！`:`⚡ 家长已确认复习通过，充能 +${count} 点球果能量！`);
   }finally{craftingBusy=false;notifyWorkshopChange();}
  }else if(act==='goto-realm'){
   window.dispatchEvent(new CustomEvent('powerup:goto-realm',{detail:{realm:btn.dataset.realm}}));
  }else if(act==='summon'){
   openLegendaryEncounter(Number(btn.dataset.id));
  }
 }catch(err){
  showToast(err.message);
 }
});
