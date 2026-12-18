import {VOCABULARY,RETIRED_VOCABULARY} from '../words-data.mjs?v=9';

const byWord=new Map([...VOCABULARY,...RETIRED_VOCABULARY].map(w=>[w.key,w]));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let activeFamily=null;
let selectedKeys=[];
let manualMode=false;
let unitFilter='all';

function unitOfKey(key,meta){
 if(meta?.unit)return String(meta.unit);
 const m=/^unit(\d+):/.exec(String(key||''));
 return m?m[1]:'其他';
}

export function extractUnallocatedPool(snapshot){
 if(!snapshot)return [];
 const raw=Array.isArray(snapshot.unallocated_words)
  ?snapshot.unallocated_words.map(x=>typeof x==='string'?x:x?.word_key).filter(Boolean)
  :(snapshot.pending_groups||[]).flatMap(g=>g.word_keys||[]);
 const seen=new Set();
 const list=[];
 for(const key of raw){
  if(seen.has(key))continue;
  seen.add(key);
  const w=byWord.get(key);
  list.push({
   key,
   word:w?.word||key.split(':').pop()||key,
   zh:w?.zh||'家长已确认',
   unit:unitOfKey(key,w)
  });
 }
 return list;
}

export function getPoolState(snapshot){
 const fam=snapshot?.wallet?.id||null;
 if(fam!==activeFamily){
  activeFamily=fam;
  selectedKeys=[];
  manualMode=false;
  unitFilter='all';
 }
 const pool=extractUnallocatedPool(snapshot);
 const validSet=new Set(pool.map(w=>w.key));
 selectedKeys=selectedKeys.filter(k=>validSet.has(k));

 const units=[...new Set(pool.map(w=>w.unit))];
 if(unitFilter!=='all'&&!units.includes(unitFilter))unitFilter='all';

 if(pool.length<3){
  selectedKeys=[];
  manualMode=false;
 }else if(!manualMode&&selectedKeys.length<3){
  for(const item of pool){
   if(selectedKeys.length>=3)break;
   if(!selectedKeys.includes(item.key))selectedKeys.push(item.key);
  }
 }

 return {
  pool,
  selectedKeys:[...selectedKeys],
  unitFilter,
  canRedeem:pool.length>=3,
  ready:pool.length>=3&&selectedKeys.length===3,
  hasChoice:pool.length>3,
  redeemableTimes:Math.floor(pool.length/3),
  remainingForNext:pool.length<3?3-pool.length:3-(pool.length%3||3)
 };
}

export function poolSignature(snapshot){
 const st=getPoolState(snapshot);
 return JSON.stringify([st.pool.map(w=>w.key),st.selectedKeys,st.unitFilter]);
}

function notifyPoolChange(){
 window.dispatchEvent(new CustomEvent('powerup:word-pool-change'));
}

export function togglePoolWord(key,snapshot){
 const {pool}=getPoolState(snapshot);
 if(!pool.some(w=>w.key===key))return;
 if(selectedKeys.includes(key)){
  selectedKeys=selectedKeys.filter(k=>k!==key);
  manualMode=true;
 }else if(selectedKeys.length<3){
  selectedKeys=[...selectedKeys,key];
  if(selectedKeys.length===3)manualMode=false;
 }else{
  // Smooth FIFO replacement when 3 words are already selected: no blocking error needed!
  selectedKeys=[...selectedKeys.slice(1),key];
  manualMode=false;
 }
 notifyPoolChange();
}

export function clearPoolSelection(snapshot){
 getPoolState(snapshot);
 selectedKeys=[];
 manualMode=true;
 notifyPoolChange();
}

export function resetPoolDefault(snapshot){
 const {pool}=getPoolState(snapshot);
 selectedKeys=pool.slice(0,3).map(w=>w.key);
 manualMode=false;
 notifyPoolChange();
}

export function setPoolUnitFilter(unit,snapshot){
 getPoolState(snapshot);
 unitFilter=unit||'all';
 notifyPoolChange();
}

export function renderWaitingWordsPreview(pool){
 const slots=[0,1,2].map(i=>{
  const item=pool[i];
  if(item){
   return `<div class="word-pool-waiting-chip is-done"><b lang="en">${esc(item.word)}</b><span>✓ ${esc(item.zh)}</span></div>`;
  }
  return `<div class="word-pool-waiting-chip is-empty"><b>+ 待掌握</b><span>再学 1 个新词</span></div>`;
 });
 return `<div class="word-pool-waiting-row">${slots.join('')}</div>`;
}

export function renderWordPoolSelector(snapshot,{variant='star',inDialog=false}={}){
 const st=getPoolState(snapshot);
 const {pool,selectedKeys:chosen,unitFilter:activeUnit,hasChoice}=st;
 if(pool.length<3)return renderWaitingWordsPreview(pool);

 const byKey=new Map(pool.map(w=>[w.key,w]));
 const unitCounts=new Map();
 for(const w of pool)unitCounts.set(w.unit,(unitCounts.get(w.unit)||0)+1);
 const sortedUnits=[...unitCounts.keys()].sort((a,b)=>Number(a)-Number(b)||String(a).localeCompare(String(b)));

 const visiblePool=activeUnit==='all'?pool:pool.filter(w=>w.unit===activeUnit);
 const orderBadges=['①','②','③'];

 const chosenStrip=hasChoice?`<div class="word-pool-chosen-bar" aria-label="当前准备核销的3个单词">
  <span class="word-pool-chosen-label">本次核销 (${chosen.length}/3)：</span>
  <div class="word-pool-chosen-pills">
   ${[0,1,2].map(i=>{
    const k=chosen[i],item=k?byKey.get(k):null;
    return item
     ?`<button type="button" class="word-pool-chosen-pill" data-pool-action="toggle" data-pool-key="${esc(item.key)}" title="点击取消选择 ${esc(item.word)}"><em>${orderBadges[i]}</em><b lang="en">${esc(item.word)}</b><i aria-hidden="true">×</i></button>`
     :`<span class="word-pool-chosen-empty">待勾选第 ${i+1} 个词</span>`;
   }).join('')}
  </div>
 </div>`:'';

 const toolbar=hasChoice?`<div class="word-pool-toolbar">
  <div class="word-pool-units" role="group" aria-label="按单元筛选待核销单词">
   ${sortedUnits.length>1?`<button type="button" class="word-pool-unit-pill ${activeUnit==='all'?'is-active':''}" data-pool-action="unit" data-pool-unit="all">全部 (${pool.length})</button>${sortedUnits.map(u=>`<button type="button" class="word-pool-unit-pill ${activeUnit===u?'is-active':''}" data-pool-action="unit" data-pool-unit="${esc(u)}">${/^\d+$/.test(u)?`U${u}`:esc(u)} (${unitCounts.get(u)})</button>`).join('')}`:`<span class="word-pool-hint">共 ${pool.length} 个已掌握新词，点选任意 3 个进行核销</span>`}
  </div>
  <div class="word-pool-quick">
   <button type="button" class="word-pool-quick-btn" data-pool-action="default">最早3词</button>
   <button type="button" class="word-pool-quick-btn" data-pool-action="clear" ${chosen.length?'':'disabled'}>清空重选</button>
  </div>
 </div>`:'';

 const cards=visiblePool.map(item=>{
  const idx=chosen.indexOf(item.key);
  const isSelected=idx!==-1;
  const unitTag=/^\d+$/.test(item.unit)?`U${item.unit}`:item.unit;
  return `<button type="button" class="word-pool-chip ${isSelected?'is-selected':''}" data-pool-action="toggle" data-pool-key="${esc(item.key)}" aria-pressed="${isSelected}">
   <span class="word-pool-chip-top">
    <small class="word-pool-unit-tag">${esc(unitTag)}</small>
    <span class="word-pool-check">${isSelected?`${orderBadges[idx]} 已选`:hasChoice?'点此选':'✓ 已选'}</span>
   </span>
   <b lang="en">${esc(item.word)}</b>
   <span class="word-pool-zh">${esc(item.zh)}</span>
  </button>`;
 }).join('');

 return `<div class="word-pool-box variant-${esc(variant)} ${inDialog?'in-dialog':''} ${hasChoice?'is-selectable':'is-exact'}">
  ${toolbar}
  ${chosenStrip}
  <div class="word-pool-grid">${cards}</div>
 </div>`;
}

// Single delegated listener for all word-pool controls across the stickers page
document.addEventListener('click',event=>{
 const btn=event.target.closest('button[data-pool-action]');
 if(!btn||btn.disabled)return;
 const snap=window.PowerUpCloud?.state()?.snapshot;
 if(!snap)return;
 const act=btn.dataset.poolAction;
 if(act==='toggle')togglePoolWord(btn.dataset.poolKey,snap);
 else if(act==='clear')clearPoolSelection(snap);
 else if(act==='default')resetPoolDefault(snap);
 else if(act==='unit')setPoolUnitFilter(btn.dataset.poolUnit,snap);
});
