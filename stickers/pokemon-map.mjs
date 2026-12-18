import {
 starters,eevee,pikachu,evolutions,SECRET_REALMS,realmForKey,legendaryFor,
 isLegendaryUnlocked,isRealmUnlocked,isRealmConquered,pokemonArt,pokemonForm
} from './pokemon-catalog.mjs?v=6';
import {sfx} from './sticker-fx.mjs?v=3';

const cloud=window.PowerUpCloud;
const map=document.getElementById('pokemon-map');
const mapHome=document.getElementById('pokemonMapHome');
const mapDialog=document.getElementById('pokemonMapDialog');
const mapToggle=document.getElementById('pokemonMapToggle');
const viewToggle=document.getElementById('pokemonMapViewToggle');
const labelToggle=document.getElementById('pokemonMapLabelToggle');
const arrangeBtn=document.getElementById('pokemonMapArrange');
const realmBar=document.getElementById('pokemonMapRealms');
const biomeBar=document.getElementById('pokemonMapBiomes');
const viewport=document.getElementById('pokemonMapViewport');
const scene=map.querySelector('.pokemon-hero-scene');
const landscapeImg=scene.querySelector('.pokemon-landscape');
const altarOverlay=document.getElementById('pokemonRealmAltarOverlay');
const layer=document.getElementById('pokemonMapMarkers');
const preview=document.getElementById('pokemonHeroFriends');
const count=document.getElementById('pokemonMapCount');
const message=document.getElementById('pokemonMapMessage');
const dragHint=document.getElementById('pokemonMapDragHint');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const BIOMES=[
 {key:'forest',label:'🌿 森花谷',short:'森花谷',min:0,max:165,center:85},
 {key:'sea',label:'🌊 珊瑚海湾',short:'珊瑚海湾',min:165,max:340,center:250},
 {key:'ice',label:'❄️ 冰雪晶洞',short:'冰雪晶洞',min:340,max:485,center:412},
 {key:'volcano',label:'🔥 炽阳火山',short:'炽阳火山',min:485,max:665,center:575},
 {key:'sakura',label:'🌸 粉樱花林',short:'粉樱花林',min:665,max:825,center:745},
 {key:'star',label:'🌙 星月秘境',short:'星月秘境',min:825,max:1001,center:912}
];

const FORM_SPOTS={
 // 1. 森花谷 (0..165)
 leafeon:[44,808,'森花谷'],
 caterpie:[76,692,'森花谷'],metapod:[76,692,'森花谷'],butterfree:[76,692,'森花谷'],
 bulbasaur:[108,754,'森花谷'],ivysaur:[108,754,'森花谷'],venusaur:[108,754,'森花谷'],
 eevee:[138,824,'森花谷'],partner_eevee:[138,824,'森花谷'],eevee_gmax:[138,824,'森花谷'],
 pidgey:[152,688,'森花谷'],pidgeotto:[152,688,'森花谷'],pidgeot:[152,688,'森花谷'],
 // 2. 珊瑚海湾 (165..340)
 squirtle:[202,746,'珊瑚海湾'],wartortle:[202,746,'珊瑚海湾'],blastoise:[202,746,'珊瑚海湾'],
 slowpoke:[246,822,'珊瑚海湾'],slowbro:[246,822,'珊瑚海湾'],
 vaporeon:[286,784,'珊瑚海湾'],
 magikarp:[324,720,'珊瑚海湾'],gyarados:[324,720,'珊瑚海湾'],
 // 3. 冰雪晶洞与极光温泉岸 (340..485)
 dratini:[368,772,'冰雪晶洞'],dragonair:[368,772,'冰雪晶洞'],dragonite:[368,772,'冰雪晶洞'],
 glaceon:[420,748,'冰雪晶洞'],
 vulpix:[468,796,'冰雪晶洞'],ninetales:[468,796,'冰雪晶洞'],
 // 4. 炽阳火山与雷云金原 (485..665)
 charmander:[512,732,'炽阳火山'],charmeleon:[512,732,'炽阳火山'],charizard:[512,732,'炽阳火山'],
 flareon:[548,822,'炽阳火山'],
 pikachu:[582,748,'炽阳火山'],pikachu_cap:[582,748,'炽阳火山'],pikachu_gmax:[582,748,'炽阳火山'],
 growlithe:[612,824,'炽阳火山'],arcanine:[612,824,'炽阳火山'],
 jolteon:[626,684,'炽阳火山'],
 raichu:[652,750,'炽阳火山'],
 // 5. 粉樱花林 (665..825)
 ponyta:[684,816,'粉樱花林'],rapidash:[684,816,'粉樱花林'],
 espeon:[724,742,'粉樱花林'],
 pikachu_pop:[758,822,'粉樱花林'],
 sylveon:[788,736,'粉樱花林'],
 jigglypuff:[816,804,'粉樱花林'],wigglytuff:[816,804,'粉樱花林'],
 // 6. 星月秘境 (825..1000)
 clefairy:[868,748,'星月秘境'],clefable:[868,748,'星月秘境'],
 umbreon:[928,774,'星月秘境'],
 // Legendaries when visiting Main Continent
 snorlax:[126,784,'森花谷'],
 lapras:[268,742,'珊瑚海湾'],
 articuno:[418,688,'冰雪晶洞'],
 zapdos:[634,672,'炽阳火山'],
 moltres:[534,676,'炽阳火山'],
 mewtwo:[896,712,'星月秘境'],
 mew:[752,696,'粉樱花林']
};

const TONE_BIOME={
 leaf:'forest',trail:'forest',
 water:'sea',
 ice:'ice',
 fire:'volcano',sun:'volcano',
 ribbon:'sakura',dawn:'sakura',
 moon:'star'
};

function biomeForX(x){
 return BIOMES.find(b=>x>=b.min&&x<b.max)||BIOMES[0];
}

function defaultSpotFor(claim,form,taken=[]){
 const base=FORM_SPOTS[form?.id];
 const biomeKey=TONE_BIOME[form?.tone]||'forest';
 const biome=base?biomeForX(base[0]):(BIOMES.find(b=>b.key===biomeKey)||BIOMES[0]);
 let [x,y,habitat]=base?[base[0],base[1],base[2]]:[biome.center,760,biome.short];
 // Gently offset if another partner is already standing right on this spot (aspect-aware for 4.88:1 panorama)
 const offsets=[[0,0],[38,56],[-36,52],[40,-60],[-38,-56],[72,20],[-70,24],[26,82],[-28,-80]];
 for(const [dx,dy] of offsets){
  const cx=Math.max(biome.min+14,Math.min(Math.min(978,biome.max-14),x+dx));
  const cy=Math.max(585,Math.min(872,y+dy));
  if(taken.every(([tx,ty])=>Math.hypot(cx-tx,(cy-ty)/4.2)>=28)){
   x=cx;y=cy;break;
  }
 }
 return {x,y,habitat};
}

const playMoves=['hop','twirl','wiggle'];
const playLines={
 hop:'开心地原地跳了两下！',
 twirl:'转了个俏皮的小圈圈！',
 wiggle:'摇摇身子向你打招呼！'
};

const markers=new Map();
let familyId=null;
let activeMotion=null;
let announcement='';
let drag=null,panDrag=null,edgeRaf=null,saving=null,arranging=false,suppressClick=null,bypassInterceptOnce=false;
let greetedClaimId=null,greetTimer=null,playCounter=0;
let activeBiomeKey='forest',pillLock=null;
let activeMapZone='main';
const savedPositions=new Map();

function isMainZone(){return activeMapZone==='main';}
function locationNameForX(x){
 if(isMainZone())return biomeForX(x).short;
 return realmForKey(activeMapZone)?.short||'秘境岛';
}

export function defaultSpotOnZone(claim,targetZone,allClaims=[]){
 const others=allClaims
  .filter(c=>c.id!==claim.id&&(c.map_zone||'main')===targetZone&&c.map_x!=null&&c.map_y!=null)
  .map(c=>[c.map_x,c.map_y]);
 if(targetZone==='main'){
  return defaultSpotFor(claim,pokemonForm(claim),others);
 }
 const leg=legendaryFor(claim.sticker_id);
 if(leg&&leg.realm===targetZone){
  return {x:leg.perch[0],y:leg.perch[1],habitat:realmForKey(targetZone)?.short||'秘境岛'};
 }
 const islandSpots=[[260,710],[740,710],[390,765],[610,765],[500,805],[210,640],[790,640],[330,665],[670,665]];
 for(const [sx,sy] of islandSpots){
  if(others.every(([tx,ty])=>Math.hypot(sx-tx,sy-ty)>=75)){
   return {x:sx,y:sy,habitat:realmForKey(targetZone)?.short||'秘境岛'};
  }
 }
 return {x:500,y:740,habitat:realmForKey(targetZone)?.short||'秘境岛'};
}

function setText(element,text){
 if(element&&element.textContent!==text)element.textContent=text;
}

function clearGreet(){
 clearTimeout(greetTimer);
 greetTimer=null;
 if(greetedClaimId){
  const prev=markers.get(greetedClaimId);
  if(prev)delete prev.dataset.greeted;
  greetedClaimId=null;
 }
}

function markerContent(marker,form){
 marker.innerHTML=`<span class="pokemon-map-figure">${pokemonArt(form)}</span><span class="pokemon-map-name">${esc(form.name)}</span>`;
 marker.dataset.formId=form.id;
 marker.dataset.tone=form.tone||'leaf';
 marker.dataset.charm=form.charm||'paw';
 marker.setAttribute('aria-label','轻点互动或查看'+form.name);
}

function cancelMotion(){
 if(!activeMotion)return;
 const {marker,form,timer,revealTimer,stopAudio}=activeMotion;
 clearTimeout(timer);
 clearTimeout(revealTimer);
 if(typeof stopAudio==='function')stopAudio();
 delete marker.dataset.movement;
 markerContent(marker,form);
 activeMotion=null;
}

function place(marker,x,y){
 marker.style.setProperty('--map-x',x/10+'%');
 marker.style.setProperty('--map-y',y/10+'%');
 marker.dataset.posX=String(x);
 marker.dataset.posY=String(y);
}

function stopEdgeScroll(){
 if(edgeRaf){cancelAnimationFrame(edgeRaf);edgeRaf=null;}
}

function resetDrag(){
 stopEdgeScroll();
 if(!drag)return;
 const {marker,points}=drag;
 drag=null;
 delete marker.dataset.dragging;
 for(const id of points.keys())if(marker.hasPointerCapture(id))marker.releasePointerCapture(id);
}

function scrollTargetForPermille(permille){
 const maxScroll=Math.max(0,viewport.scrollWidth-viewport.clientWidth);
 if(maxScroll<=0)return 0;
 return Math.max(0,Math.min(maxScroll,(permille/1000)*scene.scrollWidth-viewport.clientWidth/2));
}

function scrollToPermille(permille,smooth=true){
 if(!isMainZone()||map.dataset.view==='overview')return 0;
 const maxScroll=Math.max(0,viewport.scrollWidth-viewport.clientWidth);
 if(maxScroll<=0)return 0;
 const target=scrollTargetForPermille(permille);
 viewport.scrollTo({left:target,behavior:smooth&&!reducedMotion.matches?'smooth':'auto'});
 return target;
}

function ensureMarkerVisible(marker,smooth=true){
 if(!marker||!isMainZone()||map.dataset.view==='overview')return;
 const posX=Number(marker.dataset.posX||85);
 const xPx=(posX/1000)*scene.scrollWidth;
 const leftEdge=viewport.scrollLeft+viewport.clientWidth*0.16;
 const rightEdge=viewport.scrollLeft+viewport.clientWidth*0.84;
 if(xPx<leftEdge||xPx>rightEdge){
  const b=biomeForX(posX);
  activeBiomeKey=b.key;
  const targetLeft=scrollToPermille(posX,smooth);
  pillLock={biomeKey:b.key,targetLeft,until:performance.now()+750};
  updateBiomeButtons();
 }
}

function revealActiveBiomePill(){
 const activePill=biomeBar.querySelector('.pokemon-biome-pill.is-active');
 if(!activePill||biomeBar.scrollWidth<=biomeBar.clientWidth+2)return;
 const target=Math.max(0,activePill.offsetLeft-biomeBar.clientWidth/2+activePill.offsetWidth/2);
 biomeBar.scrollTo({left:target,behavior:reducedMotion.matches?'auto':'smooth'});
}

function syncActiveBiomeFromScroll(){
 if(!isMainZone())return;
 if(map.dataset.view==='overview'){
  updateBiomeButtons();
  return;
 }
 if(pillLock){
  if(performance.now()<pillLock.until||Math.abs(viewport.scrollLeft-pillLock.targetLeft)<=10){
   if(activeBiomeKey!==pillLock.biomeKey){
    activeBiomeKey=pillLock.biomeKey;
    updateBiomeButtons();
   }
   return;
  }
  pillLock=null;
 }
 const maxScroll=Math.max(0,viewport.scrollWidth-viewport.clientWidth);
 const permille=maxScroll>0?Math.round((viewport.scrollLeft/maxScroll)*920+40):85;
 const found=biomeForX(permille).key;
 if(found!==activeBiomeKey){
  activeBiomeKey=found;
  updateBiomeButtons();
  revealActiveBiomePill();
 }
}

function updateBiomeButtons(){
 const counts=Object.fromEntries(BIOMES.map(b=>[b.key,0]));
 for(const m of markers.values()){
  const b=biomeForX(Number(m.dataset.posX||0));
  counts[b.key]=(counts[b.key]||0)+1;
 }
 const isOverview=map.dataset.view==='overview';
 biomeBar.innerHTML=BIOMES.map(b=>{
  const c=counts[b.key]||0;
  const active=!isOverview&&activeBiomeKey===b.key;
  return `<button type="button" class="pokemon-biome-pill ${active?'is-active':''}" data-biome="${b.key}" aria-pressed="${active}"><span>${b.label}</span>${c?`<small>${c}</small>`:''}</button>`;
 }).join('');
}

biomeBar.addEventListener('click',event=>{
 const pill=event.target.closest('[data-biome]');
 if(!pill)return;
 const biome=BIOMES.find(b=>b.key===pill.dataset.biome);
 if(!biome)return;
 activeBiomeKey=biome.key;
 if(map.dataset.view==='overview'){
  setViewMode('roam',false);
  requestAnimationFrame(()=>{
   const targetLeft=scrollToPermille(biome.center,true);
   pillLock={biomeKey:biome.key,targetLeft,until:performance.now()+750};
  });
 }else{
  const targetLeft=scrollToPermille(biome.center,true);
  pillLock={biomeKey:biome.key,targetLeft,until:performance.now()+750};
 }
 updateBiomeButtons();
 revealActiveBiomePill();
});

viewport.addEventListener('wheel',()=>{pillLock=null;},{passive:true});
viewport.addEventListener('touchmove',()=>{pillLock=null;},{passive:true});
viewport.addEventListener('scroll',syncActiveBiomeFromScroll,{passive:true});

function setViewMode(nextMode,scrollBack=true){
 const isOverview=nextMode==='overview';
 map.dataset.view=isOverview?'overview':'roam';
 viewToggle.setAttribute('aria-pressed',String(isOverview));
 setText(viewToggle,isOverview?'🚶 漫游放大':'🔍 全景总览');
 updateBiomeButtons();
 if(!isOverview&&scrollBack){
  const biome=BIOMES.find(b=>b.key===activeBiomeKey)||BIOMES[0];
  requestAnimationFrame(()=>scrollToPermille(biome.center,false));
 }
}

viewToggle.addEventListener('click',()=>{
 setViewMode(map.dataset.view==='overview'?'roam':'overview');
});

labelToggle.addEventListener('click',()=>{
 const show=map.dataset.labels!=='show';
 map.dataset.labels=show?'show':'auto';
 labelToggle.setAttribute('aria-pressed',String(show));
 setText(labelToggle,show?'🏷️ 收起名字':'🏷️ 显示名字');
});

function expandMap(){
 if(mapDialog.open)return;
 const prevPermille=scene.scrollWidth?Math.round((viewport.scrollLeft+viewport.clientWidth/2)/scene.scrollWidth*1000):85;
 mapHome.style.minHeight=mapHome.getBoundingClientRect().height+'px';
 mapDialog.append(map);
 mapToggle.setAttribute('aria-expanded','true');
 setText(mapToggle,'✕ 收起全屏');
 mapDialog.showModal();
 requestAnimationFrame(()=>scrollToPermille(prevPermille,false));
}

mapToggle.addEventListener('click',()=>{
 if(mapDialog.open)mapDialog.close();
 else expandMap();
});

mapDialog.addEventListener('close',()=>{
 const prevPermille=scene.scrollWidth?Math.round((viewport.scrollLeft+viewport.clientWidth/2)/scene.scrollWidth*1000):85;
 if(drag)applyScale(drag.marker,drag.initialScale);
 resetDrag();
 clearGreet();
 mapHome.append(map);
 mapHome.style.removeProperty('min-height');
 mapToggle.setAttribute('aria-expanded','false');
 setText(mapToggle,'⛶ 全屏地图');
 renderPokemonMap(cloud.state().snapshot);
 requestAnimationFrame(()=>scrollToPermille(prevPermille,false));
 mapToggle.focus({preventScroll:true});
});

function positionInMap(marker,clientX,clientY){
 const bounds=layer.getBoundingClientRect();
 const button=marker.getBoundingClientRect();
 function coordinate(pixel,length,padding){
  const inset=Math.min(length/2,padding);
  return Math.round(Math.min(length-inset,Math.max(inset,pixel))/length*1000);
 }
 return {
  x:coordinate(clientX-bounds.left,bounds.width,button.width/2+4),
  y:coordinate(clientY-bounds.top,bounds.height,button.height/2+6)
 };
}

function canMove(){
 const state=cloud.state();
 return state.status==='connected'&&!state.busy&&!saving&&!arranging;
}

async function savePosition(marker,position){
 const id=marker.dataset.claimId;
 const placement={id,family:familyId};
 saving=placement;
 const name=marker.querySelector('.pokemon-map-name').textContent;
 const destName=locationNameForX(position.x);
 announcement='正在保存'+name+'的位置…';
 setText(message,announcement);
 try{
  const result=await cloud.movePokemon(id,position.x,position.y);
  if(saving!==placement)return;
  savedPositions.set(id,result);
  announcement=`${name}住进${destName}啦！`;
 }catch{
  await cloud.refresh().catch(()=>{});
  if(saving!==placement)return;
  const latest=cloud.state().snapshot?.pokemon_claims?.find(claim=>claim.id===id);
  announcement=latest?.map_x===position.x&&latest?.map_y===position.y
   ?`${name}住进${destName}啦！`
   :'位置暂未保存，可以再拖一次。';
 }finally{
  if(saving===placement){
   saving=null;
   if(placement.family===familyId)renderPokemonMap(cloud.state().snapshot);
  }
 }
}

arrangeBtn.addEventListener('click',async()=>{
 if(!canMove()||!isMainZone())return;
 const records=(cloud.state().snapshot?.pokemon_claims||[]).filter(c=>(c.map_zone||'main')==='main');
 if(!records.length)return;
 arranging=true;
 arrangeBtn.disabled=true;
 clearGreet();
 sfx.mapHop('sun');
 const taken=[];
 const updates=[];
 for(const claim of records){
  const form=pokemonForm(claim);
  const spot=defaultSpotFor(claim,form,taken);
  taken.push([spot.x,spot.y]);
  const marker=markers.get(claim.id);
  if(marker)place(marker,spot.x,spot.y);
  if(claim.map_x!==spot.x||claim.map_y!==spot.y){
   updates.push({claim,x:spot.x,y:spot.y});
  }
 }
 updateBiomeButtons();
 announcement='正在按各自属性把伙伴安排到最适合的生态家园…';
 setText(message,announcement);
 try{
  for(const item of updates){
   const res=await cloud.movePokemon(item.claim.id,item.x,item.y);
   savedPositions.set(item.claim.id,res);
  }
  announcement='✨ 所有伙伴都住进各自喜欢的属性生态区啦！左右滑动去看看它们吧。';
 }catch{
  await cloud.refresh().catch(()=>{});
  announcement='部分伙伴位置正在同步，可再点一次完成归位。';
 }finally{
  arranging=false;
  arrangeBtn.disabled=false;
  renderPokemonMap(cloud.state().snapshot);
 }
});

const minScale=.75,maxScale=2.3;
function scaleKey(marker){return 'powerup-map-size:'+familyId+':'+marker.dataset.claimId}
function loadScale(marker){
 try{
  const stored=Number(localStorage.getItem(scaleKey(marker)));
  if(stored>=minScale&&stored<=maxScale)return stored;
 }catch{}
 return 1;
}
function applyScale(marker,scale){marker.style.setProperty('--map-scale',String(scale))}
function distance(points){
 const [a,b]=points.values();
 return Math.hypot(a.x-b.x,a.y-b.y);
}

function popCharmBubble(container,charmName){
 if(reducedMotion.matches||!container||!charmName)return;
 container.querySelector('.pokemon-map-charm')?.remove();
 const bubble=document.createElement('span');
 bubble.className='pokemon-map-charm';
 bubble.setAttribute('aria-hidden','true');
 bubble.innerHTML=`<img src="assets/pokemon/${esc(charmName)}.webp" width="56" height="56" alt="">`;
 container.append(bubble);
 setTimeout(()=>bubble.remove(),960);
}

function triggerPreviewHop(el){
 const name=el.dataset.name||'宝可梦',charm=el.dataset.charm||'paw',tone=el.dataset.tone||'leaf',zone=el.dataset.zone||'大世界';
 const fig=el.querySelector('.pokemon-map-figure')||el;
 sfx.mapHop(tone);
 if(!reducedMotion.matches){
  delete el.dataset.play;
  void el.offsetWidth;
  el.dataset.play=playMoves[(playCounter++)%playMoves.length];
  popCharmBubble(fig,charm);
  setTimeout(()=>{delete el.dataset.play;},820);
 }
 setText(message,`${name}在${zone}向你招手！连接家庭领养伙伴后，它们会真正住进这片大陆。`);
}

function pickMarkerAtPoint(clientX,clientY,fallback=null){
 if(!clientX&&!clientY)return fallback;
 for(const marker of markers.values()){
  const pill=marker.querySelector('.pokemon-map-name');
  if(!pill||getComputedStyle(pill).opacity==='0')continue;
  const r=pill.getBoundingClientRect();
  if(clientX>=r.left&&clientX<=r.right&&clientY>=r.top&&clientY<=r.bottom)return marker;
 }
 let best=null,bestDist=Infinity;
 for(const marker of markers.values()){
  const box=marker.getBoundingClientRect();
  if(clientX<box.left||clientX>box.right||clientY<box.top||clientY>box.bottom)continue;
  const fig=marker.querySelector('.pokemon-map-figure')?.getBoundingClientRect()||box;
  const d=Math.hypot(clientX-(fig.left+fig.width/2),clientY-(fig.top+fig.height/2));
  if(d<bestDist){bestDist=d;best=marker;}
 }
 return best||fallback;
}

function triggerMarkerPlay(marker){
 const claimId=marker.dataset.claimId;
 const stickerId=marker.dataset.id;
 const name=marker.querySelector('.pokemon-map-name')?.textContent||'伙伴';
 const charm=marker.dataset.charm||'paw';
 const tone=marker.dataset.tone||'leaf';
 const figure=marker.querySelector('.pokemon-map-figure');
 const locName=locationNameForX(Number(marker.dataset.posX||85));
 const move=playCounter%3===0?'hop':playMoves[playCounter%playMoves.length];
 playCounter++;

 clearGreet();
 greetedClaimId=claimId;
 marker.dataset.greeted='true';
 sfx.mapHop(tone);

 if(!reducedMotion.matches&&figure){
  clearTimeout(marker._playTimer);
  delete marker.dataset.play;
  void figure.offsetWidth;
  marker.dataset.play=move;
  popCharmBubble(figure,charm);
  marker._playTimer=setTimeout(()=>{delete marker.dataset.play;},800);
 }

 message.innerHTML=`<span>${esc(name)}在${esc(locName)}${playLines[move]}再轻点一次打开详情，或 </span><button type="button" class="pokemon-map-open-pill" data-pk="open" data-id="${esc(stickerId)}">查看${esc(name)}词卡 ↗</button>`;
 greetTimer=setTimeout(()=>{
  if(greetedClaimId===claimId){
   clearGreet();
   if(!activeMotion)setText(message,isMainZone()?'伙伴们正在六大生态区自由漫步 · 轻点伙伴打招呼，连点两次打开词卡。':`伙伴正在${locName}驻扎 · 轻点伙伴打招呼，连点两次可查看详情或切换驻扎地图。`);
  }
 },4800);
}

// Mouse drag-to-pan on empty ground for desktop convenience
viewport.addEventListener('pointerdown',event=>{
 if(!isMainZone()||event.pointerType!=='mouse'||event.button!==0||map.dataset.view==='overview')return;
 if(event.target.closest('.pokemon-map-marker, .pokemon-preview-friend'))return;
 panDrag={pointerId:event.pointerId,startX:event.clientX,startScroll:viewport.scrollLeft,moved:false};
 viewport.dataset.panning='true';
 viewport.setPointerCapture(event.pointerId);
});
viewport.addEventListener('pointermove',event=>{
 if(!panDrag||event.pointerId!==panDrag.pointerId)return;
 const dx=event.clientX-panDrag.startX;
 if(Math.abs(dx)>4){panDrag.moved=true;pillLock=null;}
 if(panDrag.moved)viewport.scrollLeft=panDrag.startScroll-dx;
});
function endPan(event){
 if(!panDrag||event.pointerId!==panDrag.pointerId)return;
 if(viewport.hasPointerCapture(event.pointerId))viewport.releasePointerCapture(event.pointerId);
 delete viewport.dataset.panning;
 panDrag=null;
}
viewport.addEventListener('pointerup',endPan);
viewport.addEventListener('pointercancel',endPan);

scene.addEventListener('click',event=>{
 const previewFriend=event.target.closest('.pokemon-preview-friend');
 if(previewFriend){
  triggerPreviewHop(previewFriend);
 }
});

function startEdgeScrollLoop(){
 if(edgeRaf)return;
 const step=()=>{
  if(!drag||drag.pinched||map.dataset.view==='overview'){edgeRaf=null;return;}
  const rect=viewport.getBoundingClientRect();
  const edge=54;
  let delta=0;
  if(drag.lastClientX<rect.left+edge)delta=-Math.ceil((rect.left+edge-drag.lastClientX)/5);
  else if(drag.lastClientX>rect.right-edge)delta=Math.ceil((drag.lastClientX-(rect.right-edge))/5);
  if(delta!==0){
   const before=viewport.scrollLeft;
   viewport.scrollLeft+=delta;
   if(viewport.scrollLeft!==before){
    drag.position=positionInMap(drag.marker,drag.lastClientX-drag.offsetX,drag.lastClientY-drag.offsetY);
    place(drag.marker,drag.position.x,drag.position.y);
   }
  }
  edgeRaf=requestAnimationFrame(step);
 };
 edgeRaf=requestAnimationFrame(step);
}

scene.addEventListener('pointerdown',event=>{
 const rawMarker=event.target.closest('.pokemon-map-marker');
 const marker=rawMarker?pickMarkerAtPoint(event.clientX,event.clientY,rawMarker):null;
 const point={x:event.clientX,y:event.clientY};
 if(drag){
  if(event.pointerType!=='touch'||drag.type!=='touch'||drag.points.size!==1||drag.pinched)return;
  stopEdgeScroll();
  drag.points.set(event.pointerId,point);
  drag.marker.setPointerCapture(event.pointerId);
  drag.span=Math.max(1,distance(drag.points));
  drag.pinched=true;
  drag.marker.dataset.dragging='true';
  suppressClick=drag.marker;
  return;
 }
 if(!marker||!event.isPrimary||event.button!==0||!canMove())return;
 suppressClick=null;
 const box=marker.getBoundingClientRect();
 const scale=Number(marker.style.getPropertyValue('--map-scale'))||1;
 drag={
  marker,type:event.pointerType,points:new Map([[event.pointerId,point]]),start:point,
  lastClientX:point.x,lastClientY:point.y,
  offsetX:point.x-box.left-box.width/2,offsetY:point.y-box.top-box.height/2,
  position:null,scale,initialScale:scale
 };
 marker.setPointerCapture(event.pointerId);
});

layer.addEventListener('pointermove',event=>{
 if(!drag?.points.has(event.pointerId))return;
 const {marker,points}=drag;
 points.set(event.pointerId,{x:event.clientX,y:event.clientY});
 drag.lastClientX=event.clientX;
 drag.lastClientY=event.clientY;
 if(drag.pinched){
  if(points.size===2){
   drag.scale=Math.min(maxScale,Math.max(minScale,drag.initialScale*distance(points)/drag.span));
   applyScale(marker,drag.scale);
  }
  return;
 }
 if(!drag.position&&Math.hypot(event.clientX-drag.start.x,event.clientY-drag.start.y)<6)return;
 if(activeMotion?.marker===marker)cancelMotion();
 clearGreet();
 drag.position=positionInMap(marker,event.clientX-drag.offsetX,event.clientY-drag.offsetY);
 marker.dataset.dragging='true';
 place(marker,drag.position.x,drag.position.y);
 startEdgeScrollLoop();
});

layer.addEventListener('pointerup',event=>{
 if(!drag?.points.has(event.pointerId))return;
 drag.points.delete(event.pointerId);
 if(drag.points.size)return;
 const {marker,position,pinched,scale}=drag;
 resetDrag();
 if(pinched){
  try{localStorage.setItem(scaleKey(marker),String(scale))}catch{}
 }
 if(pinched||position)suppressClick=marker;
 if(position)savePosition(marker,position);
});

function cancelDrag(event){
 if(!drag?.points.has(event.pointerId))return;
 applyScale(drag.marker,drag.initialScale);
 resetDrag();
 renderPokemonMap(cloud.state().snapshot);
}
layer.addEventListener('pointercancel',cancelDrag);
layer.addEventListener('lostpointercapture',cancelDrag);

layer.addEventListener('click',event=>{
 if(bypassInterceptOnce){bypassInterceptOnce=false;return;}
 if(event.detail!==0&&suppressClick){
  suppressClick=null;
  event.preventDefault();
  event.stopPropagation();
  return;
 }
 if(activeMotion)return;
 const rawMarker=event.target.closest('.pokemon-map-marker');
 const marker=event.detail===0?rawMarker:pickMarkerAtPoint(event.clientX,event.clientY,rawMarker);
 if(!marker)return;
 if(greetedClaimId===marker.dataset.claimId){
  clearGreet();
  if(marker!==rawMarker){
   event.preventDefault();
   event.stopPropagation();
   bypassInterceptOnce=true;
   marker.click();
  }
  return;
 }
 event.preventDefault();
 event.stopPropagation();
 triggerMarkerPlay(marker);
},true);

const directions={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-18],ArrowDown:[0,18]};
layer.addEventListener('keydown',event=>{
 const marker=event.target.closest('.pokemon-map-marker');
 const direction=directions[event.key];
 if(!marker||!direction)return;
 event.preventDefault();
 if(event.repeat||!canMove()||drag)return;
 const box=marker.getBoundingClientRect();
 const position=positionInMap(marker,box.left+box.width/2+direction[0],box.top+box.height/2+direction[1]);
 place(marker,position.x,position.y);
 ensureMarkerVisible(marker,true);
 savePosition(marker,position);
});

function renderRealmTabs(snapshot,allRecords){
 if(!realmBar)return;
 if(!snapshot){
  realmBar.innerHTML=`<button type="button" class="pokemon-realm-pill is-active" data-realm="main" aria-pressed="true">🌍 主世界六大洲</button><span class="pokemon-realm-guest-note">🔒 6 座远古神兽秘境岛（连接家庭并培养终极伙伴解锁门票）</span>`;
  return;
 }
 const mainCount=allRecords.filter(c=>(c.map_zone||'main')==='main').length;
 const mainBtn=`<button type="button" class="pokemon-realm-pill ${activeMapZone==='main'?'is-active':''}" data-realm="main" aria-pressed="${activeMapZone==='main'}"><span>🌍 主世界六大洲</span>${mainCount?`<small>${mainCount}</small>`:''}</button>`;
 const realmBtns=SECRET_REALMS.map(r=>{
  const unlocked=isRealmUnlocked(r,allRecords);
  const conquered=isRealmConquered(r,allRecords);
  const active=activeMapZone===r.key;
  const cnt=allRecords.filter(c=>c.map_zone===r.key).length;
  if(!unlocked){
   const reqTag=r.reqBirds?`${r.minUlt}终极+${r.reqBirds}圣鸟`:`${r.minUlt}终极`;
   return `<button type="button" class="pokemon-realm-pill is-locked" data-realm="${r.key}" data-locked="true" aria-pressed="false"><span>🔒 ??? 秘境</span><small>${reqTag}</small></button>`;
  }
  if(!conquered){
   return `<button type="button" class="pokemon-realm-pill is-mystery ${active?'is-active':''}" data-realm="${r.key}" aria-pressed="${active}"><span>${r.label}</span><small>空岛可召唤</small></button>`;
  }
  return `<button type="button" class="pokemon-realm-pill is-conquered ${active?'is-active':''}" data-realm="${r.key}" aria-pressed="${active}"><span>${r.label}</span>${cnt?`<small>${cnt}</small>`:''}</button>`;
 }).join('');
 realmBar.innerHTML=mainBtn+realmBtns;
}

function renderRealmAltarOverlay(snapshot,allRecords){
 if(!altarOverlay)return;
 if(!snapshot||isMainZone()){
  altarOverlay.hidden=true;
  altarOverlay.replaceChildren();
  return;
 }
 const realm=realmForKey(activeMapZone);
 if(!realm){altarOverlay.hidden=true;return;}
 const conquered=isRealmConquered(realm,allRecords);
 const uncaughtUnlocked=realm.guardians.map(legendaryFor).filter(l=>l&&isLegendaryUnlocked(l,allRecords)&&!allRecords.some(c=>c.sticker_id===l.id));
 const uncaughtLocked=realm.guardians.map(legendaryFor).filter(l=>l&&!isLegendaryUnlocked(l,allRecords)&&!allRecords.some(c=>c.sticker_id===l.id));

 if(!conquered){
  altarOverlay.hidden=false;
  altarOverlay.className='pokemon-realm-altar-overlay is-empty-island';
  altarOverlay.innerHTML=`<div class="realm-altar-card">
   <span class="realm-altar-sparkles" aria-hidden="true">✦ ✧ ✦</span>
   <strong>空寂的${esc(realm.short)}</strong>
   <p>${esc(realm.trace)}</p>
   <div class="realm-altar-actions">
    ${uncaughtUnlocked.map(leg=>`<button type="button" class="primary" data-leg-action="summon" data-id="${leg.id}">🎺 携带精灵球 · 追踪${uncaughtUnlocked.length>1?esc(leg.clue.slice(0,4))+'气息':'神兽气息'}</button>`).join('')}
   </div>
  </div>`;
 }else if(uncaughtUnlocked.length||uncaughtLocked.length){
  altarOverlay.hidden=false;
  altarOverlay.className='pokemon-realm-altar-overlay is-corner-beacon';
  const nextLeg=uncaughtUnlocked[0];
  altarOverlay.innerHTML=nextLeg
   ?`<button type="button" class="realm-corner-btn" data-leg-action="summon" data-id="${nextLeg.id}">🎺 海湾深处浮现另一道稀有气息 · 点此召唤抓捕</button>`
   :`<span class="realm-corner-note">🔒 秘境深处第二道气息需 ${uncaughtLocked[0].reqUlt} 位终极形态伙伴解锁</span>`;
 }else{
  altarOverlay.hidden=true;
  altarOverlay.replaceChildren();
 }
}

realmBar?.addEventListener('click',event=>{
 const pill=event.target.closest('[data-realm]');
 if(!pill)return;
 const targetKey=pill.dataset.realm;
 const snap=cloud.state().snapshot;
 if(targetKey!=='main'){
  const r=realmForKey(targetKey);
  if(!r||!snap||!isRealmUnlocked(r,snap.pokemon_claims||[])){
   const reqMsg=r?.reqBirds
    ?`🔒 这座终极秘境仍被星云封锁——拥有 ${r?.minUlt||8} 位终极形态伙伴并收服 ${r?.reqBirds} 只三圣鸟后即可开启！`
    :`🔒 这片远古秘境仍被迷雾笼罩——拥有 ${r?.minUlt||1} 位终极进化/满级搭档伙伴即可拿到进场门票！`;
   announcement=reqMsg;
   setText(message,reqMsg);
   return;
  }
 }
 if(activeMapZone===targetKey)return;
 activeMapZone=targetKey;
 announcement='';
 clearGreet();
 resetDrag();
 cancelMotion();
 renderPokemonMap(snap);
});

window.addEventListener('powerup:goto-realm',async event=>{
 const targetZone=event.detail?.realm||'main';
 const snap=cloud.state().snapshot;
 if(targetZone!=='main'){
  const r=realmForKey(targetZone);
  if(!r||!snap||!isRealmUnlocked(r,snap.pokemon_claims||[]))return;
 }
 activeMapZone=targetZone;
 announcement='';
 renderPokemonMap(snap);
 if(!mapDialog.open)map.scrollIntoView({behavior:'smooth',block:'nearest'});
 if(event.detail?.claimId){
  const claim=(snap?.pokemon_claims||[]).find(c=>c.id===event.detail.claimId);
  if(claim)await showPokemonMapMoment(claim,null);
 }
});

export function renderPokemonMap(snapshot){
 const nextFamily=snapshot?.wallet.id||null;
 if(nextFamily!==familyId){
  familyId=nextFamily;
  activeMapZone='main';
  announcement='';
  clearGreet();
  resetDrag();
  saving=null;
  suppressClick=null;
  savedPositions.clear();
  cancelMotion();
  markers.clear();
  layer.replaceChildren();
 }
 const allRecords=snapshot?.pokemon_claims||[];
 if(!snapshot)activeMapZone='main';
 else if(!isMainZone()){
  const curRealm=realmForKey(activeMapZone);
  if(!curRealm||!isRealmUnlocked(curRealm,allRecords))activeMapZone='main';
 }

 map.dataset.zone=activeMapZone;
 const activeRealm=isMainZone()?null:realmForKey(activeMapZone);
 const targetSrc=isMainZone()?'assets/pokemon/panorama-world.webp':activeRealm.img;
 if(landscapeImg.getAttribute('src')!==targetSrc){
  landscapeImg.setAttribute('src',targetSrc);
  landscapeImg.setAttribute('width',isMainZone()?'3200':'1536');
  landscapeImg.setAttribute('height',isMainZone()?'656':'864');
 }

 biomeBar.hidden=!isMainZone();
 viewToggle.hidden=!isMainZone();
 renderRealmTabs(snapshot,allRecords);
 renderRealmAltarOverlay(snapshot,allRecords);

 const records=allRecords.filter(c=>(c.map_zone||'main')===activeMapZone);
 const visible=new Set(records.map(claim=>claim.id));
 for(const [id,marker] of markers){
  if(visible.has(id))continue;
  if(activeMotion?.marker===marker)cancelMotion();
  if(drag?.marker===marker)resetDrag();
  if(greetedClaimId===id)clearGreet();
  savedPositions.delete(id);
  marker.remove();
  markers.delete(id);
 }

 const taken=[];
 for(const claim of records){
  const form=pokemonForm(claim);
  let marker=markers.get(claim.id);
  if(!marker){
   marker=document.createElement('button');
   marker.type='button';
   marker.className='pokemon-map-marker';
   marker.dataset.pk='open';
   marker.dataset.id=String(claim.sticker_id);
   marker.dataset.claimId=claim.id;
   marker.style.setProperty('--breath-delay',`-${((claim.sticker_id*0.73)%3.4).toFixed(2)}s`);
   marker.style.setProperty('--breath-duration',`${(3.1+(claim.sticker_id%4)*0.32).toFixed(2)}s`);
   applyScale(marker,loadScale(marker));
   marker.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowUp ArrowDown');
   markers.set(claim.id,marker);
   layer.append(marker);
  }
  if(drag?.marker!==marker&&saving?.id!==claim.id&&!arranging){
   const saved=savedPositions.get(claim.id);
   const waiting=saved&&Number(snapshot.version)<Number(saved.version);
   if(saved&&!waiting)savedPositions.delete(claim.id);
   const position=waiting?saved:claim;
   if(position.map_x!=null&&position.map_y!=null&&(position.map_zone||'main')===activeMapZone){
    taken.push([position.map_x,position.map_y]);
    place(marker,position.map_x,position.map_y);
   }else{
    const spot=isMainZone()?defaultSpotFor(claim,form,taken):defaultSpotOnZone(claim,activeMapZone,records);
    taken.push([spot.x,spot.y]);
    place(marker,spot.x,spot.y);
   }
  }else{
   taken.push([Number(marker.dataset.posX||85),Number(marker.dataset.posY||750)]);
  }
  if(marker.dataset.formId!==form.id){
   if(activeMotion?.marker===marker)cancelMotion();
   markerContent(marker,form);
  }
 }

 dragHint.hidden=records.length===0;
 if(!dragHint.hidden){
  setText(dragHint,isMainZone()
   ?'💡 小提示：左右滑动地面漫游不同地形；按住伙伴可跨区搬家（支持双指缩放大小），也可点「✨ 按属性归位」。'
   :'💡 小提示：按住伙伴可在秘境岛上自由拖动站位（支持双指缩放）；连点伙伴两次可在词卡中将它派往主大陆或其他秘境岛！');
 }
 arrangeBtn.hidden=!snapshot||!isMainZone()||records.length===0;
 preview.hidden=!!snapshot;

 if(!snapshot&&!preview.firstElementChild){
  const ambassadors=[
   [starters[0].forms[0],92,745,'森花谷'],
   [starters[2].forms[0],246,760,'珊瑚海湾'],
   [evolutions.find(e=>e.id==='glaceon')||eevee,412,758,'冰雪晶洞'],
   [pikachu,575,755,'炽阳火山'],
   [evolutions.find(e=>e.id==='sylveon')||eevee,748,756,'粉樱花林'],
   [evolutions.find(e=>e.id==='umbreon')||eevee,904,765,'星月秘境']
  ];
  preview.innerHTML=ambassadors.map(([form,x,y,zone],idx)=>
   `<button type="button" class="pokemon-preview-friend" data-name="${esc(form.name)}" data-charm="${esc(form.charm)}" data-tone="${esc(form.tone)}" data-zone="${esc(zone)}" style="--map-x:${x/10}%;--map-y:${y/10}%;--breath-delay:-${(idx*0.75).toFixed(2)}s;--breath-duration:${(3.15+idx*0.22).toFixed(2)}s" aria-label="和${esc(zone)}的${esc(form.name)}打招呼"><span class="pokemon-map-figure">${pokemonArt(form)}</span><span class="pokemon-map-name">${esc(form.name)}</span></button>`
  ).join('');
 }

 if(isMainZone())updateBiomeButtons();
 setText(count,snapshot
  ?(isMainZone()?`主大陆 ${records.length} 位 · 全家共 ${allRecords.length} 位`:`${activeRealm?.short||'秘境岛'} · 驻扎 ${records.length} 位`)
  :'六大生态预览');

 if(!greetedClaimId){
  setText(message,announcement||(snapshot
   ?(isMainZone()
     ?(records.length?'伙伴们正在六大生态区自由漫步 · 轻点伙伴打招呼，连点两次打开词卡。':'领养第一位伙伴，它就会住进这片大世界！')
     :(records.length?`这里已被收服成为你的私人秘境分基地！可拖动伙伴布置岛屿，或在任意伙伴词卡中跨地图派驻。`:`这片秘境静悄悄的，还没有收服守护神兽——带好精灵球点击圣坛上方的按钮追踪召唤吧！`))
   :'左右滑动漫游森花、海湾、冰洞、火山、樱林与星夜；连接家庭后领养的伙伴会住进这里。'));
 }
}

export async function showPokemonMapMoment(claim,before=null){
 const claimZone=claim.map_zone||'main';
 if(claimZone!==activeMapZone){
  activeMapZone=claimZone;
  renderPokemonMap(cloud.state().snapshot);
 }
 const marker=markers.get(claim.id);
 if(!marker)return;
 clearGreet();
 cancelMotion();
 const form=pokemonForm(claim,false);
 if(claim.map_x==null){
  const others=[...markers.values()].filter(m=>m!==marker).map(m=>[Number(m.dataset.posX||0),Number(m.dataset.posY||0)]);
  const spot=isMainZone()?defaultSpotFor(claim,form,others):defaultSpotOnZone(claim,activeMapZone,cloud.state().snapshot?.pokemon_claims||[]);
  place(marker,spot.x,spot.y);
  if(isMainZone())updateBiomeButtons();
 }
 const habitat=locationNameForX(Number(marker.dataset.posX||85));
 const finished=!before?`${form.name}来到${habitat}啦！`
  :form.partner?`恭喜！${before.name}在${habitat}与你结成「${form.name}」亲密搭档啦！`
  :String(form.id).endsWith('_gmax')?`太棒了！${before.name}在${habitat}觉醒了「${form.name}」挚友纪念形态！`
  :`恭喜！${before.name}在${habitat}进化成${form.name}了！`;
 if(!mapDialog.open)map.scrollIntoView({block:'nearest'});
 if(map.dataset.view==='overview')setViewMode('roam',false);
 ensureMarkerVisible(marker,true);
 marker.focus({preventScroll:true});
 if(reducedMotion.matches){
  announcement=finished;
  setText(message,finished);
  return;
 }

 const motion={marker,form,timer:null,revealTimer:null,stopAudio:null};
 activeMotion=motion;
 const old=before?pokemonArt(before,'pokemon-map-before'):'';
 const flash=before?'<span class="pokemon-evolve-flash" aria-hidden="true"></span>':'';
 marker.querySelector('.pokemon-map-figure').innerHTML=old+pokemonArt(form,'pokemon-map-after')+flash;
 if(before)marker.querySelector('.pokemon-map-name').textContent='什么？'+before.name+'…';
 marker.dataset.movement='preparing';
 announcement=before?`什么？${before.name}的身体发出了耀眼的白光…`:finished;
 setText(message,announcement);
 const frames=[...marker.querySelectorAll('img')];
 frames.forEach(img=>img.loading='eager');
 await Promise.allSettled(frames.map(img=>img.decode()));
 if(activeMotion!==motion)return;
 marker.dataset.movement=before?'evolving':'arriving';
 if(before){
  motion.stopAudio=sfx.pokemonEvolveSequence();
  motion.revealTimer=setTimeout(()=>{
   if(activeMotion!==motion)return;
   const badge=marker.querySelector('.pokemon-map-name');
   if(badge)badge.textContent='✧ '+form.name;
   announcement=finished;
   setText(message,finished);
  },2180);
 }else{
  sfx.mapHop(form.tone);
 }
 motion.timer=setTimeout(()=>{
  if(activeMotion!==motion)return;
  cancelMotion();
  announcement=finished;
  setText(message,finished);
 },before?2860:920);
}
