import {VOCABULARY,RETIRED_VOCABULARY} from '../words-data.mjs?v=10';

const byWord=new Map([...VOCABULARY,...RETIRED_VOCABULARY].map(w=>[w.key,w]));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let activeFamily=null;
let unitFilter='all';
const slotsByCount={
 2:{selectedKeys:[],manualMode:false},
 3:{selectedKeys:[],manualMode:false}
};

function normCount(count){return Number(count)===2?2:3;}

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

export function getPoolState(snapshot,count=3){
 const n=normCount(count);
 const fam=snapshot?.wallet?.id||null;
 if(fam!==activeFamily){
  activeFamily=fam;
  unitFilter='all';
  slotsByCount[2]={selectedKeys:[],manualMode:false};
  slotsByCount[3]={selectedKeys:[],manualMode:false};
 }
 const pool=extractUnallocatedPool(snapshot);
 const validSet=new Set(pool.map(w=>w.key));
 const slot=slotsByCount[n];
 slot.selectedKeys=slot.selectedKeys.filter(k=>validSet.has(k)).slice(0,n);

 const units=[...new Set(pool.map(w=>w.unit))];
 if(unitFilter!=='all'&&!units.includes(unitFilter))unitFilter='all';

 if(pool.length<n){
  slot.selectedKeys=[];
  slot.manualMode=false;
 }else if(!slot.manualMode&&slot.selectedKeys.length<n){
  for(const item of pool){
   if(slot.selectedKeys.length>=n)break;
   if(!slot.selectedKeys.includes(item.key))slot.selectedKeys.push(item.key);
  }
 }

 return {
  count:n,
  pool,
  selectedKeys:[...slot.selectedKeys],
  unitFilter,
  canRedeem:pool.length>=n,
  ready:pool.length>=n&&slot.selectedKeys.length===n,
  hasChoice:pool.length>n,
  redeemableTimes:Math.floor(pool.length/n),
  remainingForNext:pool.length<n?n-pool.length:n-(pool.length%n||n)
 };
}

export function poolSignature(snapshot){
 const s3=getPoolState(snapshot,3);
 const s2=getPoolState(snapshot,2);
 return JSON.stringify([s3.pool.map(w=>w.key),s3.selectedKeys,s2.selectedKeys,s3.unitFilter]);
}

function notifyPoolChange(){
 window.dispatchEvent(new CustomEvent('powerup:word-pool-change'));
}

export function togglePoolWord(key,snapshot,count=3){
 const n=normCount(count);
 const {pool}=getPoolState(snapshot,n);
 if(!pool.some(w=>w.key===key))return;
 const slot=slotsByCount[n];
 if(slot.selectedKeys.includes(key)){
  slot.selectedKeys=slot.selectedKeys.filter(k=>k!==key);
  slot.manualMode=true;
 }else if(slot.selectedKeys.length<n){
  slot.selectedKeys=[...slot.selectedKeys,key];
  if(slot.selectedKeys.length===n)slot.manualMode=false;
 }else{
  slot.selectedKeys=[...slot.selectedKeys.slice(1),key];
  slot.manualMode=false;
 }
 notifyPoolChange();
}

export function clearPoolSelection(snapshot,count=3){
 const n=normCount(count);
 getPoolState(snapshot,n);
 slotsByCount[n].selectedKeys=[];
 slotsByCount[n].manualMode=true;
 notifyPoolChange();
}

export function resetPoolDefault(snapshot,count=3){
 const n=normCount(count);
 const {pool}=getPoolState(snapshot,n);
 slotsByCount[n].selectedKeys=pool.slice(0,n).map(w=>w.key);
 slotsByCount[n].manualMode=false;
 notifyPoolChange();
}

export function setPoolUnitFilter(unit,snapshot){
 getPoolState(snapshot,3);
 unitFilter=unit||'all';
 notifyPoolChange();
}

export function renderWaitingWordsPreview(pool,count=3){
 const n=normCount(count);
 const slots=Array.from({length:n},(_,i)=>{
  const item=pool[i];
  if(item){
   return `<div class="word-pool-waiting-chip is-done"><b lang="en">${esc(item.word)}</b><span>✓ ${esc(item.zh)}</span></div>`;
  }
  return `<div class="word-pool-waiting-chip is-empty"><b>+ 待掌握</b><span>再学 1 个新词</span></div>`;
 });
 return `<div class="word-pool-waiting-row" style="--wp-wait-cols:${n}">${slots.join('')}</div>`;
}

export function renderWordPoolSelector(snapshot,{variant='star',inDialog=false,count=3}={}){
 const n=normCount(count);
 const st=getPoolState(snapshot,n);
 const {pool,selectedKeys:chosen,unitFilter:activeUnit,hasChoice}=st;
 if(pool.length<n)return renderWaitingWordsPreview(pool,n);

 const byKey=new Map(pool.map(w=>[w.key,w]));
 const unitCounts=new Map();
 for(const w of pool)unitCounts.set(w.unit,(unitCounts.get(w.unit)||0)+1);
 const sortedUnits=[...unitCounts.keys()].sort((a,b)=>Number(a)-Number(b)||String(a).localeCompare(String(b)));

 const visiblePool=activeUnit==='all'?pool:pool.filter(w=>w.unit===activeUnit);
 const orderBadges=['①','②','③'].slice(0,n);

 const chosenStrip=hasChoice?`<div class="word-pool-chosen-bar" aria-label="当前准备核销的${n}个单词">
  <span class="word-pool-chosen-label">本次核销 (${chosen.length}/${n})：</span>
  <div class="word-pool-chosen-pills">
   ${Array.from({length:n},(_,i)=>{
    const k=chosen[i],item=k?byKey.get(k):null;
    return item
     ?`<button type="button" class="word-pool-chosen-pill" data-pool-action="toggle" data-pool-count="${n}" data-pool-key="${esc(item.key)}" title="点击取消选择 ${esc(item.word)}"><em>${orderBadges[i]}</em><b lang="en">${esc(item.word)}</b><i aria-hidden="true">×</i></button>`
     :`<span class="word-pool-chosen-empty">待勾选第 ${i+1} 个词</span>`;
   }).join('')}
  </div>
 </div>`:'';

 const toolbar=hasChoice?`<div class="word-pool-toolbar">
  <div class="word-pool-units" role="group" aria-label="按单元筛选待核销单词">
   ${sortedUnits.length>1?`<button type="button" class="word-pool-unit-pill ${activeUnit==='all'?'is-active':''}" data-pool-action="unit" data-pool-count="${n}" data-pool-unit="all">全部 (${pool.length})</button>${sortedUnits.map(u=>`<button type="button" class="word-pool-unit-pill ${activeUnit===u?'is-active':''}" data-pool-action="unit" data-pool-count="${n}" data-pool-unit="${esc(u)}">${/^\d+$/.test(u)?`U${u}`:esc(u)} (${unitCounts.get(u)})</button>`).join('')}`:`<span class="word-pool-hint">共 ${pool.length} 个已掌握新词，点选任意 ${n} 个进行核销</span>`}
  </div>
  <div class="word-pool-quick">
   <button type="button" class="word-pool-quick-btn" data-pool-action="default" data-pool-count="${n}">最早${n}词</button>
   <button type="button" class="word-pool-quick-btn" data-pool-action="clear" data-pool-count="${n}" ${chosen.length?'':'disabled'}>清空重选</button>
  </div>
 </div>`:'';

 const cards=visiblePool.map(item=>{
  const idx=chosen.indexOf(item.key);
  const isSelected=idx!==-1;
  const unitTag=/^\d+$/.test(item.unit)?`U${item.unit}`:item.unit;
  return `<button type="button" class="word-pool-chip ${isSelected?'is-selected':''}" data-pool-action="toggle" data-pool-count="${n}" data-pool-key="${esc(item.key)}" aria-pressed="${isSelected}">
   <span class="word-pool-chip-top">
    <small class="word-pool-unit-tag">${esc(unitTag)}</small>
    <span class="word-pool-check">${isSelected?`${orderBadges[idx]} 已选`:hasChoice?'点此选':'✓ 已选'}</span>
   </span>
   <b lang="en">${esc(item.word)}</b>
   <span class="word-pool-zh">${esc(item.zh)}</span>
  </button>`;
 }).join('');

 return `<div class="word-pool-box variant-${esc(variant)} ${inDialog?'in-dialog':''} ${hasChoice?'is-selectable':'is-exact'}" style="--wp-exact-cols:${n}">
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
 const count=normCount(btn.dataset.poolCount);
 if(act==='toggle')togglePoolWord(btn.dataset.poolKey,snap,count);
 else if(act==='clear')clearPoolSelection(snap,count);
 else if(act==='default')resetPoolDefault(snap,count);
 else if(act==='unit')setPoolUnitFilter(btn.dataset.poolUnit,snap);
});
