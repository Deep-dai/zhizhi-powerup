const form=(id,name,tone,dex,charm,extra={})=>({id,name,tone,dex,charm,...extra});

export const starters=[
 {id:21,forms:[form('bulbasaur','妙蛙种子','leaf',1,'seed'),form('ivysaur','妙蛙草','leaf',2,'bud'),form('venusaur','妙蛙花','leaf',3,'bloom')]},
 {id:22,forms:[form('charmander','小火龙','fire',4,'ember'),form('charmeleon','火恐龙','fire',5,'embers'),form('charizard','喷火龙','fire',6,'flame')]},
 {id:23,forms:[form('squirtle','杰尼龟','water',7,'drop'),form('wartortle','卡咪龟','water',8,'ripple'),form('blastoise','水箭龟','water',9,'fountain')]}
];

export const aceTrios=[
 {id:36,forms:[form('dratini','迷你龙','water',147,'drop'),form('dragonair','哈克龙','water',148,'ripple'),form('dragonite','快龙','sun',149,'sunrise')]},
 {id:37,forms:[form('pidgey','波波','trail',16,'leaves'),form('pidgeotto','比比鸟','trail',17,'leaves'),form('pidgeot','比雕','sun',18,'sunrise')]},
 {id:38,forms:[form('caterpie','绿毛虫','leaf',10,'seed'),form('metapod','铁甲蛹','leaf',11,'bud'),form('butterfree','巴大蝶','dawn',12,'bloom')]}
];

export const classicDuos=[
 {id:39,forms:[form('vulpix','六尾','fire',37,'ember'),form('ninetales','九尾','sun',38,'flame')]},
 {id:40,forms:[form('jigglypuff','胖丁','ribbon',39,'bow'),form('wigglytuff','胖可丁','ribbon',40,'bow')]},
 {id:41,forms:[form('clefairy','皮皮','moon',35,'moon'),form('clefable','皮可西','moon',36,'moon')]},
 {id:42,forms:[form('growlithe','卡蒂狗','fire',58,'embers'),form('arcanine','风速狗','fire',59,'flare')]},
 {id:43,forms:[form('ponyta','小火马','fire',77,'ember'),form('rapidash','烈焰马','sun',78,'flame')]},
 {id:44,forms:[form('slowpoke','呆呆兽','water',79,'drop'),form('slowbro','呆壳兽','water',80,'wave')]},
 {id:45,forms:[form('magikarp','鲤鱼王','water',129,'ripple'),form('gyarados','暴鲤龙','water',130,'fountain')]}
];

export const pikachu=form('pikachu','皮卡丘','sun',25,'bolt');
export const pikachuGmax=form('pikachu_gmax','超极巨皮卡丘','sun',25,'bolt');
export const pikachuBranches=[
 form('pikachu_cap','帽子搭档皮卡丘','sun',25,'bolt',{partner:true,badge:'不进化 · 亲密搭档',gmax:pikachuGmax}),
 form('pikachu_pop','星光偶像皮卡丘','ribbon',25,'bow',{partner:true,badge:'不进化 · 闪耀换装',gmax:pikachuGmax}),
 form('raichu','雷丘','sun',26,'bolt',{partner:false,badge:'雷之石进化'})
];

export const eevee=form('eevee','伊布','trail',133,'paw');
export const eeveeGmax=form('eevee_gmax','超极巨伊布','trail',133,'paw');
export const evolutions=[
 form('partner_eevee','搭档伊布','trail',133,'paw',{partner:true,badge:'不进化 · 亲密搭档',gmax:eeveeGmax}),
 form('vaporeon','水伊布','water',134,'wave',{badge:'水属性进化'}),
 form('jolteon','雷伊布','sun',135,'bolt',{badge:'电属性进化'}),
 form('flareon','火伊布','fire',136,'flare',{badge:'火属性进化'}),
 form('espeon','太阳伊布','dawn',196,'sunrise',{badge:'超能力进化'}),
 form('umbreon','月亮伊布','moon',197,'moon',{badge:'恶属性进化'}),
 form('leafeon','叶伊布','leaf',470,'leaves',{badge:'草属性进化'}),
 form('glaceon','冰伊布','ice',471,'snow',{badge:'冰属性进化'}),
 form('sylveon','仙子伊布','ribbon',700,'bow',{badge:'妖精系进化'})
];

export const QUIZ_AIM_BONUS=4;

export const POKEBALLS=[
 {id:'pokeball',name:'精灵球',cost:6,newWords:3,reviewWords:6,top:'#e64545',accent:'#ffffff',band:'#262930'},
 {id:'greatball',name:'超级球',cost:12,newWords:6,reviewWords:12,top:'#2f74e0',accent:'#ea4545',band:'#262930'},
 {id:'ultraball',name:'高级球',cost:20,newWords:10,reviewWords:20,top:'#31353f',accent:'#f2c230',band:'#1c1e24'},
 {id:'masterball',name:'大师球',cost:32,newWords:16,reviewWords:32,top:'#7e38d2',accent:'#ea52a6',band:'#262134'}
];
export const pokeballById=id=>POKEBALLS.find(b=>b.id===id)||POKEBALLS[0];

export function pokeballSvg(ballId='pokeball',extraClass=''){
 const b=pokeballById(ballId);
 const stripes=b.id==='greatball'
  ?'<path d="M22 30 L34 18 M78 30 L66 18" stroke="#ea4545" stroke-width="6.5" stroke-linecap="round"/>'
  :b.id==='ultraball'
  ?'<path d="M27 44 A23 23 0 0 1 73 44" fill="none" stroke="#f2c230" stroke-width="7" stroke-linecap="round"/>'
  :b.id==='masterball'
  ?'<circle cx="27" cy="27" r="8" fill="#ea52a6"/><circle cx="73" cy="27" r="8" fill="#ea52a6"/><path d="M42 29 L45 19 L50 26 L55 19 L58 29" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
  :'';
 return `<svg class="pball-svg pball-${b.id} ${extraClass}" viewBox="0 0 100 100" aria-hidden="true">
  <ellipse cx="50" cy="92" rx="28" ry="5" fill="#1a241e26"/>
  <g class="pball-bottom">
   <path d="M10 50 A40 40 0 0 0 90 50 Z" fill="#fcfbf7" stroke="${b.band}" stroke-width="4.5"/>
   <path d="M18 62 A36 36 0 0 0 82 62" fill="none" stroke="#e5e2da" stroke-width="3"/>
  </g>
  <g class="pball-top" style="transform-origin:12px 50px">
   <path d="M10 50 A40 40 0 0 1 90 50 Z" fill="${b.top}" stroke="${b.band}" stroke-width="4.5"/>
   ${stripes}
   <ellipse cx="36" cy="24" rx="11" ry="5.5" transform="rotate(-24 36 24)" fill="#ffffff55"/>
   <line x1="10" y1="50" x2="90" y2="50" stroke="${b.band}" stroke-width="7"/>
   <circle class="pball-latch" cx="50" cy="50" r="12" fill="#fff" stroke="${b.band}" stroke-width="4.5"/>
   <circle class="pball-core" cx="50" cy="50" r="6" fill="#f1efe8" stroke="#c8c4ba" stroke-width="1.5"/>
  </g>
 </svg>`;
}

export const SECRET_REALMS=[
 {
  key:'misty_cove',
  label:'🌿 迷雾果林海湾',
  short:'迷雾果林海湾',
  img:'assets/pokemon/realms/realm-1-misty-cove.webp',
  guardians:[46,47],
  minUlt:1,
  reqBirds:0,
  trace:'树果甜香与浮冰海浪泛起微光，似乎有温和的稀有伙伴曾在祭坛附近出没…'
 },
 {
  key:'articuno_ice',
  label:'❄️ 双子冰晶圣殿',
  short:'双子冰晶圣殿',
  img:'assets/pokemon/realms/realm-2-articuno-ice.webp',
  guardians:[48],
  minUlt:3,
  reqBirds:0,
  trace:'空寂的雪花圣坛上飘落着晶莹冰羽，携带精灵球追踪气息即可召唤冰之传说…'
 },
 {
  key:'zapdos_thunder',
  label:'⚡ 雷鸣云顶圣殿',
  short:'雷鸣云顶圣殿',
  img:'assets/pokemon/realms/realm-3-zapdos-thunder.webp',
  guardians:[49],
  minUlt:5,
  reqBirds:0,
  trace:'浮空日晷圣坛四周跃动着金色电弧，云海深处隐约回荡着威严的雷鸣振翅…'
 },
 {
  key:'moltres_lava',
  label:'🔥 烈焰熔岩山巅',
  short:'烈焰熔岩山巅',
  img:'assets/pokemon/realms/realm-4-moltres-lava.webp',
  guardians:[50],
  minUlt:7,
  reqBirds:0,
  trace:'山巅圣火盆燃着温暖不熄的金焰，天际晚霞间掠过一道璀璨火羽流光…'
 },
 {
  key:'mewtwo_crystal',
  label:'🔮 华蓝紫晶深渊',
  short:'华蓝紫晶深渊',
  img:'assets/pokemon/realms/realm-5-mewtwo-crystal.webp',
  guardians:[51],
  minUlt:8,
  reqBirds:2,
  trace:'星光束照亮空无一兽的悬浮石台，空气中涌动着深不可测的超能力涟漪…'
 },
 {
  key:'mew_eden',
  label:'✨ 初始彩虹树海',
  short:'初始彩虹树海',
  img:'assets/pokemon/realms/realm-6-mew-eden.webp',
  guardians:[52],
  minUlt:8,
  reqBirds:2,
  trace:'初始古树与彩虹瀑布旁飘浮着七彩泡泡，传说只有最真挚的伙伴之心才能遇见它…'
 }
];
export const realmForKey=key=>SECRET_REALMS.find(r=>r.key===key)||null;

export const legendaries=[
 {id:46,tier:'T1',tierLabel:'秘境奇遇兽',realm:'misty_cove',reqUlt:1,reqBirds:0,perch:[465,380],pityStep:5,rates:{pokeball:18,greatball:45,ultraball:78,masterball:100},clue:'沉睡在果林草甸深处的贪吃巨兽',form:form('snorlax','卡比兽','leaf',143,'leaves',{legendary:true})},
 {id:47,tier:'T1',tierLabel:'秘境奇遇兽',realm:'misty_cove',reqUlt:2,reqBirds:0,perch:[780,455],pityStep:5,rates:{pokeball:18,greatball:45,ultraball:78,masterball:100},clue:'穿梭在浮冰碧海间的温柔领航者',form:form('lapras','乘龙','ice',131,'wave',{legendary:true})},
 {id:48,tier:'T2',tierLabel:'关都三圣鸟',realm:'articuno_ice',reqUlt:3,reqBirds:0,perch:[500,335],pityStep:4,rates:{pokeball:10,greatball:30,ultraball:62,masterball:100},clue:'镇守双子冰晶岛、舞动极光的冰之圣鸟',form:form('articuno','急冻鸟','ice',144,'snow',{legendary:true})},
 {id:49,tier:'T2',tierLabel:'关都三圣鸟',realm:'zapdos_thunder',reqUlt:5,reqBirds:0,perch:[500,342],pityStep:4,rates:{pokeball:10,greatball:30,ultraball:62,masterball:100},clue:'君临浮空云顶殿、号令雷霆的电之圣鸟',form:form('zapdos','闪电鸟','sun',145,'bolt',{legendary:true})},
 {id:50,tier:'T2',tierLabel:'关都三圣鸟',realm:'moltres_lava',reqUlt:7,reqBirds:0,perch:[500,350],pityStep:4,rates:{pokeball:10,greatball:30,ultraball:62,masterball:100},clue:'栖息圣火熔岩峰、振翅唤醒春晖的火之圣鸟',form:form('moltres','火焰鸟','fire',146,'flame',{legendary:true})},
 {id:51,tier:'T3',tierLabel:'终极传说神兽',realm:'mewtwo_crystal',reqUlt:8,reqBirds:2,perch:[500,325],pityStep:3,rates:{pokeball:4,greatball:15,ultraball:35,masterball:100},clue:'潜居华蓝星核深渊的最强超能力传说',form:form('mewtwo','超梦','dawn',150,'moon',{legendary:true})},
 {id:52,tier:'T3',tierLabel:'幻之终极神兽',realm:'mew_eden',reqUlt:8,reqBirds:2,perch:[488,365],pityStep:3,rates:{pokeball:4,greatball:15,ultraball:35,masterball:100},clue:'在世界初始之树嬉戏的梦幻幻之宝可梦',form:form('mew','梦幻','ribbon',151,'bow',{legendary:true})}
];

export const TOTAL_REGULAR_SLOTS=25;
export const TOTAL_POKEMON_SLOTS=32;
export const linearLines=[...starters,...aceTrios,...classicDuos];
export const starterFor=id=>starters.find(s=>s.id===id);
export const lineFor=id=>linearLines.find(s=>s.id===id);
export const legendaryFor=id=>legendaries.find(l=>l.id===Number(id))||null;
export const isEeveeSlot=id=>id>=24&&id<=32;
export const isPikachuSlot=id=>id>=33&&id<=35;
export const isLegendarySlot=id=>id>=46&&id<=52;
export const branchFor=key=>[...evolutions,...pikachuBranches].find(f=>f.id===key)||null;
export const isPartnerBranch=claim=>!!branchFor(claim?.eevee_form)?.partner;

export function countUltimatePartners(records=[]){
 return records.filter(c=>c.sticker_id>=21&&c.sticker_id<=45&&c.final_at).length;
}
export function countCaughtTrioBirds(records=[]){
 return records.filter(c=>c.sticker_id>=48&&c.sticker_id<=50).length;
}
export function isLegendaryUnlocked(leg,records=[]){
 if(!leg)return false;
 return countUltimatePartners(records)>=leg.reqUlt&&countCaughtTrioBirds(records)>=(leg.reqBirds||0);
}
export function isRealmUnlocked(realm,records=[]){
 if(!realm)return false;
 return countUltimatePartners(records)>=realm.minUlt&&countCaughtTrioBirds(records)>=(realm.reqBirds||0);
}
export function isRealmConquered(realm,records=[]){
 if(!realm)return false;
 return records.some(c=>realm.guardians.includes(c.sticker_id));
}

export const stageOf=c=>c?.final_at?2:c?.upgraded_at?1:0;

export function formsForClaim(claim){
 if(!claim)return [eevee];
 const leg=legendaryFor(claim.sticker_id);
 if(leg)return [leg.form];
 const line=lineFor(claim.sticker_id);
 if(line)return line.forms;
 if(isPikachuSlot(claim.sticker_id)){
  const b=pikachuBranches.find(f=>f.id===claim.eevee_form);
  if(!b)return [pikachu];
  return b.partner?[pikachu,b,b.gmax]:[pikachu,b];
 }
 const b=evolutions.find(f=>f.id===claim.eevee_form);
 if(!b)return [eevee];
 return b.partner?[eevee,b,b.gmax]:[eevee,b];
}

export function canUltimateTrain(claim){
 if(!claim||isLegendarySlot(claim.sticker_id))return false;
 const line=lineFor(claim.sticker_id);
 if(line)return line.forms.length===3;
 return isPartnerBranch(claim);
}

export const pokemonForm=(claim,useCover=true)=>{
 const forms=formsForClaim(claim);
 const reached=Math.min(stageOf(claim),forms.length-1);
 const idx=useCover&&claim?.cover_stage!=null?Math.min(Math.max(0,claim.cover_stage),reached):reached;
 return forms[idx]||forms[0];
};

export function pokemonArt(f,extra=''){
 return `<span class="pokemon-art tone-${f.tone} ${extra}"><img src="assets/pokemon/characters/${f.id}.webp" width="400" height="400" alt="${f.name}" loading="lazy" decoding="async"></span>`;
}

export function pokemonReward(claim){
 const f=pokemonForm(claim,true);
 return {name:f.name,art:pokemonArt(f)};
}
