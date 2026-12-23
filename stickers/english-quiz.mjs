// Pure-English & Visual Challenge Generator for Power Up Level 1:
// Replaces Chinese-translation multiple choice with 3 child-friendly immersion modes:
//   1. 'picture' : Listen to English audio -> Pick the matching course illustration (4 distinct pictures)
//   2. 'word'    : Listen to English audio -> Pick the matching English sight word (4 English word cards)
//   3. 'fill'    : Look at picture + Listen -> Tap the missing phonics letter(s) (e.g. b [__] k -> oo)
import {VOCABULARY,SHEETS} from '../words-data.mjs?v=10';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let clipSeq=0;

const VOWEL_DIGRAPHS=['oo','ee','ea','ai','ay','oa','ou','ow','ar','or','er','ir','ur'];
const CONS_DIGRAPHS=['ch','sh','th','ck','ng'];
const SINGLE_VOWELS=['a','e','i','o','u'];

export function hasAudio(w){
 return Boolean(w&&w.word&&w.wordAudio!==false);
}

export function hasDistinctPicture(w){
 return Boolean(w&&w.art&&w.art.kind!=='text');
}

export function visualSignature(w){
 const a=w?.art;
 if(!a||a.kind==='text')return '';
 if(a.kind==='image')return `img:${a.file}`;
 if(a.kind==='atlas')return `atl:${a.sheet}:${(a.rect||[]).join(',')}:${a.repeat||1}`;
 if(a.kind==='unit1')return `u1:${a.item?.sheet}:${a.item?.sprite}`;
 return '';
}

export function renderWordIllustration(w,extraClass=''){
 const a=w?.art;
 if(!a||a.kind==='text'){
  return `<div class="eq-art-box eq-art-text ${extraClass}"><b lang="en">${esc(w?.word||'')}</b></div>`;
 }
 if(a.kind==='image'){
  return `<div class="eq-art-box ${extraClass}"><img src="../${esc(a.file)}" alt="" loading="eager" decoding="async"></div>`;
 }
 if(a.kind==='atlas'){
  const s=SHEETS[a.sheet];
  if(!s)return `<div class="eq-art-box ${extraClass}"></div>`;
  const [x,y,width,height]=a.rect;
  const count=Math.min(2,a.repeat||1);
  const svgs=Array.from({length:count},()=>{
   const id=`eq-clip-${++clipSeq}`;
   return `<svg class="eq-atlas-svg" viewBox="${a.rect.join(' ')}" aria-hidden="true">
    <defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${width}" height="${height}"/></clipPath></defs>
    <image href="../${esc(s.base||'unit3/assets/')}${esc(s.file)}" width="${s.width}" height="${s.height}" clip-path="url(#${id})"/>
   </svg>`;
  }).join('');
  return `<div class="eq-art-box eq-art-atlas ${extraClass}">${svgs}</div>`;
 }
 // Unit 1 stationery / classroom / chair sprites
 const item=a.item||{};
 if(item.sheet==='chair'){
  return `<div class="eq-art-box ${extraClass}"><img src="../assets/chair.png" alt="" loading="eager" decoding="async"></div>`;
 }
 const rows=item.sheet==='classroom'?4:2;
 const atlasFile=item.sheet==='classroom'?'classroom-atlas.png':'stationery.png';
 const posX=(item.sprite%4)*100/3;
 const posY=Math.floor(item.sprite/4)*100/(rows-1);
 return `<div class="eq-art-box eq-art-u1 ${extraClass}"><span class="eq-u1-sprite" style="background-image:url('../assets/${atlasFile}');background-size:400% ${rows*100}%;background-position:${posX}% ${posY}%"></span></div>`;
}

export function buildPhonicsBlank(rawWord){
 const word=String(rawWord||'').trim();
 const lower=word.toLowerCase();

 // Locate the longest alphabetic segment (main content word in phrases like "play football" or "pencil case")
 const tokens=[];
 const re=/[a-zA-Z]+/g;
 let m;
 while((m=re.exec(word))!==null){
  tokens.push({text:m[0],lower:m[0].toLowerCase(),start:m.index,end:m.index+m[0].length});
 }
 if(!tokens.length)return null;
 const main=[...tokens].sort((a,b)=>b.text.length-a.text.length)[0];

 // 1. Try vowel digraph inside main token
 for(const dg of VOWEL_DIGRAPHS){
  const idx=main.lower.indexOf(dg);
  if(idx!==-1&&main.text.length>=3){
   const cutStart=main.start+idx;
   const answer=word.slice(cutStart,cutStart+2);
   const pool=VOWEL_DIGRAPHS.filter(x=>x!==dg&&!lower.includes(x));
   const distractors=shuffle(pool).slice(0,3);
   return formatBlankSpec(word,cutStart,2,answer,distractors);
  }
 }

 // 2. Try consonant digraph inside main token
 for(const dg of CONS_DIGRAPHS){
  const idx=main.lower.indexOf(dg);
  if(idx!==-1&&main.text.length>=3){
   const cutStart=main.start+idx;
   const answer=word.slice(cutStart,cutStart+2);
   const pool=CONS_DIGRAPHS.filter(x=>x!==dg);
   const distractors=shuffle(pool).slice(0,3);
   return formatBlankSpec(word,cutStart,2,answer,distractors);
  }
 }

 // 3. Pick a clean interior (or any) single vowel a/e/i/o/u in main token
 const vowelPositions=[];
 for(let i=0;i<main.lower.length;i++){
  if(SINGLE_VOWELS.includes(main.lower[i]))vowelPositions.push(i);
 }
 if(vowelPositions.length){
  // Prefer an interior vowel (not silent trailing 'e' if another vowel exists)
  const nonTrailingE=vowelPositions.filter(i=>!(i===main.lower.length-1&&main.lower[i]==='e'));
  const pickIdx=(nonTrailingE.length?nonTrailingE:vowelPositions)[0];
  const vChar=main.lower[pickIdx];
  const cutStart=main.start+pickIdx;
  const answer=word.slice(cutStart,cutStart+1);
  const distractors=shuffle(SINGLE_VOWELS.filter(v=>v!==vChar)).slice(0,3);
  return formatBlankSpec(word,cutStart,1,answer,distractors);
 }

 // 4. Fallback for words like "fly" / "sky" ('y' as vowel)
 const yIdx=main.lower.indexOf('y');
 if(yIdx!==-1){
  const cutStart=main.start+yIdx;
  const answer=word.slice(cutStart,cutStart+1);
  return formatBlankSpec(word,cutStart,1,answer,['i','e','a']);
 }
 return null;
}

function formatBlankSpec(word,cutStart,len,answer,distractors){
 const prefix=word.slice(0,cutStart);
 const suffix=word.slice(cutStart+len);
 const lowerAns=answer.toLowerCase();
 const opts=shuffle([
  lowerAns,
  ...distractors.map(d=>d.toLowerCase()).filter(d=>d!==lowerAns).slice(0,3)
 ]);
 return {
  prefix,
  suffix,
  blankLen:len,
  answer:lowerAns,
  displayAnswer:answer,
  options:opts
 };
}

function shuffle(arr){
 const a=[...arr];
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}

function candidatePool(snapshot,{needPicture=false,excludeKeys=new Set()}={}){
 const masteredKeys=new Set((snapshot?.progress||[]).filter(p=>p.mastered).map(p=>p.word_key));
 const filterFn=w=>hasAudio(w)&&!excludeKeys.has(w.key)&&(!needPicture||hasDistinctPicture(w));
 let pool=VOCABULARY.filter(w=>masteredKeys.has(w.key)&&filterFn(w));
 if(pool.length<6)pool=VOCABULARY.filter(filterFn);
 return pool;
}

export function buildEnglishQuestion(snapshot,{mode='picture',excludeKeys=new Set()}={}){
 const allAudio=VOCABULARY.filter(hasAudio);
 const allPic=allAudio.filter(hasDistinctPicture);

 if(mode==='picture'){
  const pool=candidatePool(snapshot,{needPicture:true,excludeKeys});
  const target=pool[Math.floor(Math.random()*pool.length)]||allPic[0];
  const usedSigs=new Set([visualSignature(target)]);
  const usedWords=new Set([target.word.toLowerCase()]);
  const distractors=[];
  for(const cand of shuffle(allPic)){
   const sig=visualSignature(cand);
   if(!sig||usedSigs.has(sig)||usedWords.has(cand.word.toLowerCase()))continue;
   usedSigs.add(sig);
   usedWords.add(cand.word.toLowerCase());
   distractors.push(cand);
   if(distractors.length>=3)break;
  }
  const options=shuffle([target,...distractors]).map(w=>({
   id:w.key,
   wordObj:w,
   isCorrect:w.key===target.key
  }));
  return {
   mode:'picture',
   promptEn:'Listen & tap the picture!',
   promptSub:'听英文发音，点选对应的图片',
   target,
   options,
   answered:false,
   chosenId:null,
   won:false,
   skipped:false
  };
 }

 if(mode==='fill'){
  const pool=candidatePool(snapshot,{needPicture:true,excludeKeys}).filter(w=>buildPhonicsBlank(w.word));
  const target=pool[Math.floor(Math.random()*pool.length)]||allPic.find(w=>buildPhonicsBlank(w.word));
  const blank=buildPhonicsBlank(target.word);
  const options=blank.options.map(letters=>({
   id:letters,
   letters,
   isCorrect:letters===blank.answer
  }));
  return {
   mode:'fill',
   promptEn:'Look, listen & fill the letters!',
   promptSub:'看图听发音，补全单词缺少的字母',
   target,
   blank,
   options,
   answered:false,
   chosenId:null,
   won:false,
   skipped:false
  };
 }

 // Default / 'word': Listen & pick the English sight word!
 const pool=candidatePool(snapshot,{needPicture:false,excludeKeys});
 const target=pool[Math.floor(Math.random()*pool.length)]||allAudio[0];
 const tWord=target.word.toLowerCase();
 const sameInitial=shuffle(allAudio.filter(w=>w.key!==target.key&&w.word.toLowerCase()!==tWord&&w.word[0].toLowerCase()===tWord[0]));
 const others=shuffle(allAudio.filter(w=>w.key!==target.key&&w.word.toLowerCase()!==tWord&&w.word[0].toLowerCase()!==tWord[0]));
 const distractors=[];
 const seenW=new Set([tWord]);
 for(const cand of [...sameInitial.slice(0,2),...others]){
  const lw=cand.word.toLowerCase();
  if(seenW.has(lw))continue;
  seenW.add(lw);
  distractors.push(cand);
  if(distractors.length>=3)break;
 }
 const options=shuffle([target,...distractors]).map(w=>({
  id:w.key,
  label:w.word,
  isCorrect:w.key===target.key
 }));
 return {
  mode:'word',
  promptEn:'Listen & tap the English word!',
  promptSub:'听英文发音，认出正确的英文词',
  target,
  options,
  answered:false,
  chosenId:null,
  won:false,
  skipped:false
 };
}

export function buildThreeRoundWarmup(snapshot){
 const used=new Set();
 const modes=['picture','word','fill'];
 return modes.map(mode=>{
  const q=buildEnglishQuestion(snapshot,{mode,excludeKeys:used});
  used.add(q.target.key);
  return q;
 });
}

export function renderBlankWordMarkup(blank,filled=null,won=false){
 const slotText=filled?esc(filled):'_'.repeat(blank.blankLen);
 const slotClass=filled?(won?'is-filled-right':'is-filled-wrong'):'is-blank';
 // Render clear word spacing for multi-word phrases
 const fmt=s=>esc(s).replace(/ /g,'&nbsp;&nbsp;');
 return `<span class="eq-fill-word" lang="en">${fmt(blank.prefix)}<em class="eq-fill-slot ${slotClass}">${slotText}</em>${fmt(blank.suffix)}</span>`;
}
