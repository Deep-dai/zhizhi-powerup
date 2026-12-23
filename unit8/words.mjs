const entries = [
  ['bath', '浴缸', "There's a white bath in the bathroom.", 'bathtub', '▶ 听美式 bathtub', '指独立的“浴缸”单品；bath + room 就拼成 bathroom（浴室）。', ''],
  ['bathroom', '浴室／洗手间', 'I wash my hands in the bathroom.', '', '', '合成词记忆：bath（浴缸）+ room（房间）= bathroom。', ''],
  ['bed', '床', "There's a soft bed in my bedroom.", '', '', '指单件家具“床”；bed + room 就拼成 bedroom（卧室）。', ''],
  ['bedroom', '卧室', 'I sleep in my bedroom.', '', '', '合成词记忆：bed（床）+ room（房间）= bedroom。', ''],
  ['dining room', '餐厅', 'We eat dinner in the dining room.', '', '', '家里摆餐桌椅用餐的房间，注意与做饭的 kitchen（厨房）区分。', ''],
  ['kitchen', '厨房', "Mum's cooking in the kitchen.", '', '', '有炉灶、水槽和冰箱的厨房；字母 i 发短促清脆的 /ɪ/ 音。', ''],
  ['living room', '客厅', "We're playing in the living room.", '', '', '全家人聊天、招待好朋友做客的起居客厅。', ''],
  ['mirror', '镜子', "There's a mirror on the wall.", '', '', '能照出影子的反光镜子，注意与画了风景的 painting（油画）区分。', ''],
  ['armchair', '扶手椅／单人沙发', "There's a yellow armchair in the living room.", '', '', '带两侧宽扶手的单人软沙发椅：arm（手臂）+ chair（椅子）。', ''],
  ['clock', '时钟／挂钟', 'Look at the clock on the wall.', '', '', '墙上的挂钟或桌上的时钟，滴答声常说 tick-tock。', ''],
  ['floor', '地板', "There's a rug on the floor.", '', '', '房间脚下的地板（on the floor），可与墙面（on the wall）对照。', ''],
  ['hall', '门厅／玄关走廊', 'Put your coat in the hall.', 'hallway', '▶ 听另一种叫法 hallway', '一进家门挂外套、换鞋并通向各个房间的门厅玄关。', ''],
  ['lamp', '台灯／灯', "There's a warm lamp next to the bed.", '', '', '桌上的台灯或落地灯，点亮房间暖洋洋的。', ''],
  ['painting', '油画／挂画', "There's a nice painting on the wall.", '', '', '画框里装裱的彩色画作，注意与反光镜子 mirror 区分。', ''],
  ['phone', '电话', 'The phone is on the small table.', 'telephone', '▶ 听完整词 telephone', '全称是 telephone，日常最常用简写 phone；ph 发 /f/ 音。', ''],
  ['rug', '小地毯／地垫', "There's a soft rug in front of the armchair.", '', '', '铺在局部地板上的小块软地毯，不是整片木地板（floor）。', ''],
  ['sofa', '长沙发', 'We can sit on the blue sofa.', 'couch', '▶ 听美式 couch', '可以并排坐两三个人的长条沙发，注意与单人 armchair 区分。', ''],
  ['in front of', '在……前面', "There's a rug in front of the armchair.", '', '', '三个词连用别漏掉 of！观察扶手椅正面，在它正前方就是 in front of。', ''],
  ['behind', '在……后面', 'The bunny is behind the armchair.', '', '', '与 in front of 相对，躲在参照物的正后方。', ''],
  ['between', '在……（两者）中间', 'The lamp is between the bed and the window.', '', '', '夹在两个物品正中间，常搭配 between A and B。', '']
];

export const words = entries.map(([word, zh, example, alias = '', aliasLabel = '', note = '', artId = ''], index) => ({
  word,
  zh,
  example,
  alias,
  aliasLabel,
  note,
  id: word.replaceAll(' ', '-'),
  artId: artId || word.replaceAll(' ', '-'),
  category: index < 8 ? '房间与基础陈设' : index < 17 ? '家居摆件与门厅' : '空间方位表达'
}));
