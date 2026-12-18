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

export const TOTAL_POKEMON_SLOTS=25;
export const linearLines=[...starters,...aceTrios,...classicDuos];
export const starterFor=id=>starters.find(s=>s.id===id);
export const lineFor=id=>linearLines.find(s=>s.id===id);
export const isEeveeSlot=id=>id>=24&&id<=32;
export const isPikachuSlot=id=>id>=33&&id<=35;
export const branchFor=key=>[...evolutions,...pikachuBranches].find(f=>f.id===key)||null;
export const isPartnerBranch=claim=>!!branchFor(claim?.eevee_form)?.partner;

export const stageOf=c=>c?.final_at?2:c?.upgraded_at?1:0;

export function formsForClaim(claim){
 if(!claim)return [eevee];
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
 if(!claim)return false;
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
