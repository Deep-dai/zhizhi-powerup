import {renderPokemonMap,showPokemonMapMoment,defaultSpotOnZone} from './pokemon-map.mjs?v=15';
import {eligibleStickers,stickerRewardState} from './sticker-rewards.mjs?v=3';
import {VOCABULARY,RETIRED_VOCABULARY} from '../words-data.mjs?v=10';
import {loadVocabularyVoice} from '../vocabulary-voice.mjs?v=5';
import {
 starters,aceTrios,classicDuos,pikachu,pikachuBranches,eevee,evolutions,
 SECRET_REALMS,realmForKey,legendaryFor,isLegendarySlot,isRealmConquered,
 TOTAL_REGULAR_SLOTS,TOTAL_POKEMON_SLOTS,lineFor,isEeveeSlot,isPikachuSlot,branchFor,isPartnerBranch,
 formsForClaim,canUltimateTrain,stageOf,pokemonForm,pokemonArt
} from './pokemon-catalog.mjs?v=7';
import {playPeelAndStickCeremony} from './sticker-fx.mjs?v=4';
import {getPoolState,poolSignature,renderWordPoolSelector} from './word-pool.mjs?v=3';
import {legendaryUiSignature,renderBallWorkshop,renderLegendaryCompass,openLegendaryEncounter} from './pokemon-legendary.mjs?v=6';

const cloud=window.PowerUpCloud;
const $=selector=>document.querySelector(selector);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byWord=new Map([...VOCABULARY,...RETIRED_VOCABULARY].map(w=>[w.key,w]));
const dialog=$('#pokemonDialog'),detail=$('#pokemonDetail'),voiceStatus=$('#pokemonVoice');
const snapshot=()=>cloud.state().snapshot;
const claims=()=>snapshot()?.pokemon_claims||[];
const getClaim=id=>claims().find(c=>c.sticker_id===id);

const eeveeClaimTarget=24,pikachuClaimTarget=33;
const newEevee='new-eevee',newPikachu='new-pikachu';
const pendingEevee=()=>claims().find(c=>isEeveeSlot(c.sticker_id)&&!c.eevee_form);
const pendingPikachu=()=>claims().find(c=>isPikachuSlot(c.sticker_id)&&!c.eevee_form);

const stage1Words=c=>[...(c?.word_keys||[]),...(c?.evo_word_keys||[])];
const finalWords=c=>[...(c?.word_keys||[]),...(c?.evo_word_keys||[]),...(c?.final_word_keys||[])];

const canWrite=()=>cloud.state().status==='connected'&&!cloud.state().busy;
const button=(action,text,disabled=false,attrs='')=>`<button type="button" class="primary" data-pk="${action}" ${disabled?'disabled':''} ${attrs}>${text}</button>`;

let opened=null,confirmation=null,detailSignature='',editionSignature='',lastFamily=snapshot()?.wallet.id;
let latestClaimId=null;
let voiceReady,audio=new Audio(),voiceToken=0,objectUrl;

function stageLabelsFor(forms,partner=false){
 if(partner)return ['初遇原版','亲密搭档','超极巨纪念'];
 return forms.length===3?['初遇','首次进化','终极进化']:['初遇','进化形态'];
}

function setEdition(){
 const pokemon=location.hash==='#pokemon'||location.hash.startsWith('#pokemon-');
 $('#starEdition').hidden=pokemon;
 $('#pokemonEdition').hidden=!pokemon;
 $('#editionStar').toggleAttribute('aria-current',!pokemon);
 $('#editionPokemon').toggleAttribute('aria-current',pokemon);
 (pokemon?$('#editionPokemon'):$('#editionStar')).setAttribute('aria-current','page');
 if(pokemon)render();
 else $('#pokemonMapDialog').close();
}

function words(keys){
 return `<div class="pokemon-words">${keys.map(key=>{
  const w=byWord.get(key);
  return `<div class="pokemon-word"><b lang="en">${esc(w?.word||key)}</b><span>${esc(w?.zh||'家长已确认')}</span>${w?`<button type="button" class="pokemon-listen" data-pk="listen" data-key="${esc(key)}" aria-label="点读 ${esc(w.word)}">♪</button>`:''}</div>`;
 }).join('')}</div>`;
}

function renderLinearCards(lines){
 return lines.map(s=>{
  const c=getClaim(s.id),maxStage=s.forms.length-1,stage=Math.min(stageOf(c),maxStage);
  const f=c?pokemonForm(c,true):s.forms[0];
  const isTrio=s.forms.length===3;
  const s1Len=stage1Words(c).length||5;
  const finLen=finalWords(c).length||8;
  const status=!c?'等待领养'
   :!c.upgraded_at
    ?(c.evo_word_keys?`进化复习 ${c.reviews.length} / ${s1Len}`:'待开启进化 (+2新词)')
   :isTrio
    ?(c.final_at?'终极进化完成':c.final_word_keys?`综合复习 ${c.final_reviews.length} / ${finLen}`:'可开启终极特训 (+3新词)')
    :'进化完成';
  return `<button type="button" class="pokemon-starter tone-${f.tone} ${c?'is-collected':'uncollected'}" data-pk="open" data-id="${s.id}">${pokemonArt(f)}<div class="pokemon-card-copy"><strong>${esc(f.name)}</strong>${c?'<span class="pokemon-owned-stamp">✓ 已收藏</span>':''}<span>${status}${c?.redeemed_entry_id?' · 已兑换':''}</span><ol class="pokemon-track">${s.forms.map((x,i)=>`<li class="${c&&i<=stage?'reached':''}">${esc(x.name)}</li>`).join('')}</ol></div></button>`;
 }).join('');
}

function renderBranchGrid(branches,records){
 return branches.map(f=>{
  const c=records.find(x=>x.eevee_form===f.id);
  const disp=c?pokemonForm(c,true):f;
  const finLen=finalWords(c).length||8;
  const sub=!c?(f.badge||'待收集')
   :c.final_at?(c.redeemed_entry_id?'👑 超极巨 · 已兑换':'👑 超极巨挚友达成')
   :c.final_word_keys?`挚友特训 ${c.final_reviews.length} / ${finLen}`
   :f.partner?(c.redeemed_entry_id?'✓ 亲密搭档 · 已兑换':'✓ 亲密搭档 · 可特训')
   :(c.redeemed_entry_id?'✓ 已兑换':'✓ 已收藏');
  return `<button type="button" class="pokemon-form tone-${disp.tone} ${c?'is-collected':'uncollected'}" data-pk="${c?'open':'preview'}" ${c?`data-id="${c.sticker_id}"`:`data-form="${f.id}"`}>${pokemonArt(disp)}${f.partner?'<span class="pokemon-partner-tag">♥ 不进化保留</span>':''}<strong>${esc(disp.name)}</strong><small>${esc(sub)}</small></button>`;
 }).join('');
}

function render(){
 const f=snapshot(),records=claims();
 const eeveeCount=records.filter(c=>isEeveeSlot(c.sticker_id)&&c.eevee_form).length;
 const pikachuCount=records.filter(c=>isPikachuSlot(c.sticker_id)&&c.eevee_form).length;
 const duosCount=classicDuos.filter(d=>getClaim(d.id)).length;
 const exchangeCount=eligibleStickers(f).length;
 const ps=getPoolState(f,3);
 const signature=JSON.stringify([records,poolSignature(f),legendaryUiSignature(f),f?.wallet.id,f?.wallet_enabled,exchangeCount,cloud.state().status,f?.first_count,latestClaimId]);
 if(signature!==editionSignature){
  editionSignature=signature;
  renderPokemonMap(f);
  renderOwned(records,f);
  const exchange=$('#pokemonExchange');
  exchange.hidden=f?.wallet_enabled!==true;
  if(!exchange.hidden){
   const progress=exchangeCount>=3?'可以选 3 张兑换':`还差 ${3-exchangeCount} 张已进化贴纸`;
   exchange.innerHTML=`<section class="pokemon-exchange"><div><h2>星光兑换站</h2><p>星光、常规宝可梦与秘境收服神兽均可混选，3 张换 5 枚枝枝币。</p><strong>${exchangeCount} 张可兑换 · ${progress}</strong></div><button type="button" class="primary" data-action="exchange">选贴纸去兑换</button></section>`;
  }
  const hasUnupgraded=records.some(c=>!isLegendarySlot(c.sticker_id)&&!c.upgraded_at&&!c.evo_word_keys);
  const pocket=!f?`<div class="pokemon-pocket"><div><strong>先看看伙伴的成长路线</strong><p>点开贴纸看看角色和培养方式。连接家庭后，可以用学过的词领养、进阶进化或兑球收服神兽。</p></div><button class="secondary" data-family-open>登录／连接家庭</button></div>`:
   ps.canRedeem?`<div class="pokemon-pocket is-pool-ready"><div class="pokemon-pocket-copy"><strong>${ps.hasChoice?`待核销词池已有 ${ps.pool.length} 个新词（可兑新伙伴 ${ps.redeemableTimes} 次）`:'你的 3 个新词准备好了'}</strong><p>${ps.hasChoice?'可在此自由点选任意 3 个词领养新伙伴，也可点开已有伙伴投入 2～3 个新词开启进化特训，或在下方「精灵球充能工坊」换球抓神兽！':'点一位新伙伴领养，或点开已有伙伴开启进化特训。'}</p></div>${renderWordPoolSelector(f,{variant:'pokemon',count:3})}</div>`:
   `<div class="pokemon-pocket ${ps.pool.length?'is-pool-partial':''}"><div class="pokemon-pocket-copy"><strong>${ps.pool.length===2&&hasUnupgraded?'待核销词池已有 2 个新词：已可直接点开初遇伙伴开启「+2词进化特训」！':`${ps.pool.length?`待核销词池已有 ${ps.pool.length} 个词，`:''}再掌握 ${ps.remainingForNext} 个新词即可领养新伙伴`}</strong><p>提示：初遇伙伴进化需额外 +2 新词（5词复习）；3 个新词或 6 个旧词复习可在下方「精灵球工坊」合成精灵球哦！</p>${ps.pool.length?renderWordPoolSelector(f,{variant:'pokemon',count:3}):''}</div><a class="secondary" href="../words.html?unit=all">去单词抽屉 →</a></div>`;
  const pgs=$('#pokemonPocket .word-pool-grid')?.scrollTop||0;
  $('#pokemonPocket').innerHTML=pocket;
  const npg=$('#pokemonPocket .word-pool-grid');
  if(npg)npg.scrollTop=pgs;

  const wgs=$('#pokemonBallWorkshop .word-pool-grid')?.scrollTop||0;
  $('#pokemonBallWorkshop').innerHTML=renderBallWorkshop(f);
  const nwg=$('#pokemonBallWorkshop .word-pool-grid');
  if(nwg)nwg.scrollTop=wgs;

  $('#pokemonLegendaryRealms').innerHTML=renderLegendaryCompass(f);

  $('#pokemonStarters').innerHTML=renderLinearCards(starters);
  $('#pokemonAceTrios').innerHTML=renderLinearCards(aceTrios);
  $('#pokemonClassicDuos').innerHTML=renderLinearCards(classicDuos);
  $('#duosCount').textContent=`已收集 ${duosCount} / ${classicDuos.length} · 领养 3 词 · 进化 +2 新词（5 词复习）`;

  $('#pikachuCount').textContent=`已收集 ${pikachuCount} / ${pikachuBranches.length} · 领养 3 词 · 进阶 +2 新词`;
  const pendPika=pendingPikachu(),pikaFull=pikachuCount===pikachuBranches.length;
  const pikaS1Len=stage1Words(pendPika).length||5;
  const pikaReadyToChoose=pendPika?.evo_word_keys&&pendPika.reviews.length===pikaS1Len;
  const pikaTitle=pikaFull?'皮卡丘特别企划集齐啦':pendPika?'正在陪皮卡丘培养默契':'领养一只新的皮卡丘';
  const pikaHint=pikaFull?'点开任一皮卡丘或雷丘，可切换地图造型或开启 +3 新词（8词）超极巨挚友特训。'
   :pendPika?(!pendPika.evo_word_keys?'初遇已领养！点开核销 2 个新词开启 5 词进化特训，完成后可选不进化搭档或进化雷丘。':pikaReadyToChoose?`${pikaS1Len} 个词全部复习完成！去选择不进化结成亲密搭档，或进化为雷丘。`:`进化特训复习进度 ${pendPika.reviews.length} / ${pikaS1Len} 个词`)
   :'支持「不进化单独保留」结成帽子/偶像搭档（还可继续 +3 新词开启超极巨特训），也可进化为雷丘，三个名额可同时拥有。';
  const pikaAction=pikaFull?'':pendPika
   ?button('open',!pendPika.evo_word_keys?'开启进化特训 (+2新词)':pikaReadyToChoose?'选择培养方向':'继续培养皮卡丘',false,`data-id="${pendPika.sticker_id}"`)
   :button('adopt-pikachu','领养新皮卡丘');
  $('#pokemonPikachu').innerHTML=`<div class="eevee-pending ${pendPika?'is-collected':'uncollected'}">${pokemonArt(pikachu)}<div><strong>${pikaTitle}</strong><p>${pikaHint}</p></div>${pikaAction}</div>`;
  $('#pokemonPikachuForms').innerHTML=renderBranchGrid(pikachuBranches,records);

  $('#eeveeCount').textContent=`已收集 ${eeveeCount} / ${evolutions.length} · 领养 3 词 · 进阶 +2 新词`;
  const pendEevee=pendingEevee(),eeveeFull=eeveeCount===evolutions.length;
  const eeveeS1Len=stage1Words(pendEevee).length||5;
  const eeveeReadyToChoose=pendEevee?.evo_word_keys&&pendEevee.reviews.length===eeveeS1Len;
  const eeveeTitle=eeveeFull?'伊布家族 9 位集齐啦':pendEevee?'正在陪伊布长大':'认识一只新的伊布';
  const eeveeHint=eeveeFull?'点开任一伙伴回顾学过的词；搭档伊布还可开启 +3 新词（8词）超极巨挚友特训。'
   :pendEevee?(!pendEevee.evo_word_keys?'初遇已领养！点开核销 2 个新词开启 5 词进化特训，完成后可选不进化保留搭档或八种属性进化。':eeveeReadyToChoose?`${eeveeS1Len} 个词复习完成！可选择「不进化 · 结成搭档伊布」保留原貌，或挑选八种属性进化。`:`进化特训复习进度 ${pendEevee.reviews.length} / ${eeveeS1Len} 个词`)
   :'用 3 个新词领养，再投入 2 个新词完成 5 词复习后，既可选择「不进化保留搭档伊布」（支持超极巨特训），也可进化为八种属性形态。';
  const eeveeAction=eeveeFull?'':pendEevee
   ?button('open',!pendEevee.evo_word_keys?'开启进化特训 (+2新词)':eeveeReadyToChoose?'选择培养方向':'继续培养伊布',false,`data-id="${pendEevee.sticker_id}"`)
   :button('adopt-eevee','领养新伊布');
  $('#pokemonEevee').innerHTML=`<div class="eevee-pending ${pendEevee?'is-collected':'uncollected'}">${pokemonArt(eevee)}<div><strong>${eeveeTitle}</strong><p>${eeveeHint}</p></div>${eeveeAction}</div>`;
  $('#pokemonForms').innerHTML=renderBranchGrid(evolutions,records);
 }
 if(opened!==null)renderDetail();
}

function renderOwned(records,f){
 const section=$('#pokemon-owned'),heroAction=$('#pokemonHeroAction');
 section.hidden=!f;
 heroAction.href=f?'#pokemon-owned':'#pokemon-collection';
 heroAction.textContent=f?`我的贴纸 · ${records.length} 张 ↓`:'去看宝可梦 ↓';
 if(!f){$('#pokemonOwnedCards').replaceChildren();return;}
 const regCnt=records.filter(c=>!isLegendarySlot(c.sticker_id)).length;
 const legCnt=records.filter(c=>isLegendarySlot(c.sticker_id)).length;
 $('#pokemonOwnedCount').textContent=`常规伙伴 ${regCnt} / ${TOTAL_REGULAR_SLOTS} · 秘境传说 ${legCnt} / ${TOTAL_POKEMON_SLOTS-TOTAL_REGULAR_SLOTS}`;
 $('#pokemonOwnedCards').innerHTML=records.length?`<div class="pokemon-owned-grid">${[...records].reverse().map(claim=>{
  const form=pokemonForm(claim,true),current=pokemonForm(claim,false),reward=stickerRewardState(claim);
  const isLeg=isLegendarySlot(claim.sticker_id);
  const status=f.wallet_enabled?({eligible:'可兑换枝枝币',redeemed:'已兑换',pending:'培养后可兑换'})[reward]:'已收入贴纸册';
  const stampLabel=isLeg?'🟣 秘境收服':claim.id===latestClaimId||!claim.upgraded_at?'✦ 初遇纪念':claim.final_at&&isPartnerBranch(claim)?'👑 挚友达成':'✓ 已收藏';
  return `<button type="button" class="pokemon-owned-card tone-${form.tone} ${claim.id===latestClaimId?'is-new':''}" data-pk="open" data-id="${claim.sticker_id}"><span class="pokemon-owned-stamp">${stampLabel}</span>${pokemonArt(form)}<strong>${esc(form.name)}</strong><small>${form.id!==current.id?'已达 '+esc(current.name)+' · ':''}${status}</small></button>`;
 }).join('')}</div>`:'<div class="pokemon-owned-empty">学会 3 个新词，领养的第一位伙伴会贴在这里。</div>';
}

function reviewList(keys,reviews,action){
 const parent=snapshot()?.member.role==='parent';
 return `<div class="word-review-list">${keys.map(key=>{
  const w=byWord.get(key),done=reviews.find(r=>r.word_key===key);
  return `<div class="word-review"><span><b lang="en">${esc(w?.word||key)}</b><small>${esc(w?.zh||'')}</small></span><button type="button" data-pk="${action}" data-key="${esc(key)}" class="${done?'reviewed':''}" ${done||!parent||!canWrite()?'disabled':''}>${done?'✓ 已通过':parent?'确认通过':'请家长确认'}</button></div>`;
 }).join('')}</div>`;
}

function previewLink(f){
 return `<a class="pokemon-dex" href="https://dex.pokemon.cn/play/pokedex/${String(f.dex).padStart(4,'0')}" target="_blank" rel="noopener noreferrer">在官方图鉴认识${esc(f.name)} ↗</a>`;
}

function renderGallery(forms,partner=false,title='成长路线'){
 if(!forms||forms.length<2)return '';
 const labels=stageLabelsFor(forms,partner);
 return `<section class="pokemon-evolution-gallery" aria-labelledby="pokemonRouteTitle">
  <h3 id="pokemonRouteTitle">${esc(title)}</h3>
  <ol style="grid-template-columns:repeat(${forms.length},minmax(0,1fr))">${forms.map((form,i)=>`<li>${pokemonArt(form)}<strong>${esc(i===0&&partner?'原版'+form.name:form.name)}</strong><small>${esc(labels[i]||'')}</small></li>`).join('')}</ol>
 </section>`;
}

function renderDetail(){
 const c=typeof opened==='number'?getClaim(opened):null;
 const leg=typeof opened==='number'?legendaryFor(opened):null;
 const line=typeof opened==='number'?lineFor(opened):null;
 const ps3=getPoolState(snapshot(),3);
 const ps2=getPoolState(snapshot(),2);
 const isNewEevee=opened===newEevee,isNewPika=opened===newPikachu;
 const pending=isNewEevee?pendingEevee():isNewPika?pendingPikachu():null;
 const preview=typeof opened==='string'&&!isNewEevee&&!isNewPika?branchFor(opened):null;

 const forms=preview
  ?(pikachuBranches.some(b=>b.id===preview.id)
    ?(preview.partner?[pikachu,preview,preview.gmax]:[pikachu,preview])
    :(preview.partner?[eevee,preview,preview.gmax]:[eevee,preview]))
  :c?formsForClaim(c)
  :leg?[leg.form]
  :line?line.forms
  :isNewPika?[pikachu]:[eevee];

 const partnerMode=preview?!!preview.partner:isPartnerBranch(c);
 const stage=c?Math.min(stageOf(c),forms.length-1):0;
 const f=preview||(c?pokemonForm(c,true):(forms[0]||eevee));
 const needsPool=!preview&&!leg&&(
  (!c&&!pending)
  ||(c&&!c.upgraded_at&&!c.evo_word_keys)
  ||(canUltimateTrain(c)&&stage===1&&!c?.final_word_keys)
 );

 const conqueredRealms=SECRET_REALMS.filter(r=>isRealmConquered(r,claims()));
 const signature=JSON.stringify([opened,c,c?.map_zone,conqueredRealms.map(r=>r.key),needsPool?poolSignature(snapshot()):'',confirmation,snapshot()?.member.role,snapshot()?.wallet_enabled,canWrite(),claims().map(x=>x.eevee_form)]);
 if(signature===detailSignature)return;
 detailSignature=signature;

 const labels=stageLabelsFor(forms,partnerMode);
 const eyebrow=leg?`🟣 秘境精灵球收服 · ${leg.tierLabel}`
  :preview?(preview.partner?'不进化亲密搭档预览':'进化形态预览')
  :c?(labels[stage]||'已收藏')
  :'新的伙伴';

 let markup=`<div class="pokemon-detail-heading"><p class="eyebrow">${esc(eyebrow)}</p><h2 id="pokemonDetailTitle">${esc(f.name)}</h2>${c?.redeemed_entry_id?'<small>✓ 已兑换</small>':''}</div>`;
 if(c&&c.word_keys?.length){
  markup+=`<section class="pokemon-word-section"><h3>初遇时学会的 3 个词</h3>${words(c.word_keys)}</section>${c.evo_word_keys?.length?`<section class="pokemon-word-section"><h3>进化特训新增的 2 个词</h3>${words(c.evo_word_keys)}</section>`:''}${c.final_word_keys?`<section class="pokemon-word-section"><h3>${partnerMode?'挚友特训新增的 3 个词':'终极培养新增的 3 个词'}</h3>${words(c.final_word_keys)}</section>`:''}`;
 }
 markup+=`<div class="pokemon-stage" id="pokemonStage">${pokemonArt(f)}</div>`;

 const s1Words=stage1Words(c);
 const finWords=finalWords(c);

 if(leg&&c){
  const nativeRealm=realmForKey(leg.realm);
  markup+=`<p class="pokemon-hint">✨ 在「${esc(nativeRealm?.short||'远古秘境')}」用精灵球成功收服的传说伙伴！已直接获得星光兑换站兑币资格，也可随时点击下方「🎯 重温五幕捕捉」通过英语听音闯关赢练习球重复体验抓捕乐趣（不消耗真球）！</p>`;
 }else if(preview){
  const isPikaBranch=pikachuBranches.some(b=>b.id===preview.id);
  const pend=isPikaBranch?pendingPikachu():pendingEevee();
  const collectedCount=claims().filter(x=>(isPikaBranch?isPikachuSlot(x.sticker_id):isEeveeSlot(x.sticker_id))&&x.eevee_form).length;
  const maxBranches=isPikaBranch?pikachuBranches.length:evolutions.length;
  markup+=`<p class="pokemon-hint">${preview.partner
   ?`领养一只${isPikaBranch?'皮卡丘':'伊布'}（3新词），再投入 2 个新词完成 5 词进化特训后，即可选择「不进化 · 结成${esc(preview.name)}」（直接获得兑币资格，还可再核销 3 新词开启 8 词挚友特训解锁${esc(preview.gmax.name)}，计入神兽秘境门票）！`
   :`领养一只${isPikaBranch?'皮卡丘':'伊布'}（3新词），再投入 2 个新词完成 5 词进化特训后，即可选择进化为${esc(preview.name)}（与不进化搭档占独立名额，可同时收藏）。`}</p>`;
  if(!snapshot()){
   markup+=`<div class="detail-actions"><button class="secondary" data-family-open>连接家庭后领养</button></div>`;
  }else if(pend){
   markup+=`<div class="detail-actions">${button('open',`去培养当前${isPikaBranch?'皮卡丘':'伊布'}`,false,`data-id="${pend.sticker_id}"`)}</div>`;
  }else if(collectedCount<maxBranches){
   markup+=`<div class="detail-actions">${button(isPikaBranch?'adopt-pikachu':'adopt-eevee',`去领养新${isPikaBranch?'皮卡丘':'伊布'}`)}</div>`;
  }
 }else if(!c){
  const maxBranches=isNewPika?pikachuBranches.length:evolutions.length;
  const collectedBranches=claims().filter(x=>(isNewPika?isPikachuSlot(x.sticker_id):isEeveeSlot(x.sticker_id))&&x.eevee_form).length;
  if(!snapshot())markup+=`<div class="detail-actions"><button class="secondary" data-family-open>连接家庭后领养</button></div>`;
  else if(pending){
   markup+=`<p class="pokemon-hint">先完成当前这只${isNewPika?'皮卡丘':'伊布'}的培养方向选择，再领养下一只。</p><div class="detail-actions">${button('open',`继续培养${isNewPika?'皮卡丘':'伊布'}`,false,`data-id="${pending.sticker_id}"`)}</div>`;
  }else if((isNewEevee||isNewPika)&&collectedBranches===maxBranches){
   markup+=`<p class="pokemon-hint">${isNewPika?'皮卡丘特别企划的 3 个方向已经全部集齐啦！':'伊布家族的 9 个方向已经全部集齐啦！'}</p>`;
  }else if(!ps3.canRedeem){
   markup+=`<p class="pokemon-hint">再攒够 ${ps3.remainingForNext} 个首次掌握的新词，就能领养这位伙伴。</p><a class="pokemon-dex" href="../words.html?unit=all">去单词抽屉 →</a>`;
  }else{
   markup+=allocation('claim',ps3,`领养${f.name}`,3);
  }
 }else if(!c.upgraded_at&&!c.evo_word_keys){
  const nextGoal=line&&forms[1]?`进化为 <strong>${esc(forms[1].name)}</strong>`:`完成进阶培养`;
  if(ps2.canRedeem){
   markup+=`<p class="pokemon-hint">🌱 想要让${esc(f.name)}${nextGoal}，需额外核销 <strong>2 个新学单词</strong>，再连同初遇的 3 个词一起通过 <strong>5 词进化复习</strong>！</p>`;
   markup+=allocation('evo_train',ps2,line&&forms[1]?`开启${forms[1].name}进化特训`:`开启${f.name}进化特训`,2);
  }else{
   markup+=`<p class="pokemon-hint">🌱 让${esc(f.name)}${nextGoal}需额外核销 <strong>2 个新词</strong>（再完成共 5 词进化复习）。还差 <strong>${ps2.remainingForNext}</strong> 个新词即可开启特训！</p>${renderWordPoolSelector(snapshot(),{variant:'pokemon',inDialog:true,count:2})}<a class="pokemon-dex" href="../words.html?unit=all">去单词抽屉学新词 →</a>`;
  }
 }else if(!c.upgraded_at&&(isEeveeSlot(c.sticker_id)||isPikachuSlot(c.sticker_id))&&c.reviews.length===s1Words.length){
  const options=isPikachuSlot(c.sticker_id)?pikachuBranches:evolutions;
  markup+=`<h3 class="pokemon-task-title">5 个词全部复习通过！选一个培养方向（支持不进化保留，或进化）</h3><div class="pokemon-directions">${options.map(option=>{
   const collected=claims().some(x=>x.eevee_form===option.id);
   return `<button type="button" class="pokemon-form tone-${option.tone}" data-pk="choose" data-form="${option.id}" ${collected||!canWrite()?'disabled':''} aria-pressed="${confirmation?.form===option.id}">${pokemonArt(option)}${option.partner?'<span class="pokemon-partner-tag">♥ 不进化保留</span>':''}<strong>${esc(option.name)}</strong><small>${collected?'已收藏':esc(option.badge||'')}</small></button>`;
  }).join('')}</div>`;
  if(confirmation?.form){
   const chosen=options.find(x=>x.id===confirmation.form);
   if(chosen){
    const confirmLabel=chosen.partner?`确认不进化 · 结成${chosen.name}`:`确认进化为${chosen.name}`;
    markup+=`<div class="detail-actions" style="margin-top:12px">${button('evolve',confirmLabel,!canWrite())}<button class="secondary" data-pk="cancel">再想一想</button></div>`;
   }
  }
 }else if(!c.upgraded_at){
  markup+=`<h3 class="pokemon-task-title">进化特训复习（初遇3词 + 进阶2词） · ${c.reviews.length} / ${s1Words.length}</h3>${reviewList(s1Words,c.reviews,'review')}`;
 }else if(canUltimateTrain(c)&&stage===1){
  const targetForm=forms[2];
  const expectedFinalTotal=s1Words.length+3;
  if(c.final_word_keys){
   markup+=`<h3 class="pokemon-task-title">${partnerMode?'👑 挚友特训':'终极进化'} · 综合大复习 ${c.final_reviews.length} / ${finWords.length}</h3><p class="pokemon-hint">之前绑定的 ${s1Words.length} 个词也要在这一轮与新增 3 个词一起再通过一次，可以分次完成。</p>${reviewList(finWords,c.final_reviews,'final_review')}`;
  }else if(ps3.canRedeem){
   if(partnerMode)markup+=`<p class="pokemon-hint">✓ 已结成亲密搭档（已获兑币资格）！因为选择不进化留在你身边，还可再核销 3 个新词开启「${expectedFinalTotal}词挚友特训」，解锁 <strong>${esc(targetForm.name)}</strong> 纪念造型（并计入神兽秘境门票）！</p>`;
   else markup+=`<p class="pokemon-hint">🔥 ${esc(f.name)}已做好冲刺终极形态的准备！再核销 <strong>3 个新词</strong>开启 <strong>${expectedFinalTotal} 词综合大复习</strong>，即可进化为 <strong>${esc(targetForm.name)}</strong>（并解锁神兽秘境终极门票）！</p>`;
   markup+=allocation('train',ps3,partnerMode?`开启${targetForm.name}挚友特训`:`开启${targetForm.name}的终极培养`,3);
  }else{
   markup+=`<p class="pokemon-hint">${partnerMode?`✓ 已结成亲密搭档（已获兑币资格）！再掌握 ${ps3.remainingForNext} 个新词，还可核销 3 词开启「${expectedFinalTotal}词挚友特训」解锁${esc(targetForm.name)}（计入神兽秘境门票）。`:`再掌握 ${ps3.remainingForNext} 个新词，即可核销 3 词开启 ${expectedFinalTotal} 词终极综合大复习。`}</p><a class="pokemon-dex" href="../words.html?unit=all">去单词抽屉 →</a>`;
  }
 }else{
  markup+=`<p class="pokemon-hint">${stage===2?(partnerMode?`👑 挚友特训圆满完成 · ${finWords.length} 个词均已复习通过（已计入神兽秘境终极门票）`:`终极进化完成 · ${finWords.length} 个词均已复习通过（已计入神兽秘境终极门票）`):`培养完成 · ${s1Words.length} 个词均已复习通过`}</p>`;
 }

 if(c?.upgraded_at&&forms.length>=2){
  markup+=`<div class="pokemon-cover"><span>地图与卡面展示造型</span>${forms.slice(0,stage+1).map((x,i)=>`<button type="button" class="secondary" data-pk="cover" data-stage="${i}" aria-pressed="${(c.cover_stage??stage)===i}" ${canWrite()?'':'disabled'}>${esc(i===0&&partnerMode?'原版'+x.name:x.name)}</button>`).join('')}</div>`;
 }
 if(c&&conqueredRealms.length>0){
  const curZone=c.map_zone||'main';
  markup+=`<div class="pokemon-cover pokemon-zone-switcher"><span>🧭 派驻地图</span><button type="button" class="secondary" data-pk="relocate" data-zone="main" aria-pressed="${curZone==='main'}" ${canWrite()?'':'disabled'}>🌍 主世界六大洲</button>${conqueredRealms.map(r=>`<button type="button" class="secondary" data-pk="relocate" data-zone="${esc(r.key)}" aria-pressed="${curZone===r.key}" ${canWrite()?'':'disabled'}>${r.label}</button>`).join('')}</div>`;
 }
 if(c?.upgraded_at){
  const reward=stickerRewardState(c);
  const mapBtn=leg
   ?`${button('practice-capture','🎯 重温五幕捕捉 ✧')}<button type="button" class="secondary" data-pk="greet-map">在地图查看它</button>`
   :button('replay',partnerMode?'在地图重播羁绊动画 ✧':'在地图重播进化 ✧');
  markup+=`<div class="detail-actions">${mapBtn}${snapshot()?.wallet_enabled&&reward==='eligible'?'<button type="button" class="secondary" data-action="exchange">去兑换枝枝币</button>':''}</div>`;
 }
 if(forms.length>=2){
  markup+=renderGallery(forms,partnerMode,partnerMode?'亲密搭档羁绊路线':'进化路线');
 }
 markup+=previewLink(f);

 const scroll=dialog.scrollTop,gs=detail.querySelector('.word-pool-grid')?.scrollTop||0;
 detail.innerHTML=markup;
 const ng=detail.querySelector('.word-pool-grid');
 if(ng)ng.scrollTop=gs;
 if(dialog.open)dialog.scrollTop=scroll;
}

function allocation(action,ps,targetText,count=3){
 const heading=ps.hasChoice?`自由勾选本次要核销的 ${count} 个单词`:`本次核销绑定的 ${count} 个单词`;
 const btnLabel=ps.ready?`确认核销这 ${count} 个词 · ${targetText}`:`请先选满 ${count} 个词（已选 ${ps.selectedKeys.length}/${count}）`;
 return `<section class="pokemon-word-section"><h3>${heading}</h3>${renderWordPoolSelector(snapshot(),{variant:'pokemon',inDialog:true,count})}<div class="detail-actions" style="margin-top:12px">${button('allocate',btnLabel,!canWrite()||!ps.ready,`data-allocation="${action}" data-count="${count}"`)}</div></section>`;
}

function open(id){
 opened=id;confirmation=null;detailSignature='';voiceStatus.textContent='';renderDetail();
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}

function stopVoice(){
 voiceToken++;audio.pause();audio.removeAttribute('src');
 if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
}

async function listen(key,inline){
 const w=byWord.get(key);
 if(!w)return;
 stopVoice();
 const token=voiceToken;
 if(inline)voiceStatus.textContent='准备朗读…';
 voiceReady??=loadVocabularyVoice();
 const voice=await voiceReady;
 if(token!==voiceToken)return;
 const source=voice(w,'word');
 if(!source)throw new Error('暂时找不到这个词的录音。');
 if(source instanceof Blob)objectUrl=URL.createObjectURL(source);
 audio.src=objectUrl||source;
 if(inline)voiceStatus.textContent='正在朗读 '+w.word;
 await audio.play();
 audio.onended=()=>{if(token===voiceToken&&inline)voiceStatus.textContent='听完了，试着说一遍。';};
}

async function returnToMap(claimId,before,family){
 const origin=opened;
 let claim=getClaim(claimId);
 if(!claim||before&&pokemonForm(claim,false).id===before.id){
  await cloud.refresh().catch(()=>{});
  claim=getClaim(claimId);
 }
 if(!claim||family!==snapshot()?.wallet.id||!dialog.open||opened!==origin||$('#pokemonEdition').hidden)return;
 if(before&&pokemonForm(claim,false).id===before.id)return;
 render();
 dialog.close();
 if(location.hash!=='#pokemon-map')history.pushState(history.state,'','#pokemon-map');
 await showPokemonMapMoment(claim,before);
}

dialog.addEventListener('close',()=>{
 opened=null;confirmation=null;detailSignature='';stopVoice();voiceStatus.textContent='';
});

document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-pk]');
 if(!b||b.disabled)return;
 const action=b.dataset.pk,c=typeof opened==='number'?getClaim(opened):null,before=c&&pokemonForm(c,false);
 try{
  if(action==='open')open(Number(b.dataset.id));
  else if(action==='adopt-eevee')open(newEevee);
  else if(action==='adopt-pikachu')open(newPikachu);
  else if(action==='preview')open(b.dataset.form);
  else if(action==='close')dialog.close();
  else if(action==='listen')await listen(b.dataset.key,dialog.open);
  else if(action==='cancel'){confirmation=null;renderDetail();}
  else if(action==='allocate'){
   const allocType=b.dataset.allocation;
   const reqCount=Number(b.dataset.count)===2?2:3;
   const ps=getPoolState(snapshot(),reqCount);
   if(!ps.ready)throw new Error(`请先选满 ${reqCount} 个待核销单词。`);
   const chosenKeys=[...ps.selectedKeys];
   confirmation=null;
   if(allocType==='claim'){
    const family=snapshot()?.wallet.id;
    const targetStickerId=opened===newEevee?eeveeClaimTarget:opened===newPikachu?pikachuClaimTarget:opened;
    const saved=await cloud.claimSticker(chosenKeys,targetStickerId);
    if(family===snapshot()?.wallet.id){
     latestClaimId=saved.id;
     const adoptedForm=pokemonForm(saved,false);
     const wordNames=(saved.word_keys||chosenKeys).map(k=>byWord.get(k)?.word||k.split(':').pop());
     render();
     dialog.close();
     await playPeelAndStickCeremony({
      artHtml:pokemonArt(adoptedForm),
      numberLabel:'NO.'+String(saved.sticker_id).padStart(2,'0'),
      name:adoptedForm.name,
      series:'宝可梦伙伴',
      color:'#6b9477',
      words:wordNames,
      getTargetElement:()=>document.querySelector(`#pokemon-owned [data-id="${saved.sticker_id}"]`),
      onLanded:()=>{}
     });
     const latestClaim=getClaim(saved.sticker_id)||saved;
     if(location.hash!=='#pokemon-map')history.pushState(history.state,'','#pokemon-map');
     await showPokemonMapMoment(latestClaim,null);
    }
   }else if(allocType==='evo_train'){
    await cloud.pokemonAction(c.id,'evo_train',chosenKeys);
   }else{
    await cloud.pokemonAction(c.id,'train',chosenKeys);
   }
  }else if(action==='review'||action==='final_review'){
   const family=snapshot()?.wallet.id;
   const result=action==='review'?await cloud.reviewSticker(c.id,b.dataset.key):await cloud.pokemonAction(c.id,action,null,b.dataset.key);
   if(result.newly_upgraded&&opened===c.sticker_id)await returnToMap(c.sticker_id,before,family);
  }else if(action==='choose'){confirmation={form:b.dataset.form};renderDetail();}
  else if(action==='evolve'){
   const selected=confirmation?.form;
   if(!selected)return;
   confirmation=null;
   const family=snapshot()?.wallet.id;
   const result=await cloud.pokemonAction(c.id,'evolve',null,selected);
   if(result.newly_upgraded&&opened===c.sticker_id)await returnToMap(c.sticker_id,before,family);
  }else if(action==='cover')await cloud.pokemonAction(c.id,'cover',null,b.dataset.stage);
  else if(action==='relocate'){
   if(!c)return;
   const targetZone=b.dataset.zone||'main';
   if((c.map_zone||'main')===targetZone){
    dialog.close();
    window.dispatchEvent(new CustomEvent('powerup:goto-realm',{detail:{realm:targetZone,claimId:c.id}}));
    return;
   }
   const spot=defaultSpotOnZone(c,targetZone,claims());
   await cloud.movePokemon(c.id,spot.x,spot.y,targetZone);
   dialog.close();
   window.dispatchEvent(new CustomEvent('powerup:goto-realm',{detail:{realm:targetZone,claimId:c.id}}));
  }else if(action==='practice-capture'){
   if(!c)return;
   dialog.close();
   openLegendaryEncounter(c.sticker_id,{practice:true});
  }else if(action==='greet-map'){
   if(!c)return;
   dialog.close();
   window.dispatchEvent(new CustomEvent('powerup:goto-realm',{detail:{realm:c.map_zone||'main',claimId:c.id}}));
  }else if(action==='replay'){
   const forms=formsForClaim(c),st=Math.min(stageOf(c),forms.length-1);
   const previous=forms[Math.max(0,st-1)];
   await returnToMap(c.sticker_id,previous,snapshot()?.wallet.id);
  }
 }catch(error){
  const toast=$('#toast');
  toast.textContent=error.message;toast.classList.add('visible');
  setTimeout(()=>toast.classList.remove('visible'),4200);
 }
});

cloud.onChange(state=>{
 const family=state.snapshot?.wallet.id;
 if(family!==lastFamily){lastFamily=family;latestClaimId=null;renderPokemonMap(state.snapshot);dialog.close();}
 if(!$('#pokemonEdition').hidden)render();
});
window.addEventListener('hashchange',setEdition);
window.addEventListener('powerup:word-pool-change',()=>{if(!$('#pokemonEdition').hidden)render();});
window.addEventListener('powerup:legendary-ui-change',()=>{if(!$('#pokemonEdition').hidden)render();});
setEdition();
