const houseVocabOrder = [
  // Group 1 (6 spaces):
  'bedroom', 'bathroom', 'living room', 'dining room', 'kitchen', 'hall',
  // Group 2 (6 core furnishings & surfaces):
  'bed', 'bath', 'armchair', 'sofa', 'rug', 'floor',
  // Group 3 (5 wall & tabletop objects):
  'mirror', 'painting', 'clock', 'lamp', 'phone'
];

const dollhouseRooms = [
  { key: 'bedroom', label: 'Bedroom · 卧室', pin: [28, 28], items: ['bedroom', 'bed', 'lamp', 'mirror', 'rug'] },
  { key: 'bathroom', label: 'Bathroom · 浴室', pin: [75, 28], items: ['bathroom', 'bath', 'mirror'] },
  { key: 'hall', label: 'Hall · 门厅玄关', pin: [13, 72], items: ['hall', 'floor'] },
  { key: 'living room', label: 'Living room · 客厅', pin: [44, 72], items: ['living room', 'sofa', 'armchair', 'painting', 'clock', 'lamp', 'rug'] },
  { key: 'kitchen', label: 'Kitchen · 厨房', pin: [80, 58], items: ['kitchen', 'floor'] },
  { key: 'dining room', label: 'Dining room · 餐厅', pin: [81, 84], items: ['dining room', 'phone', 'clock'] }
];

const confusionPeers = {
  'bedroom': ['bed', 'bathroom', 'living room'],
  'bathroom': ['bath', 'bedroom', 'kitchen'],
  'living room': ['dining room', 'bedroom', 'hall'],
  'dining room': ['kitchen', 'living room', 'hall'],
  'kitchen': ['dining room', 'bathroom', 'hall'],
  'hall': ['living room', 'dining room', 'bedroom'],
  'bed': ['bedroom', 'sofa', 'bath'],
  'bath': ['bathroom', 'bed', 'mirror'],
  'armchair': ['sofa', 'bed', 'rug'],
  'sofa': ['armchair', 'bed', 'living room'],
  'rug': ['floor', 'bed', 'sofa'],
  'floor': ['rug', 'hall', 'mirror'],
  'mirror': ['painting', 'clock', 'bath'],
  'painting': ['mirror', 'clock', 'lamp'],
  'clock': ['mirror', 'phone', 'painting'],
  'lamp': ['clock', 'phone', 'mirror'],
  'phone': ['clock', 'lamp', 'mirror']
};

const id = name => String(name).replaceAll(' ', '-');
const normalize = t => String(t).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').trim();
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Station 2: 7 Prepositions Sandbox + 6 Tidy & Build Rounds
const prepDemos = [
  { key: 'in front of', star: true, zh: '在……正前面', line: "There's a rug in front of the armchair.", bunnyLine: 'The pink bunny is in front of the armchair.', card: 'in-front-of' },
  { key: 'behind', star: true, zh: '在……正后面', line: 'The pink bunny is behind the armchair.', card: 'behind' },
  { key: 'between', star: true, zh: '在 A 和 B 正中间', line: 'The pink bunny is between the armchair and the lamp.', card: 'between', bridge: ['armchair', 'guide', 'lamp'] },
  { key: 'on', star: false, zh: '在……上面（贴着表面）', line: "There's a soft rug on the floor.", card: 'rug' },
  { key: 'under', star: false, zh: '在……正下方', line: 'The phone is under the painting.', stage: 'under' },
  { key: 'next to', star: false, zh: '在……旁边', line: "There's a warm lamp next to the bed.", stage: 'next-to' },
  { key: 'in', star: false, zh: '在……里面', line: "There's a white bath in the bathroom.", card: 'bathroom' }
];

const tidyRounds = [
  {
    kind: 'place',
    item: 'rug',
    itemLabel: 'rug',
    line: 'Put the rug in front of the armchair.',
    refs: [
      { art: 'armchair', x: 48, y: 60, w: 25 },
      { art: 'lamp', x: 80, y: 56, w: 16 }
    ],
    slots: [
      { id: 'front', label: '位置 A', x: 48, y: 85, w: 23, h: 16 },
      { id: 'behind', label: '位置 B', x: 55, y: 42, w: 19, h: 16, behind: true },
      { id: 'between', label: '位置 C', x: 65, y: 64, w: 16, h: 17 }
    ],
    answer: 'front',
    hint: '观察黄色扶手椅正面朝向我们：在椅子正前方靠近我们的地面才是 in front of 哦！'
  },
  {
    kind: 'place',
    item: 'lamp',
    itemLabel: 'lamp',
    line: 'Put the lamp between the bed and the armchair.',
    refs: [
      { art: 'bed', x: 24, y: 64, w: 28 },
      { art: 'armchair', x: 77, y: 64, w: 24 }
    ],
    slots: [
      { id: 'between', label: '位置 A', x: 52, y: 63, w: 17, h: 20 },
      { id: 'front-bed', label: '位置 B', x: 24, y: 86, w: 18, h: 16 },
      { id: 'behind-chair', label: '位置 C', x: 82, y: 44, w: 17, h: 17, behind: true }
    ],
    answer: 'between',
    hint: 'between 表示夹在两件家具（小床和扶手椅）的正中间！'
  },
  {
    kind: 'place',
    item: 'guide',
    itemLabel: 'pink bunny',
    line: 'Put the pink bunny behind the armchair.',
    refs: [
      { art: 'armchair', x: 45, y: 65, w: 25 },
      { art: 'sofa', x: 80, y: 65, w: 26 }
    ],
    slots: [
      { id: 'behind', label: '位置 A', x: 48, y: 41, w: 18, h: 19, behind: true },
      { id: 'front', label: '位置 B', x: 45, y: 86, w: 19, h: 16 },
      { id: 'between', label: '位置 C', x: 63, y: 65, w: 16, h: 19 }
    ],
    answer: 'behind',
    hint: 'behind 是躲在黄色扶手椅的正后方（椅背后面）！'
  },
  {
    kind: 'build',
    art: 'in-front-of',
    frame: ['The pink bunny is ', ' the armchair.'],
    answer: 'in front of',
    distractors: ['behind', 'between', 'in'],
    full: 'The pink bunny is in front of the armchair.',
    hint: '粉兔站在黄色扶手椅正前方挡住了椅座前缘，用三个词组成的 in front of。'
  },
  {
    kind: 'build',
    art: 'behind',
    frame: ['Look! The pink bunny is ', ' the armchair.'],
    answer: 'behind',
    distractors: ['in front of', 'between', 'on'],
    full: 'Look! The pink bunny is behind the armchair.',
    hint: '粉兔躲在扶手椅椅背后面探出小脑袋，选 behind。'
  },
  {
    kind: 'build',
    art: 'between',
    frame: ['The pink bunny is ', ' the armchair and the lamp.'],
    answer: 'between',
    distractors: ['in front of', 'behind', 'under'],
    full: 'The pink bunny is between the armchair and the lamp.',
    hint: '看到 the armchair and the lamp 两个参照物夹心，选 between！'
  }
];

// Station 3: Starters Listening Part 4 Interactive SVG Room Colouring
const crayons = [
  { key: 'blue', hex: '#4f8fe8', stroke: '#2759a5' },
  { key: 'yellow', hex: '#f7cc46', stroke: '#a87d10' },
  { key: 'pink', hex: '#f082ac', stroke: '#a63b66' },
  { key: 'green', hex: '#55b371', stroke: '#287240' },
  { key: 'orange', hex: '#f3913d', stroke: '#a85212' },
  { key: 'red', hex: '#e4584b', stroke: '#98261d' }
];

function svgShape(kind, fill = '#fffdf8', stroke = '#5a4638') {
  if (kind === 'rug') {
    return `<svg viewBox="0 0 120 68" class="u8-svg-item" aria-hidden="true">
      <g stroke="${stroke}" stroke-width="3.2" stroke-linecap="round">
        <path d="M8 22h8M6 34h8M8 46h8M104 22h8M106 34h8M104 46h8"/>
        <ellipse cx="60" cy="34" rx="47" ry="24" fill="${fill}"/>
        <ellipse cx="60" cy="34" rx="33" ry="14" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-dasharray="5 4"/>
      </g>
    </svg>`;
  }
  if (kind === 'clock') {
    return `<svg viewBox="0 0 88 88" class="u8-svg-item" aria-hidden="true">
      <circle cx="44" cy="44" r="37" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
      <circle cx="44" cy="44" r="28" fill="#fffef9" stroke="${stroke}" stroke-width="2.4"/>
      <circle cx="44" cy="21" r="2.6" fill="${stroke}"/><circle cx="67" cy="44" r="2.6" fill="${stroke}"/>
      <circle cx="44" cy="67" r="2.6" fill="${stroke}"/><circle cx="21" cy="44" r="2.6" fill="${stroke}"/>
      <path d="M44 44L33 35M44 44L58 32" stroke="${stroke}" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="44" cy="44" r="3.5" fill="${stroke}"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 84 104" class="u8-svg-item" aria-hidden="true">
    <path d="M36 52h12v30H36z" fill="#d8b384" stroke="${stroke}" stroke-width="3"/>
    <ellipse cx="42" cy="86" rx="20" ry="7" fill="#c99f6c" stroke="${stroke}" stroke-width="3"/>
    <path d="M22 16h40l10 36H12z" fill="${fill}" stroke="${stroke}" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="M26 24l-5 22M42 22v24M58 24l5 22" stroke="${stroke}" stroke-width="2" opacity=".45"/>
  </svg>`;
}

const colourRounds = [
  {
    itemKind: 'rug',
    line: 'Find the rug in front of the armchair. Colour it blue.',
    targetSpot: 'front',
    targetColor: 'blue',
    refs: [
      { art: 'bed', x: 22, y: 65, w: 27 },
      { art: 'armchair', x: 63, y: 61, w: 24 }
    ],
    spots: [
      { id: 'front', x: 63, y: 86, w: 22 },
      { id: 'behind', x: 73, y: 53, w: 21, behind: true },
      { id: 'between', x: 43, y: 74, w: 21 }
    ]
  },
  {
    itemKind: 'clock',
    line: 'Look at the clock between the painting and the window. Colour it yellow.',
    targetSpot: 'between',
    targetColor: 'yellow',
    refs: [
      { art: 'painting', x: 16, y: 27, w: 16 },
      { art: 'sofa', x: 52, y: 72, w: 32 }
    ],
    spots: [
      { id: 'between', x: 29, y: 27, w: 11.5 },
      { id: 'right', x: 78, y: 27, w: 11.5 },
      { id: 'floor', x: 22, y: 77, w: 11.5 }
    ]
  },
  {
    itemKind: 'lamp',
    line: 'Can you see the lamp behind the armchair? Colour it pink.',
    targetSpot: 'behind',
    targetColor: 'pink',
    refs: [
      { art: 'sofa', x: 27, y: 67, w: 30 },
      { art: 'armchair', x: 70, y: 66, w: 24 }
    ],
    spots: [
      { id: 'behind', x: 75, y: 44, w: 13.5, behind: true },
      { id: 'between', x: 50, y: 66, w: 13 },
      { id: 'front', x: 27, y: 85, w: 13 }
    ]
  },
  {
    itemKind: 'rug',
    line: 'Find the rug between the bed and the armchair. Colour it green.',
    targetSpot: 'between',
    targetColor: 'green',
    refs: [
      { art: 'bed', x: 22, y: 66, w: 27 },
      { art: 'armchair', x: 77, y: 64, w: 23 }
    ],
    spots: [
      { id: 'between', x: 50, y: 72, w: 22 },
      { id: 'front-bed', x: 22, y: 87, w: 22 },
      { id: 'behind-chair', x: 84, y: 54, w: 20, behind: true }
    ]
  },
  {
    itemKind: 'clock',
    line: 'Find the clock in front of the sofa. Colour it orange.',
    targetSpot: 'front',
    targetColor: 'orange',
    refs: [
      { art: 'sofa', x: 50, y: 62, w: 33 },
      { art: 'lamp', x: 19, y: 61, w: 15 }
    ],
    spots: [
      { id: 'front', x: 50, y: 84, w: 12 },
      { id: 'wall', x: 22, y: 26, w: 12 },
      { id: 'right', x: 79, y: 66, w: 12 }
    ]
  }
];

// Station 4: can / can't for Ability Switchboard + Interview Q&A
const talentDemos = [
  { who: 'Mia · 女孩 (She)', art: 'talent-sing', canLine: 'She can sing.', cantLine: "She can't ride a horse.", q: 'Can she sing?', a: 'Yes, she can.' },
  { who: 'Leo · 男孩 (He)', art: 'talent-horse', canLine: 'He can ride a horse.', cantLine: "He can't sing.", q: 'Can he sing?', a: "No, he can't." },
  { who: '我来做客 (I / You)', art: 'u7:swim', canLine: 'I can swim.', cantLine: "I can't play the piano.", q: 'Can you swim?', a: 'Yes, I can.' }
];

const talentRounds = [
  {
    kind: 'switch',
    role: '男孩 Leo · 盲听辨析 can 还是 can’t',
    art: 'talent-sing',
    line: "He can't sing.",
    answer: 'cant',
    yesLabel: '✓ He can',
    noLabel: "✕ He can't",
    hint: '仔细听英式发音：can’t 发饱满长音 /kɑːnt/，尾巴有清脆的 t 音哦！'
  },
  {
    kind: 'switch',
    role: '女孩 Mia · 盲听辨析 can 还是 can’t',
    art: 'u7:play-the-piano',
    line: 'She can play the piano.',
    answer: 'can',
    yesLabel: '✓ She can',
    noLabel: "✕ She can't",
    hint: '再听一次：句中没有长音 /kɑːnt/，表示她“会”弹钢琴！'
  },
  {
    kind: 'build',
    role: '语法防坑 · He / She 后面的 can 怎么用？',
    art: 'talent-horse',
    frame: ['Look! Leo ', ' a horse.'],
    answer: 'can ride',
    distractors: ['cans ride', 'can riding'],
    full: 'Look! Leo can ride a horse.',
    hint: '记住两个小秘诀：He 后面 can 不加 s，而且 can 后面永远用动词原形 ride！'
  },
  {
    kind: 'qa',
    role: 'Mia 的才艺卡',
    art: 'u7:swim',
    badges: [['✓ play the piano', true], ['✕ swim', false]],
    q: 'Can Mia swim?',
    answer: "No, she can't.",
    distractors: ['Yes, she can.', "No, he can't."]
  },
  {
    kind: 'qa',
    role: 'Leo 的才艺卡',
    art: 'talent-cook',
    badges: [['✓ make a cake', true], ['✕ sing', false]],
    q: 'Can Leo make a cake?',
    answer: 'Yes, he can.',
    distractors: ["No, he can't.", 'Yes, she can.']
  },
  {
    kind: 'qa',
    role: '⭐ 你自己的才艺卡（回答别人的提问）',
    art: 'talent-horse',
    badges: [['✓ ride a horse', true]],
    q: 'Can you ride a horse?',
    answer: 'Yes, I can.',
    distractors: ["No, I can't.", 'Yes, he can.']
  }
];

// Station 5: World Homes (CLIL) & Short /ɪ/ Tick-Tock Phonics
const worldHomes = [
  { id: 'home-houseboat', title: 'houseboat · 水上船屋', line: "Look at this houseboat. It's a home on the water!", clue: 'This home is a boat on the water.' },
  { id: 'home-flat', title: 'flat · 城市公寓', line: "Look at this flat. It's in a tall building with many windows.", clue: 'This home is in a tall building with many windows.' },
  { id: 'home-cottage', title: 'house · 花园小屋', line: "Look at this house. It's got a nice garden with flowers.", clue: "This home has got a nice garden with flowers in front of it." }
];

const phonicsWords = [
  { word: 'kitchen', html: 'k<mark>i</mark>tchen', group: 'short-i' },
  { word: 'mirror', html: 'm<mark>i</mark>rror', group: 'short-i' },
  { word: 'living room', html: 'l<mark>i</mark>ving room', group: 'short-i' },
  { word: 'swim', html: 'sw<mark>i</mark>m', group: 'short-i' },
  { word: 'big', html: 'b<mark>i</mark>g', group: 'short-i' },
  { word: 'bike', html: 'b<mark>i</mark>ke', group: 'long-i' },
  { word: 'kite', html: 'k<mark>i</mark>te', group: 'long-i' }
];

const worldRounds = [
  { kind: 'home', target: 'home-houseboat', line: 'This home is a boat on the water.' },
  { kind: 'home', target: 'home-flat', line: 'This home is in a tall building with many windows.' },
  { kind: 'home', target: 'home-cottage', line: 'This home has got a nice garden with flowers in front of it.' },
  { kind: 'phonics', word: 'kitchen', html: 'k<mark>i</mark>tchen', group: 'short-i' },
  { kind: 'phonics', word: 'bike', html: 'b<mark>i</mark>ke', group: 'long-i' },
  { kind: 'phonics', word: 'mirror', html: 'm<mark>i</mark>rror', group: 'short-i' },
  { kind: 'phonics', word: 'kite', html: 'k<mark>i</mark>te', group: 'long-i' }
];

// Station 6: Final Mission — Invite a Friend to My House!
const visitCommissions = [
  {
    id: 'rug-front',
    request: 'Please put a soft rug in front of the armchair.',
    art: 'in-front-of',
    label: 'rug · in front of the armchair',
    sentence: "There's a soft rug in front of the armchair."
  },
  {
    id: 'lamp-between',
    request: 'Please put a warm lamp between the armchair and the sofa.',
    art: 'lamp',
    label: 'lamp · between the armchair and the sofa',
    sentence: "There's a warm lamp between the armchair and the sofa."
  },
  {
    id: 'bunny-behind',
    request: 'Please put the pink bunny behind the armchair.',
    art: 'behind',
    label: 'pink bunny · behind the armchair',
    sentence: 'The pink bunny is behind the armchair.'
  }
];

const decorChoices = [
  {
    id: 'clock',
    label: 'clock（挂在墙上）',
    line: "There's a clock on the wall.",
    wrong: ["There's a clock under the bed.", "There's a bath on the wall."]
  },
  {
    id: 'painting',
    label: 'painting（挂在窗户旁）',
    line: "There's a nice painting next to the window.",
    wrong: ["There's a mirror in the bath.", "There's a painting under the rug."]
  },
  {
    id: 'phone',
    label: 'phone（放在小桌上）',
    line: 'The phone is on the small table.',
    wrong: ['The phone is behind the bath.', 'The sofa is on the phone.']
  },
  {
    id: 'mirror',
    label: 'mirror（挂在卧室墙上）',
    line: "There's a mirror on the wall.",
    wrong: ["There's a mirror under the floor.", "There's a kitchen on the mirror."]
  }
];

const playdateActivities = [
  { id: 'cake', art: 'talent-cook', label: 'make a cake', line: 'We can make a cake in the kitchen.' },
  { id: 'piano', art: 'u7:play-the-piano', label: 'play the piano', line: 'We can play the piano in the living room.' },
  { id: 'sing', art: 'talent-sing', label: 'sing a song', line: 'We can sing a happy song.' },
  { id: 'guitar', art: 'u7:play-the-guitar', label: 'play the guitar', line: 'We can play the guitar together.' }
];

const visitIntro = 'Welcome to my house! Come and play with me!';

export const activityLines = [...new Set([
  ...houseVocabOrder,
  ...prepDemos.flatMap(d => [d.key, d.line, d.bunnyLine].filter(Boolean)),
  ...tidyRounds.map(r => r.kind === 'place' ? r.line : r.full),
  ...colourRounds.map(r => r.line),
  ...crayons.map(c => c.key),
  ...talentDemos.flatMap(d => [d.canLine, d.cantLine, d.q, d.a]),
  ...talentRounds.flatMap(r =>
    r.kind === 'switch' ? [r.line] :
    r.kind === 'build' ? [r.full] :
    [r.q, r.answer, ...r.distractors]
  ),
  ...worldHomes.flatMap(h => [h.line, h.clue]),
  ...phonicsWords.map(w => w.word),
  visitIntro,
  ...visitCommissions.flatMap(c => [c.request, c.sentence]),
  ...decorChoices.flatMap(d => [d.line, ...d.wrong]),
  ...playdateActivities.map(a => a.line)
])];

const shuffle = entries => {
  const arr = [...entries];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const safeRead = key => {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
};
const store = (key, data) => {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
};

const stageMeta = [
  ['01', 'Dollhouse explorer', '点击双层娃娃屋的各个房间，探索 17 个家居词与易混对比。', '仔细听英语读音，在无文字图卡中找出对应的房间或家具（错词会自动回炉巩固）。'],
  ['02', 'Room tidy sandbox', '点选 7 个方位按钮，观察粉兔与扶手椅的前、后、中间关系。', '听指令点击房间里的虚线空位摆好家具，再看图选对空间方位词块。'],
  ['03', 'Starters colour studio', '剑桥考级特训：房间里有 3 个相同物品，先听清方位，再选对颜色画笔涂色！', '先从调色盘蘸取听到的颜色，再点击正确方位上的那个黑白物品完成涂色。'],
  ['04', 'Talent switchboard', '对照英式 can 与 can’t 的发音差别，留意 can 后面永远接动词原形。', '先盲听录音切换能力开关，再根据可见的才艺卡回答做客提问。'],
  ['05', 'World homes & /ɪ/ clock', '切换左右标签：认识世界各地奇妙的家，再跟着挂钟节拍听短促的 /ɪ/ 音。', '听英文线索选对特色房屋明信片，再盲听神秘单词把短元音 /ɪ/ 归入滴答钟。'],
  ['06', 'Welcome to my house!', '看看粉兔怎样布置欢迎角、挑选做客活动，准备发出邀请函吧！', '先听朋友语音留言摆对欢迎角，再添置第 2 处装饰与共同活动，生成可打印邀请函。']
];

const savedKey = index => 'powerup-u8-activity-v1-' + index;

export function startActivity(index, host, { speak, finish, art, words }) {
  if (index < 0 || index > 5) throw Error('Unknown Unit 8 activity');
  const speaker = text => {
    try { return Promise.resolve(speak(normalize(text))).catch(() => false); }
    catch { return Promise.resolve(false); }
  };
  const pic = (name, description = name, cls = 'u8-object') => {
    const srcKey = String(name).startsWith('u7:') ? name : id(name);
    return `<img class="${cls}" draggable="false" src="${esc(art(srcKey))}" alt="${esc(description)}">`;
  };
  const btn = (action, html, extra = '') =>
    `<button type="button" class="u8-btn ${extra}" data-u8="${esc(action)}">${html}</button>`;
  const say = (line, label = '▶ 听英语') => btn('say:' + line, esc(label), 'u8-voice');
  const lang = text => `<span lang="en">${esc(text)}</span>`;
  const imageButton = (action, name, label = '', badge = '') =>
    btn(action, (badge ? `<small class="u8-mini-badge">${esc(badge)}</small>` : '') + pic(name, label || name) + (label ? `<span lang="en">${esc(label)}</span>` : ''), 'u8-img-choice');

  const baseDeckLength =
    index === 0 ? houseVocabOrder.length :
    index === 1 ? tidyRounds.length :
    index === 2 ? colourRounds.length :
    index === 3 ? talentRounds.length :
    index === 4 ? worldRounds.length : 1;

  function buildDeck() {
    if (index === 0) {
      // Keep 3 progressive groups (6 spaces -> 6 big furnishings -> 5 small objects), shuffled within each group!
      return [
        ...shuffle([0, 1, 2, 3, 4, 5]),
        ...shuffle([6, 7, 8, 9, 10, 11]),
        ...shuffle([12, 13, 14, 15, 16])
      ];
    }
    return Array.from({ length: baseDeckLength }, (_, i) => i);
  }

  function fresh() {
    return {
      mode: 'learn',
      deck: buildDeck(),
      pos: 0,
      requeued: [],
      step: 'open',
      assisted: false,
      anyHint: false,
      caption: false,
      roomFilter: 'bedroom',
      choice: 'bedroom',
      tab: 0,
      crayon: 'blue',
      painted: {},
      demoPaint: 'blue',
      demoPainted: false,
      brief: Math.floor(Math.random() * visitCommissions.length),
      pickedCommission: '',
      pickedDecor: 'clock',
      decorVerified: false,
      pickedActs: ['cake', 'piano'],
      options: [],
      feedback: '',
      checkpointSeen: 0
    };
  }

  let s = fresh();
  const restored = safeRead(savedKey(index));
  if (
    restored &&
    Array.isArray(restored.deck) &&
    restored.deck.length >= baseDeckLength &&
    restored.pos >= 0 &&
    restored.pos <= restored.deck.length &&
    ['learn', 'play', 'done'].includes(restored.mode)
  ) {
    s = { ...s, ...restored };
  }

  const persist = () => store(savedKey(index), s);
  const deckId = () => s.deck[s.pos] ?? 0;
  const brief = () => visitCommissions[s.brief] ?? visitCommissions[0];

  function tiles(target, peers, fallbackBank = [], size = 4) {
    if (!s.options.length) {
      const candidates = [...new Set([...peers, ...shuffle(fallbackBank)])].filter(x => x !== target);
      s.options = shuffle([target, ...candidates.slice(0, size - 1)]);
    }
    return s.options;
  }

  function listenBar(line) {
    return `<div class="u8-listen">${say(line, '▶ 听英语')}${btn('caption', s.caption ? '收起英文' : '查看英文', 'u8-caption')}${s.caption ? `<b class="u8-transcript" lang="en">${esc(line)}</b>` : ''}</div>`;
  }

  function wordCardDetail(name) {
    const meta = words.find(w => w.word === name || w.id === id(name));
    if (!meta) return '';
    return `<div class="u8-word-detail">
      <div class="u8-detail-top">
        ${pic(meta.word, meta.zh, 'u8-detail-pic')}
        <div>
          <h3 lang="en">${esc(meta.word)}${meta.alias ? ` <small>/ ${esc(meta.alias)}</small>` : ''}</h3>
          <div class="u8-tools">
            ${say(meta.word, '▶ 听词')}
            ${meta.alias ? say(meta.alias, meta.aliasLabel || ('▶ 听 ' + meta.alias)) : ''}
            ${say(meta.example, '▶ 听例句')}
          </div>
          <p class="u8-example" lang="en">${esc(meta.example)}</p>
          <details><summary>看中文与记忆贴士</summary><p><strong>${esc(meta.zh)}</strong>${meta.note ? ' · ' + esc(meta.note) : ''}</p></details>
        </div>
      </div>
    </div>`;
  }

  function renderDemo() {
    // Station 1: Interactive 2-storey Dollhouse Cutaway Explorer
    if (index === 0) {
      const activeRoom = dollhouseRooms.find(r => r.key === s.roomFilter);
      const visibleWords = s.roomFilter === 'all'
        ? houseVocabOrder
        : (activeRoom ? activeRoom.items : houseVocabOrder);
      return `<div class="u8-dollhouse-wrap">
        <div class="u8-dollhouse">
          <img src="${esc(art('scene-dollhouse'))}" alt="粉兔温馨双层剖面娃娃屋">
          ${dollhouseRooms.map(r =>
            `<button type="button" class="u8-room-pin ${s.roomFilter === r.key ? 'is-active' : ''}"
              style="left:${r.pin[0]}%;top:${r.pin[1]}%" data-u8="room:${esc(r.key)}"
              aria-pressed="${s.roomFilter === r.key}">${esc(r.label)}</button>`
          ).join('')}
        </div>
        <div class="u8-room-bar">
          <span>当前浏览：<strong>${s.roomFilter === 'all' ? '全屋全部 17 个家居词' : esc(activeRoom?.label || '')}</strong></span>
          ${btn('room:all', s.roomFilter === 'all' ? '✓ 已展开全部 17 词' : '查看全部 17 词总览', 'u8-mini-btn')}
        </div>
      </div>
      <div class="u8-vocab">${visibleWords.map(w =>
        imageButton('word:' + w, w, w, ['bedroom', 'bathroom'].includes(w) ? '🧩 合成词' : '')
      ).join('')}</div>
      ${wordCardDetail(s.choice || visibleWords[0])}
      <div class="u8-contrast-bar">
        <div class="u8-pair"><span>🧩 合成词魔法积木</span><div>${say('bed', 'bed')} + room ➜ ${say('bedroom', '▶ bedroom')}<br>${say('bath', 'bath')} + room ➜ ${say('bathroom', '▶ bathroom')}</div></div>
        <div class="u8-pair"><span>🛋️ 单人椅 vs 多人沙发</span><div>${say('armchair', '▶ armchair（单人宽扶手）')}${say('sofa', '▶ sofa（多人长沙发）')}</div></div>
        <div class="u8-pair"><span>🖼️ 易混双胞胎对照</span><div>${say('mirror', '▶ mirror（镜子）')}${say('painting', '▶ painting（油画）')}${say('rug', '▶ rug（地毯）')}${say('floor', '▶ floor（地板）')}</div></div>
      </div>`;
    }

    // Station 2: 7 Prepositions Interactive Spatial Sandbox
    if (index === 1) {
      const cur = prepDemos[s.tab] || prepDemos[0];
      let visual = '';
      if (cur.bridge) {
        visual = `<div class="u8-bridge-demo">
          <div class="u8-bridge-node">${pic('armchair', 'armchair')}<span>参照物 A</span></div>
          <div class="u8-bridge-line">── ★ <strong lang="en">between</strong> ★ ──</div>
          <div class="u8-bridge-center">${pic('between', 'between', 'u8-stage-hero')}</div>
          <div class="u8-bridge-line">──</div>
          <div class="u8-bridge-node">${pic('lamp', 'lamp')}<span>参照物 B</span></div>
        </div>`;
      } else if (cur.stage === 'under') {
        visual = `<div class="u8-stage-box" style="--u8-bg:url('${esc(art('scene-room-stage'))}')">
          <img class="u8-sprite" src="${esc(art('painting'))}" alt="painting" style="left:50%;top:28%;width:18%">
          <img class="u8-sprite" src="${esc(art('phone'))}" alt="phone" style="left:50%;top:68%;width:15%">
        </div>`;
      } else if (cur.stage === 'next-to') {
        visual = `<div class="u8-stage-box" style="--u8-bg:url('${esc(art('scene-room-stage'))}')">
          <img class="u8-sprite" src="${esc(art('bed'))}" alt="bed" style="left:41%;top:64%;width:28%">
          <img class="u8-sprite" src="${esc(art('lamp'))}" alt="lamp" style="left:65%;top:61%;width:15%">
        </div>`;
      } else {
        visual = `<div class="u8-stage-box u8-center-card" style="--u8-bg:url('${esc(art('scene-room-stage'))}')">
          ${pic(cur.card, cur.key, 'u8-stage-hero')}
        </div>`;
      }
      return `<div class="u8-tabs">${prepDemos.map((p, i) =>
        `<button type="button" class="u8-btn u8-tab" data-u8="tab:${i}" aria-pressed="${i === s.tab}">
          ${p.star ? '★ ' : ''}<span lang="en">${esc(p.key)}</span>
        </button>`
      ).join('')}</div>
      ${visual}
      <div class="u8-prep-explain">
        <div><strong lang="en">${esc(cur.key)}</strong> · <span>${esc(cur.zh)}</span><p lang="en">${esc(cur.line)}</p></div>
        <div class="u8-tools">${say(cur.key, '▶ 听方位词')}${say(cur.line, '▶ 听示范句')}</div>
      </div>`;
    }

    // Station 3: Starters Listening Part 4 Interactive Colouring Tutorial
    if (index === 2) {
      const hex = crayons.find(c => c.key === s.demoPaint)?.hex || '#4f8fe8';
      return `<div class="u8-colour-demo">
        <p class="u8-track-tip">🎨 <strong>考级满分两步法：</strong>① 先在房间里找准<strong>方位（in front of / between / behind）</strong>；② 点选下方颜色蜡笔，再点那个物品上色！试一试给<strong>扶手椅正前方</strong>的地毯涂上颜色吧：</p>
        <div class="u8-palette">${crayons.slice(0, 4).map(c =>
          `<button type="button" class="u8-crayon ${s.demoPaint === c.key ? 'is-picked' : ''}" data-u8="demoCrayon:${c.key}" style="--crayon:${c.hex}">
            <span class="u8-swatch"></span><span lang="en">${c.key}</span>
          </button>`
        ).join('')}</div>
        <div class="u8-stage-box" style="--u8-bg:url('${esc(art('scene-room-stage'))}')">
          <img class="u8-sprite" src="${esc(art('armchair'))}" alt="armchair" style="left:50%;top:56%;width:24%">
          <button type="button" class="u8-paint-target" style="left:50%;top:83%;width:22%" data-u8="demoTap" aria-label="给扶手椅前面的地毯试涂色">
            ${svgShape('rug', s.demoPainted ? hex : '#fffdf8')}
          </button>
        </div>
        <div class="u8-tools">${say('Find the rug in front of the armchair. Colour it blue.', '▶ 听考级示范指令')}</div>
      </div>`;
    }

    // Station 4: can / can't Switchboard Demo
    if (index === 3) {
      const d = talentDemos[s.tab % talentDemos.length];
      return `<div class="u8-tabs">${talentDemos.map((item, i) =>
        `<button type="button" class="u8-btn u8-tab" data-u8="tab:${i}" aria-pressed="${i === (s.tab % talentDemos.length)}">${esc(item.who)}</button>`
      ).join('')}</div>
      <div class="u8-talent-board">
        <div class="u8-talent-figure">${pic(d.art, d.who, 'u8-stage-hero')}</div>
        <div class="u8-talent-cards">
          <div class="u8-switch-card is-can">
            <span class="u8-pill-can">✓ CAN · 会做这项本领</span>
            <p lang="en">${esc(d.canLine)}</p>
            ${say(d.canLine, '▶ 听英式肯定句')}
          </div>
          <div class="u8-switch-card is-cant">
            <span class="u8-pill-cant">✕ CAN'T · 不会做（听长音 /kɑːnt/）</span>
            <p lang="en">${esc(d.cantLine)}</p>
            ${say(d.cantLine, '▶ 听英式否定句')}
          </div>
          <div class="u8-switch-card">
            <small>做客问答（注意 He / She 后面 can 绝不加 s，动词永远用原形！）</small>
            <div class="u8-tools">${say(d.q, '▶ ' + d.q)}${say(d.a, '▶ ' + d.a)}</div>
          </div>
        </div>
      </div>`;
    }

    // Station 5: Dual-Tab World Homes & Short /ɪ/ Tick-Tock Clock
    if (index === 4) {
      const isPhonics = s.tab === 1;
      return `<div class="u8-tabs">
        <button type="button" class="u8-btn u8-tab" data-u8="tab:0" aria-pressed="${!isPhonics}">🌍 Tab A · 世界奇妙屋</button>
        <button type="button" class="u8-btn u8-tab" data-u8="tab:1" aria-pressed="${isPhonics}">🕰️ Tab B · 挂钟滴答 /ɪ/ 音角</button>
      </div>
      ${!isPhonics ? `<div class="u8-home-grid">
        ${worldHomes.map(h => `<article class="u8-home-card">
          ${pic(h.id, h.title)}
          <h4>${esc(h.title)}</h4>
          <p lang="en">${esc(h.line)}</p>
          ${say(h.line, '▶ 听明信片介绍')}
        </article>`).join('')}
      </div>` : `<div class="u8-phonics-loft">
        <div class="u8-clock-beat">${pic('clock', 'tick-tock clock')}<div><h4>🕰️ 跟着挂钟 Tick-Tock 听短促清脆的字母 i (/ɪ/)</h4><p>点击下面单词听一听：绿色是<strong>短元音 /ɪ/</strong>（像清脆的滴答声），米色是<strong>双元音 /aɪ/</strong> 对照词。</p></div></div>
        <div class="u8-tools">
          ${phonicsWords.map(w => btn('say:' + w.word, `<span class="u8-sound" lang="en">▶ ${w.html}</span><small>${w.group === 'short-i' ? '短音 /ɪ/' : '双元音 /aɪ/'}</small>`, `u8-sound-chip ${w.group === 'short-i' ? 'is-target' : ''}`)).join('')}
        </div>
      </div>`}`;
    }

    // Station 6: Welcome to My House Mission Preview
    return `<div class="u8-mission-preview">
      <div class="u8-stage-box u8-center-card" style="--u8-bg:url('${esc(art('scene-room-stage'))}')">
        <div class="u8-demo-plan">
          <div class="u8-mini-zone"><small>1. 布置欢迎角</small>${pic('in-front-of', 'rug in front of armchair')}</div>
          <div class="u8-mini-zone"><small>2. 添置房间摆件</small>${pic('clock', 'clock on the wall')}</div>
          <div class="u8-mini-zone"><small>3. 做客活动清单</small>${pic('talent-cook', 'make a cake')}</div>
        </div>
      </div>
      <div class="u8-tools">
        ${say(visitIntro, '▶ ' + visitIntro)}
        ${say("There's a soft rug in front of the armchair.", "▶ There's a soft rug in front of the armchair.")}
        ${say('We can make a cake in the kitchen.', '▶ We can make a cake in the kitchen.')}
      </div>
    </div>`;
  }

  function renderTask() {
    const k = deckId();

    // Station 1: 17-word tiered listening recognition
    if (index === 0) {
      const target = houseVocabOrder[k];
      const choices = tiles(target, confusionPeers[target] || [], houseVocabOrder, 4);
      const groupBadge = k < 6 ? '第 1 组 · 找房间与空间' : k < 12 ? '第 2 组 · 找大件家具与地面' : '第 3 组 · 找墙面与桌面摆件';
      return `<div class="u8-round-tag">${esc(groupBadge)}${s.pos >= houseVocabOrder.length ? ' · 🔁 易混词巩固回炉' : ''}</div>` +
        listenBar(target) +
        `<div class="u8-stage-box u8-find-grid" style="--u8-bg:url('${esc(art('scene-room-stage'))}')">
          ${choices.map(n => imageButton('answer:' + n, n)).join('')}
        </div>`;
    }

    // Station 2: Spatial Slot Placement & Sentence Tile Builder
    if (index === 1) {
      const r = tidyRounds[k];
      if (r.kind === 'place') {
        return listenBar(r.line) +
          `<div class="u8-tidy-bar"><span>待摆放物品：</span>${pic(r.item, r.itemLabel)}<strong lang="en">${esc(r.itemLabel)}</strong><span>➜ 点击下方房间里的正确虚线位置！</span></div>
          <div class="u8-stage-box" style="--u8-bg:url('${esc(art('scene-room-stage'))}')">
            ${r.refs.map(ref => `<img class="u8-sprite" src="${esc(art(ref.art))}" alt="${esc(ref.art)}" style="left:${ref.x}%;top:${ref.y}%;width:${ref.w}%">`).join('')}
            ${r.slots.map(sl => `<button type="button" class="u8-drop-slot ${sl.behind ? 'is-behind' : ''}" data-u8="answer:${sl.id}"
              style="left:${sl.x}%;top:${sl.y}%;width:${sl.w}%;height:${sl.h}%">
              <span>${esc(sl.label)}</span>
            </button>`).join('')}
          </div>`;
      }
      const choices = tiles(r.answer, r.distractors, [], 4);
      return `<div class="u8-coupling-stage">
        ${pic(r.art, r.answer, 'u8-stage-hero')}
        <div class="u8-train-frame" lang="en"><span>${esc(r.frame[0])}</span><b class="u8-slot">___</b><span>${esc(r.frame[1])}</span></div>
        <div class="u8-choices">${choices.map(x => btn('answer:' + x, lang(x), 'u8-word-tile')).join('')}</div>
      </div>`;
    }

    // Station 3: Starters Listening Part 4 Room Colouring
    if (index === 2) {
      const r = colourRounds[k];
      return listenBar(r.line) +
        `<div class="u8-palette-bar">
          <span>① 先选画笔颜色：</span>
          <div class="u8-palette">${crayons.map(c =>
            `<button type="button" class="u8-crayon ${s.crayon === c.key ? 'is-picked' : ''}" data-u8="pickCrayon:${c.key}" style="--crayon:${c.hex}" aria-pressed="${s.crayon === c.key}">
              <span class="u8-swatch"></span><span lang="en">${c.key}</span>
            </button>`
          ).join('')}</div>
        </div>
        <p class="u8-sub-hint">② 再点击房间里<strong>对应方位</strong>的那个黑白 <strong lang="en">${esc(r.itemKind)}</strong> 给它上色：</p>
        <div class="u8-stage-box" style="--u8-bg:url('${esc(art('scene-room-stage'))}')">
          ${r.refs.map(ref => `<img class="u8-sprite" src="${esc(art(ref.art))}" alt="${esc(ref.art)}" style="left:${ref.x}%;top:${ref.y}%;width:${ref.w}%">`).join('')}
          ${r.spots.map(sp => {
            const appliedKey = s.painted[sp.id];
            const fillHex = appliedKey ? (crayons.find(c => c.key === appliedKey)?.hex || '#fffdf8') : '#fffdf8';
            return `<button type="button" class="u8-paint-target ${sp.behind ? 'is-behind' : ''}" style="left:${sp.x}%;top:${sp.y}%;width:${sp.w}%" data-u8="paintSpot:${sp.id}" aria-label="涂色位置 ${sp.id}">
              ${svgShape(r.itemKind, fillHex)}
            </button>`;
          }).join('')}
        </div>`;
    }

    // Station 4: can / can't Switchboard & Interview Q&A
    if (index === 3) {
      const r = talentRounds[k];
      if (r.kind === 'switch') {
        return listenBar(r.line) +
          `<div class="u8-coupling-stage">
            <span class="u8-venue-tag">${esc(r.role)}</span>
            ${pic(r.art, r.role, 'u8-stage-hero')}
            <div class="u8-switch-buttons">
              ${btn('answer:can', `<span lang="en">${esc(r.yesLabel)}</span>`, 'u8-can-btn')}
              ${btn('answer:cant', `<span lang="en">${esc(r.noLabel)}</span>`, 'u8-cant-btn')}
            </div>
          </div>`;
      }
      if (r.kind === 'build') {
        const choices = tiles(r.answer, r.distractors, [], 3);
        return `<div class="u8-coupling-stage">
          <span class="u8-venue-tag">${esc(r.role)}</span>
          ${pic(r.art, r.role, 'u8-stage-hero')}
          <div class="u8-train-frame" lang="en"><span>${esc(r.frame[0])}</span><b class="u8-slot">___</b><span>${esc(r.frame[1])}</span></div>
          <div class="u8-choices">${choices.map(x => btn('answer:' + x, lang(x), 'u8-word-tile')).join('')}</div>
        </div>`;
      }
      const choices = tiles(r.answer, r.distractors, [], 3);
      return listenBar(r.q) +
        `<div class="u8-profile-card">
          ${pic(r.art, r.role, 'u8-stage-hero')}
          <div>
            <span class="u8-venue-tag">${esc(r.role)}</span>
            <div class="u8-badge-list">
              ${r.badges.map(([txt, ok]) => `<span class="u8-skill-tag ${ok ? 'is-ok' : 'is-no'}" lang="en">${esc(txt)}</span>`).join('')}
            </div>
          </div>
        </div>
        <div class="u8-choices u8-sentence-choices">${choices.map(x => `<div class="u8-answer-audio">${say(x, '♫')}${btn('answer:' + x, lang(x))}</div>`).join('')}</div>`;
    }

    // Station 5: World Homes & Blind Short /ɪ/ Sorter
    if (index === 4) {
      const r = worldRounds[k];
      if (r.kind === 'home') {
        const choices = tiles(r.target, worldHomes.map(h => h.id), [], 3);
        return `<div class="u8-round-tag">🌍 世界奇妙屋明信片配对</div>` +
          listenBar(r.line) +
          `<div class="u8-home-grid">${choices.map(hid => imageButton('answer:' + hid, hid)).join('')}</div>`;
      }
      return `<div class="u8-tickets">
        <div class="u8-round-tag">🕰️ 盲听辨音（答对后再揭晓单词拼写）</div>
        <p>先点“听神秘单词”，仔细听里面的元音是像挂钟滴答一样<strong>短促清脆的 /ɪ/</strong>，还是<strong>双元音 /aɪ/</strong>？</p>
        <div class="u8-listen">${say(r.word, '▶ 听神秘单词')}</div>
        <div class="u8-carriage-row">
          <div class="u8-carriage">
            ${say('big', '▶ 听参照词 big (/ɪ/)')}
            ${btn('answer:short-i', '✓ 归入短元音 /ɪ/ 滴答钟', 'u8-primary')}
          </div>
          <div class="u8-carriage u8-carriage-alt">
            ${say('bike', '▶ 听对照词 bike (/aɪ/)')}
            ${btn('answer:long-i', '➜ 归入双元音 /aɪ/ 对照组')}
          </div>
        </div>
      </div>`;
    }

    // Station 6: Playdate Mission Theatre (3 Steps: Commission -> Decor + Sentence -> Activities)
    const c = brief();
    if (s.step === 'open') {
      return `<div class="u8-commission-box">
        <strong>💌 第 1 步：听好朋友的做客留言布置欢迎角</strong>
        <p>先听 Mia 发来的英文语音留言，选出她想在房间里摆放的物品与正确方位吧！</p>
        ${listenBar(c.request)}
      </div>
      <div class="u8-home-grid">${visitCommissions.map(item =>
        `<button type="button" class="u8-btn u8-img-choice" data-u8="pickCommission:${item.id}" aria-pressed="${s.pickedCommission === item.id}">
          ${pic(item.art, item.label)}
        </button>`
      ).join('')}</div>
      <div class="u8-tools">${btn('confirmCommission', '确认摆好欢迎角 →', 'u8-primary')}</div>`;
    }

    if (s.step === 'decor') {
      const dMeta = decorChoices.find(d => d.id === s.pickedDecor) || decorChoices[0];
      const choices = tiles(dMeta.line, dMeta.wrong, [], 3);
      return `<div class="u8-commission-box">
        <strong>🖼️ 第 2 步：自主添置第 2 处温馨摆件，并选对英文导览句</strong>
        <p>挑一件你喜欢的小屋摆件，再为它选出准确描述位置的英语导览句：</p>
      </div>
      <div class="u8-vocab">${decorChoices.map(d =>
        `<button type="button" class="u8-btn u8-img-choice" data-u8="pickDecor:${d.id}" aria-pressed="${s.pickedDecor === d.id}">
          ${pic(d.id, d.label)}<span>${esc(d.label)}</span>
        </button>`
      ).join('')}</div>
      <p class="u8-sub-hint">为 <strong>${esc(dMeta.label)}</strong> 选出正确的英语介绍句：</p>
      <div class="u8-choices u8-sentence-choices">${choices.map(x => btn('confirmDecor:' + x, lang(x))).join('')}</div>`;
    }

    return `<div class="u8-commission-box">
      <strong>🎵 第 3 步：制定我们的做客活动清单（选满 2 项）</strong>
      <p>勾选 2 项你和好朋友在家里 <strong>can</strong> 一起做的开心活动，生成专属做客邀请函！</p>
    </div>
    <div class="u8-activity-grid">${playdateActivities.map(a => {
      const on = s.pickedActs.includes(a.id);
      return `<div class="u8-act-pick ${on ? 'is-on' : ''}">
        <button type="button" class="u8-btn u8-img-choice" data-u8="toggleAct:${a.id}" aria-pressed="${on}">
          ${pic(a.art, a.label)}
          <strong lang="en">${on ? '✓ ' : ''}${esc(a.line)}</strong>
        </button>
        ${say(a.line, '♫ 听句子')}
      </div>`;
    }).join('')}</div>
    <div class="u8-tools">${btn('finishInvite', '生成《粉兔温馨小屋做客邀请函》 →', 'u8-primary')}</div>`;
  }

  function renderInvitationSheet() {
    const c = brief();
    const dMeta = decorChoices.find(d => d.id === s.pickedDecor) || decorChoices[0];
    const acts = playdateActivities.filter(a => s.pickedActs.includes(a.id)).slice(0, 2);
    return `<div class="u8-poster-sheet">
      <header class="u8-poster-head">
        ${pic('guide-happy', '粉兔小主人')}
        <div>
          <small>POWER UP · UNIT 8 PLAYDATE INVITATION</small>
          <h3>粉兔温馨小屋 · 好朋友做客邀请函</h3>
          <p lang="en"><strong>“${esc(visitIntro)}”</strong> — 试着指着邀请函用英语读给爸爸妈妈听吧！</p>
        </div>
      </header>
      <div class="u8-invite-grid">
        <article class="u8-stop-card">
          <div class="u8-stop-head"><strong>温馨欢迎角 01</strong><span>朋友心愿</span></div>
          ${pic(c.art, c.sentence, 'u8-invite-pic')}
          <p class="u8-stop-line" lang="en">${esc(c.sentence)}</p>
          ${say(c.sentence, '▶ 听导览句')}
        </article>
        <article class="u8-stop-card">
          <div class="u8-stop-head"><strong>小屋新摆件 02</strong><span>小主人布置</span></div>
          ${pic(dMeta.id, dMeta.line, 'u8-invite-pic')}
          <p class="u8-stop-line" lang="en">${esc(dMeta.line)}</p>
          ${say(dMeta.line, '▶ 听导览句')}
        </article>
        <article class="u8-stop-card">
          <div class="u8-stop-head"><strong>做客活动单 03</strong><span lang="en">What we can do</span></div>
          <div class="u8-mini-acts">${acts.map(a => pic(a.art, a.label)).join('')}</div>
          ${acts.map(a => `<p class="u8-stop-line" lang="en">★ ${esc(a.line)}</p>`).join('')}
          ${acts[0] ? say(acts[0].line, '▶ 听活动句') : ''}
        </article>
      </div>
    </div>`;
  }

  function renderSouvenir() {
    const k = deckId();
    if (index === 0) return pic(houseVocabOrder[k], houseVocabOrder[k], 'u8-souvenir-pic');
    if (index === 1) {
      const r = tidyRounds[k];
      return pic(r.kind === 'place' ? r.item : r.art, '', 'u8-souvenir-pic');
    }
    if (index === 2) {
      const r = colourRounds[k];
      const hex = crayons.find(c => c.key === r.targetColor)?.hex || '#4f8fe8';
      return `<div class="u8-souvenir-svg">${svgShape(r.itemKind, hex)}</div>`;
    }
    if (index === 3) return pic(talentRounds[k].art, '', 'u8-souvenir-pic');
    if (index === 4) {
      const r = worldRounds[k];
      return r.kind === 'home'
        ? pic(r.target, '', 'u8-souvenir-pic')
        : `<div class="u8-sound-reveal" lang="en">${r.html}</div>`;
    }
    return renderInvitationSheet();
  }

  function correct(message, spokenLine) {
    s.step = 'right';
    s.feedback = message;
    s.anyHint ||= s.assisted;
    if (spokenLine) speaker(spokenLine);
    render();
  }

  function retry(customMsg = '') {
    if (index === 0) {
      const currentIdx = deckId();
      if (!s.requeued.includes(currentIdx) && s.requeued.length < 4) {
        s.requeued.push(currentIdx);
        s.deck.push(currentIdx);
      }
    }
    s.feedback = customMsg || '没关系，再点“听英语”仔细听一次，看清画面细节再选吧！';
    s.assisted = true;
    render();
  }

  function nextRound() {
    s.pos += 1;
    if (s.pos >= s.deck.length) {
      s.mode = 'done';
      persist();
      render();
      finish();
      return;
    }
    s.step = 'open';
    s.feedback = '';
    s.caption = false;
    s.assisted = false;
    s.painted = {};
    s.options = [];
    render();
  }

  function render() {
    const [num, stageTitle, learnIntro, playIntro] = stageMeta[index];
    let content = '';
    if (s.mode === 'learn') {
      content = `<p class="u8-lead">${esc(learnIntro)}</p>${renderDemo()}<div class="u8-tools u8-action-bar">${btn('begin', '开始本关挑战 →', 'u8-primary')}</div>`;
    } else if (s.mode === 'done') {
      const extraDone = index === 5
        ? `${renderInvitationSheet()}<div class="u8-tools no-print">${btn('print', '🖨️ 打印做客邀请函', 'u8-primary')}</div>`
        : index === 0
          ? `<div class="u8-collection">${houseVocabOrder.map(n => pic(n, n)).join('')}</div>`
          : '';
      content = `<div class="u8-done-box">
        <div class="u8-done-head">${index === 5 ? '' : pic('guide-happy', '粉兔庆祝', 'u8-done-guide')}<div><h3>★ 本关星章已点亮！</h3><p>${s.anyHint ? '本轮使用过提示或回炉巩固，还可以再来一轮挑战零提示通关！' : '全程独立听懂并准确完成，真是太棒的小屋主人啦！'}</p></div></div>
        ${extraDone}
        <div class="u8-tools no-print">${btn('restart', '再玩一轮')}${btn('review', '回到学习示范')}<a class="u8-btn" href="#home">返回小屋主页</a></div>
      </div>`;
    } else {
      const checkpoint = index === 0 && (s.pos === 6 || s.pos === 12) && s.step === 'open' && s.checkpointSeen !== s.pos;
      if (checkpoint) {
        content = `<div class="u8-checkpoint">${pic('guide-happy', '', 'u8-souvenir-pic')}<h3>第 ${s.pos === 6 ? '1' : '2'} 组顺利完成！</h3><p>已经认出 ${s.pos} 个家居词啦，继续探索下一组摆件吧！</p>${btn('continue', '继续下一组 →', 'u8-primary')}</div>`;
      } else if (s.step === 'right') {
        content = `<div class="u8-success"><b>✓</b><p lang="en">${esc(s.feedback)}</p>${renderSouvenir()}${btn('next', s.pos + 1 === s.deck.length ? '点亮本关星章 →' : '下一题 →', 'u8-primary')}</div>`;
      } else {
        content = `<p class="u8-lead">${esc(playIntro)}</p>${renderTask()}${s.feedback ? `<p class="u8-feedback" role="status">${esc(s.feedback)}</p>` : ''}`;
      }
    }

    const pose =
      s.mode === 'done' || s.step === 'right' ? 'guide-happy' :
      s.feedback ? 'guide-encourage' :
      s.mode === 'learn' ? 'guide-point' :
      (index === 1 || index === 3) ? 'guide-think' : 'guide-listen';

    const progressLabel =
      s.mode === 'learn' ? '学习示范' :
      s.mode === 'done' ? '★ 已完成' :
      index === 5 ? (s.step === 'open' ? '步骤 1 / 3' : s.step === 'decor' ? '步骤 2 / 3' : '步骤 3 / 3') :
      `${s.pos + 1} / ${s.deck.length}`;

    host.innerHTML = `<section class="u8-work">
      <div class="u8-work-head no-print">
        <span>${pic(pose, '粉兔伙伴')} <b>${num} · <span lang="en">${esc(stageTitle)}</span></b></span>
        <div class="u8-head-right">
          ${s.mode === 'play' ? btn('review', '看示范', 'u8-mini-btn') : ''}
          <small>${esc(progressLabel)}</small>
        </div>
      </div>
      ${content}
    </section>`;
    persist();
  }

  host.onclick = event => {
    const button = event.target.closest('[data-u8]');
    if (!button || !host.contains(button)) return;
    const [action, ...rest] = button.dataset.u8.split(':');
    const val = rest.join(':');
    const k = deckId();

    if (action === 'say') { speaker(val); return; }
    if (action === 'room') {
      s.roomFilter = val;
      if (val !== 'all') s.choice = val;
      if (val !== 'all') speaker(val);
      render();
      return;
    }
    if (action === 'word') { s.choice = val; speaker(val); render(); return; }
    if (action === 'tab') { s.tab = Number(val) || 0; render(); return; }
    if (action === 'demoCrayon') { s.demoPaint = val; speaker(val); render(); return; }
    if (action === 'demoTap') { s.demoPainted = true; speaker('Find the rug in front of the armchair. Colour it blue.'); render(); return; }
    if (action === 'pickCrayon') { s.crayon = val; s.feedback = ''; render(); return; }
    if (action === 'begin') { s.mode = 'play'; s.feedback = ''; render(); return; }
    if (action === 'restart' || action === 'review') {
      const nextMode = action === 'review' ? 'learn' : 'play';
      s = fresh();
      s.mode = nextMode;
      render();
      return;
    }
    if (action === 'next') { nextRound(); return; }
    if (action === 'continue') { s.checkpointSeen = s.pos; render(); return; }
    if (action === 'caption') { s.caption = !s.caption; s.assisted = true; render(); return; }
    if (action === 'print') { window.print(); return; }

    // Station 3 painting handler
    if (action === 'paintSpot' && index === 2) {
      const r = colourRounds[k];
      s.painted = { [val]: s.crayon };
      if (val !== r.targetSpot || s.crayon !== r.targetColor) {
        retry('还没完全对上哦！再点“听英语”，同时核对方位（in front of / between / behind）和颜色单词！');
        return;
      }
      correct(r.line, r.line);
      return;
    }

    // Station 6 Mission handlers
    if (action === 'pickCommission') {
      s.pickedCommission = val;
      s.feedback = '';
      render();
      return;
    }
    if (action === 'confirmCommission') {
      if (s.pickedCommission !== brief().id) {
        retry('再听一次好朋友的留言：留意她想要哪件物品，以及是 in front of、between 还是 behind！');
        return;
      }
      speaker(brief().sentence);
      s.step = 'decor';
      s.options = [];
      s.feedback = '';
      render();
      return;
    }
    if (action === 'pickDecor') {
      s.pickedDecor = val;
      s.options = [];
      s.feedback = '';
      speaker(val);
      render();
      return;
    }
    if (action === 'confirmDecor') {
      const dMeta = decorChoices.find(d => d.id === s.pickedDecor) || decorChoices[0];
      if (val !== dMeta.line) {
        retry('看看这件摆件合理的摆放位置，选出与它匹配的 There’s / The 句子哦！');
        return;
      }
      speaker(dMeta.line);
      s.decorVerified = true;
      s.step = 'activity';
      s.feedback = '';
      render();
      return;
    }
    if (action === 'toggleAct') {
      if (s.pickedActs.includes(val)) {
        if (s.pickedActs.length > 1) s.pickedActs = s.pickedActs.filter(x => x !== val);
      } else {
        s.pickedActs = [...s.pickedActs.slice(-1), val];
      }
      s.feedback = '';
      render();
      return;
    }
    if (action === 'finishInvite') {
      if (s.pickedActs.length < 2) {
        s.feedback = '请选满 2 项你们一起玩的做客活动哦！';
        render();
        return;
      }
      speaker(visitIntro);
      s.mode = 'done';
      persist();
      render();
      finish();
      return;
    }

    // Generic answer handler for Stations 1, 2, 4, 5
    if (action === 'answer') {
      if (index === 0) {
        const target = houseVocabOrder[k];
        if (val !== target) {
          retry('仔细分辨“独立单品（bed / bath / rug）”和“整间剖面房间（bedroom / bathroom）”，再听一次吧！');
          return;
        }
        const meta = words.find(w => w.word === target);
        correct(`${target} — ${meta ? meta.example : ''}`, target);
        return;
      }
      if (index === 1) {
        const r = tidyRounds[k];
        const spoken = r.kind === 'place' ? r.line : r.full;
        if (val !== r.answer) { retry(r.hint); return; }
        correct(spoken, spoken);
        return;
      }
      if (index === 3) {
        const r = talentRounds[k];
        if (val !== r.answer) {
          retry(r.hint || '先看清才艺卡上的 ✓ / ✕ 和人物性别（he / she / I），再选对应的短回答！');
          return;
        }
        const spoken = r.kind === 'switch' ? r.line : r.kind === 'build' ? r.full : r.answer;
        const display = r.kind === 'qa' ? `${r.q} ${r.answer}` : spoken;
        correct(display, spoken);
        return;
      }
      if (index === 4) {
        const r = worldRounds[k];
        if (r.kind === 'home') {
          if (val !== r.target) {
            retry('再听一次关键词：on the water（水上船屋）、tall building（高楼公寓）还是 garden with flowers（花园小屋）？');
            return;
          }
          correct(r.line, r.line);
        } else {
          if (val !== r.group) {
            retry('点“听参照词 big (/ɪ/)”和“bike (/aɪ/)”对比一下，再听听神秘单词属于哪一组！');
            return;
          }
          correct(`${r.word} (${r.group === 'short-i' ? '短元音 /ɪ/' : '双元音 /aɪ/'})`, r.word);
        }
      }
    }
  };

  render();
  return () => { host.onclick = null; };
}
