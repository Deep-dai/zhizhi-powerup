import {VOCABULARY,RETIRED_VOCABULARY} from '../words-data.mjs?v=10';
import {loadVocabularyVoice} from '../vocabulary-voice.mjs?v=5';
import {
 POKEBALLS,pokeballById,pokeballSvg,realmForKey,legendaries,
 countUltimatePartners,countCaughtTrioBirds,isLegendaryUnlocked,pokemonArt
} from './pokemon-catalog.mjs?v=7';
import {extractUnallocatedPool} from './word-pool.mjs?v=3';
import {sfx} from './sticker-fx.mjs?v=4';
import {openLegendaryEncounter,setEncounterWorkshopNavigator} from './pokemon-encounter.mjs?v=3';

export {openLegendaryEncounter};

const cloud=window.PowerUpCloud;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byWord=new Map([...VOCABULARY,...RETIRED_VOCABULARY].map(w=>[w.key,w]));

let workshopOpen=false;
let fuelTab='new'; // 'new' | 'review'
let selectedNew=[];
let selectedReview=[];
let reviewUnitFilter='all';
let craftingBusy=false;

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

function notifyWorkshopChange(){
 window.dispatchEvent(new CustomEvent('powerup:legendary-ui-change'));
}

setEncounterWorkshopNavigator(()=>{
 workshopOpen=true;
 notifyWorkshopChange();
 setTimeout(()=>document.getElementById('pokemon-ball-workshop')?.scrollIntoView({behavior:'smooth',block:'center'}),60);
});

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
     <p class="workshop-sub">连接家庭账号后，可用新学单词（+2点/词）或复习已学旧词（+1点/词）合成四档精灵球，前往秘境投喂金莓果、瞄准缩圈收服传说神兽！</p>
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
    <div class="legendary-card-actions">
     <button type="button" class="secondary" data-pk="open" data-id="${leg.id}">📋 详情/派驻</button>
     <button type="button" class="primary" data-leg-action="practice" data-id="${leg.id}">🎯 重温捕捉</button>
    </div>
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
    <p class="eyebrow">终极进化解锁门票 · 投喂金莓果 + 缩圈弧线球收服 · 收服后秘境化作新分基地</p>
    <h2 id="legendaryCompassTitle">远古神兽秘境远征</h2>
   </div>
   <p>🏅 终极形态伙伴 ${ultCount} / 9 · 三圣鸟 ${birdCount} / 3 · 已收服 ${caughtCount} / ${legendaries.length}</p>
  </div>
  <div class="legendary-compass-grid">${cards}</div>
 </section>`;
}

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
  }else if(act==='practice'){
   openLegendaryEncounter(Number(btn.dataset.id),{practice:true});
  }
 }catch(err){
  showToast(err.message);
 }
});
