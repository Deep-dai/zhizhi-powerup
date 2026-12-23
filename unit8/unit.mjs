import { words } from './words.mjs';
import { speak as play, stop, setRate } from './voice.mjs';
import { startActivity } from './activities.mjs';

export const stops = [
  ['house', '推开温馨小屋', '双层娃娃屋全景与17个家居词', 'bedroom', '#fae9ee'],
  ['tidy', '收拾房间大作战', '7大方位沙盘与点槽位摆家具', 'in-front-of', '#f5ebd9'],
  ['colour', '房间魔法涂色师', 'Starters考级：听方位给物品上色', 'rug', '#e6efe4'],
  ['talent', '才艺能量开关站', 'can / can’t 辨音与做客才艺问答', 'talent-sing', '#e5edf5'],
  ['world', '奇妙屋与滴答音', '世界特色房屋与短元音 /ɪ/ 盲听', 'home-houseboat', '#ece8f4'],
  ['visit', '叮咚！好朋友来做客', '听留言布置欢迎角，打印邀请函', 'guide-happy', '#f7e6de']
];

export const totalChapters = stops.length + 1;

export const book = [
  {
    line: "Tick-tock! Look at the clock on the wall. Welcome to my house! We're playing on the rug in the living room.",
    display: "Tick-tock! Look at the clock on the wall. Welcome to my house! We're playing on the rug in the living room.",
    cn: '滴答滴答！看墙上的挂钟。欢迎来到我家！我们正在客厅的地毯上开心玩耍。',
    hotspot: {
      prompt: 'Touch the clock on the wall!',
      guideZh: '先听提示，再在图画左上方点一处线索：',
      missZh: '找一找左上墙面那只圆圆的绿色挂钟（clock），点一点它吧！',
      foundLine: 'Look at the clock on the wall.',
      foundBadge: '✓ Tick-tock! 找到墙上的 clock 啦！',
      box: { left: 3, top: 2, width: 23, height: 34 }
    }
  },
  {
    line: "Tick-tock! Oh no! Mia can't find her teddy. She's sad. Don't worry, Mia! We can help you!",
    display: "Tick-tock! Oh no! Mia can't find her teddy. She's sad. “Don't worry, Mia! We can help you!”",
    cn: '滴答滴答！哎呀，Mia 找不到她的泰迪熊了，她好难过。“别担心，Mia！我们可以帮你一起找！”',
    hotspot: {
      prompt: 'Look behind the armchair!',
      guideZh: '帮难过的 Mia 找一找心爱的小熊藏在哪里：',
      missZh: '仔细看画面右边那张黄色扶手椅的后面（behind the armchair）！',
      foundLine: 'The teddy is behind the armchair!',
      foundBadge: '✓ 找到啦！小熊就在 behind the armchair！',
      box: { left: 84, top: 31, width: 15.5, height: 31 }
    }
  },
  {
    line: "The bedroom is dark. Mia is a little scared. It's OK, Mia! Look at the lamp between the bed and the window!",
    display: "The bedroom is dark. Mia is a little scared. “It's OK, Mia! Look at the lamp between the bed and the window!”",
    cn: '卧室暗下来了，Mia 有一点点害怕。“没关系，Mia！快看床和窗户中间的那盏小台灯！”',
    hotspot: {
      prompt: 'Turn on the lamp between the bed and the window!',
      guideZh: '在图画里点亮温暖的小台灯安慰好朋友：',
      missZh: '点一点小床和星星窗户正中间（between the bed and the window）那盏奶油色台灯！',
      foundLine: "It's OK! Don't worry.",
      foundBadge: '💡 暖灯点亮啦！It’s OK! Don’t worry.',
      glow: true,
      box: { left: 36, top: 22, width: 20, height: 36 }
    }
  },
  {
    line: 'Tick-tock! The warm lamp is on. Leo can play the guitar. Mia is happy now. What a warm home!',
    display: 'Tick-tock! The warm lamp is on. Leo can play the guitar. Mia is happy now. What a warm home!',
    cn: '滴答滴答！温暖的台灯亮起来啦。Leo 会弹木吉他，Mia 抱着小熊开心极了。多么温暖的家呀！',
    hotspot: null
  }
];

export const bookQuiz = [
  {
    q: "Where is Mia's teddy?",
    answer: "It's behind the armchair.",
    wrong: "It's in the bath."
  },
  {
    q: 'Mia is sad and scared. What can Leo say?',
    answer: "Don't worry! It's OK.",
    wrong: "No, you can't play here."
  }
];

export const comfortLines = [
  "Don't worry!",
  "It's OK! I can help you.",
  'Welcome to my house!'
];

export const bookLines = [
  ...book.flatMap(p => p.hotspot ? [p.line, p.hotspot.prompt, p.hotspot.foundLine] : [p.line]),
  ...bookQuiz.flatMap(q => [q.q, q.answer, q.wrong]),
  ...comfortLines
];

if (typeof document !== 'undefined') {
  const root = document.querySelector('#lesson');
  const art = id => {
    if (String(id).startsWith('u7:')) {
      return new URL('../unit7/art/' + id.slice(3) + '.webp', import.meta.url).href;
    }
    return new URL('./art/' + id + '.webp', import.meta.url).href;
  };
  const validChapterIds = new Set([...stops.map(([id]) => id), 'book']);
  const progressKey = 'powerup-unit8-visits-v1';
  const bookStateKey = 'powerup-unit8-book-v1';
  let visited = new Set();
  try {
    const items = JSON.parse(localStorage.getItem(progressKey) || '[]');
    if (Array.isArray(items)) visited = new Set(items.filter(id => validChapterIds.has(id)));
  } catch {}

  let foundPages = { 0: false, 1: false, 2: false };
  let quizAnswers = {};
  try {
    const savedBook = JSON.parse(localStorage.getItem(bookStateKey) || 'null');
    if (savedBook && typeof savedBook === 'object') {
      if (savedBook.foundPages) foundPages = { ...foundPages, ...savedBook.foundPages };
      if (savedBook.quizAnswers) quizAnswers = { ...savedBook.quizAnswers };
    }
  } catch {}

  function saveVisits() {
    try { localStorage.setItem(progressKey, JSON.stringify([...visited])); } catch {}
  }
  function saveBookState() {
    try { localStorage.setItem(bookStateKey, JSON.stringify({ foundPages, quizAnswers })); } catch {}
  }

  let exitActivity;
  let playback = 0;
  let bookHint = '';
  const stopButton = document.querySelector('#stop-audio');
  const message = document.querySelector('#audio-message');

  function silence() {
    playback += 1;
    stop();
    stopButton.hidden = true;
    message.textContent = '';
  }

  async function speak(line) {
    const token = ++playback;
    stopButton.hidden = false;
    message.textContent = '正在播放';
    const ok = await play(line);
    if (token === playback) {
      stopButton.hidden = true;
      message.textContent = ok ? '' : '播放未完成，可再点一次。';
    }
    return ok;
  }

  stopButton.onclick = silence;
  window.addEventListener('pagehide', silence);

  function home() {
    const nextStop = stops.find(([id]) => !visited.has(id));
    const nextHref = nextStop ? `#${nextStop[0]}` : (!visited.has('book') ? '#book' : `#${stops[0][0]}`);
    const bookDone = visited.has('book');
    root.innerHTML = `<section class="cover">
      <div class="cover-copy">
        <span class="eyeline" lang="en">Unit 8 · Power Up Level 1</span>
        <h1 lang="en">At home</h1>
        <h2>粉兔的温馨做客日</h2>
        <p>推开双层娃娃屋的大门，和粉色垂耳兔一起认房间、摆家具、玩考级涂色，准备迎接好朋友来做客吧！</p>
        <div class="cover-actions">
          <a class="start" href="${nextHref}">${visited.size ? '继续探索小屋' : '推门进屋'} →</a>
          <a class="book-pill" href="#book">📖 寻物绘本 · The Clock on the Wall ${bookDone ? '✓' : ''}</a>
        </div>
      </div>
      <img class="cover-guide" src="${art('guide')}" alt="粉色垂耳兔温馨小屋小主人">
    </section>
    <div class="section-bar"><h2>做客筹备 6 步路线 ＋ 睡前互动绘本</h2><span>已完成 ${visited.size} / ${totalChapters} 章</span></div>
    <nav class="stations" aria-label="温馨小屋闯关站点">${stops.map(([id, name, desc, img, color], i) =>
      `<a class="station" href="#${id}" style="--wash:${color}">
        <span class="station-index">0${i + 1}</span>
        <img src="${art(img)}" alt="">
        <strong>${name}</strong>
        <small>${desc}</small>
        ${visited.has(id) ? '<span class="stamp" aria-label="已完成">★ 已完成</span>' : ''}
      </a>`
    ).join('')}</nav>
    <a class="story-card ${bookDone ? 'is-done' : ''}" href="#book">
      <div class="story-card-thumb"><img src="${art('story-4')}" alt="墙上的滴答钟互动绘本"></div>
      <div class="story-card-copy">
        <span class="story-badge">07 · 寻物点灯互动绘本（计入第 7 章）</span>
        <strong lang="en">The Clock on the Wall · 墙上的滴答钟与暖心安慰</strong>
        <small>每一页都在插图里亲手找线索、帮害怕难过的好朋友找回泰迪熊并点亮床头小台灯！</small>
      </div>
      <span class="story-cta">${bookDone ? '★ 已点亮故事章' : '打开绘本 →'}</span>
    </a>`;
  }

  function navigation(id) {
    return `<nav class="subnav no-print">
      <a href="#home">← 小屋主页</a>
      <select id="stop-select" aria-label="选择章节">${[...stops, ['book', '07 · 寻物绘本 · The Clock on the Wall']].map(([key, label], idx) =>
        `<option value="${key}" ${key === id ? 'selected' : ''}>${idx < 6 ? `0${idx + 1} · ${label}` : label}</option>`
      ).join('')}</select>
    </nav>`;
  }

  function selectListener() {
    const sel = document.querySelector('#stop-select');
    if (sel) sel.onchange = e => { location.hash = e.target.value; };
  }

  function checkBookCompletion() {
    const allHotspots = foundPages[0] && foundPages[1] && foundPages[2];
    const allQuiz = bookQuiz.every((q, idx) => quizAnswers[idx] === q.answer);
    if (allHotspots && allQuiz && !visited.has('book')) {
      visited.add('book');
      saveVisits();
    }
    return visited.has('book');
  }

  function showBook(i = 0) {
    const page = book[i];
    const hs = page.hotspot;
    const isFound = hs ? Boolean(foundPages[i]) : true;
    const bookDone = checkBookCompletion();

    root.innerHTML = navigation('book') +
      `<h1 class="activity-title"><span lang="en">The Clock on the Wall</span> · 墙上的滴答钟</h1>
      <article class="book">
        <div class="book-frame ${hs?.glow && isFound ? 'is-lamp-lit' : ''}" id="book-canvas">
          <img src="${art('story-' + (i + 1))}" alt="墙上的滴答钟绘本第 ${i + 1} 页插画">
          ${hs ? `<button type="button" class="book-hotspot ${isFound ? 'is-found' : ''}" id="book-spot"
            style="left:${hs.box.left}%;top:${hs.box.top}%;width:${hs.box.width}%;height:${hs.box.height}%"
            aria-label="${hs.prompt}">
            ${isFound ? `<span class="spot-check">★</span>` : `<span class="spot-pulse" aria-hidden="true"></span>`}
          </button>` : ''}
        </div>

        ${hs ? `<div class="book-quest ${isFound ? 'is-solved' : ''}">
          <div>
            <small>${hs.guideZh}</small>
            <strong lang="en">🔍 ${hs.prompt}</strong>
          </div>
          <button type="button" class="mini-say" data-say="${hs.prompt}">♫ 听寻物提示</button>
          ${isFound ? `<span class="quest-badge">${hs.foundBadge}</span>` : ''}
        </div>` : ''}
        ${bookHint ? `<p class="book-hint" role="status">${bookHint}</p>` : ''}

        <h2 lang="en">${page.display}</h2>
        <details><summary>看中文</summary><p>${page.cn}</p></details>
        <div class="book-controls">
          <button type="button" id="read" class="book-primary">▶ 听这一页</button>
          <button type="button" id="prev" ${i ? '' : 'disabled'}>← 上一页</button>
          <span class="book-page">第 ${i + 1} / 4 页</span>
          <button type="button" id="next" ${i === 3 || !isFound ? 'disabled' : ''} title="${!isFound ? '先在图画中点出本页线索解锁下一页' : ''}">
            ${!isFound ? '先在画里点出线索 ✨' : '下一页 →'}
          </button>
        </div>
        ${i === 3 ? `<section class="book-extra">
          <h3>故事理解小问答 · Story Check</h3>
          ${bookQuiz.map((q, qi) => {
            const picked = quizAnswers[qi];
            return `<div class="book-quiz-item">
              <p lang="en"><strong>Q${qi + 1}.</strong> ${q.q} <button type="button" class="mini-say" data-say="${q.q}">♫ 听问句</button></p>
              <div class="book-controls">
                ${[q.answer, q.wrong].map(opt =>
                  `<button type="button" data-q="${qi}" data-opt="${opt}" class="${picked === opt ? (opt === q.answer ? 'right' : 'wrong') : ''}" lang="en">${opt}</button>`
                ).join('')}
              </div>
              ${picked ? `<small class="quiz-msg">${picked === q.answer ? '✓ 答对啦！' : '再回想一下故事画面试一试～'}</small>` : ''}
            </div>`;
          }).join('')}
          <h3>暖心安慰能量卡 · Comforting Friends</h3>
          <div class="book-controls">
            ${comfortLines.map(m => `<button type="button" data-say="${m}" lang="en">▶ ${m}</button>`).join('')}
          </div>
          ${bookDone ? `<div class="book-complete-banner" role="status">
            <img src="${art('guide-happy')}" alt="粉兔庆祝">
            <div>
              <strong>★ 已点亮第 7 枚「暖心小主人故事章」！</strong>
              <p>你帮 Mia 在扶手椅后找回了泰迪熊、点亮了床与窗之间的小台灯，还学会了温柔安慰好朋友！</p>
            </div>
            <a class="start" href="#home">回小屋主页 →</a>
          </div>` : `<p class="book-progress-tip">完成前 3 页画中寻物并答对上面 2 道小问题，即可点亮第 7 枚故事星章！</p>`}
        </section>` : ''}
      </article>`;

    selectListener();
    document.querySelector('#read').onclick = () => speak(page.line);
    document.querySelector('#prev').onclick = () => {
      if (i > 0) { silence(); bookHint = ''; showBook(i - 1); }
    };
    document.querySelector('#next').onclick = () => {
      if (i < 3 && isFound) { silence(); bookHint = ''; showBook(i + 1); }
    };

    const canvas = document.querySelector('#book-canvas');
    const spot = document.querySelector('#book-spot');
    if (spot && hs) {
      spot.onclick = e => {
        e.stopPropagation();
        foundPages[i] = true;
        bookHint = '';
        saveBookState();
        speak(hs.foundLine);
        showBook(i);
      };
      canvas.onclick = e => {
        if (e.target === spot || spot.contains(e.target) || foundPages[i]) return;
        bookHint = hs.missZh;
        showBook(i);
      };
    }

    for (const b of root.querySelectorAll('[data-say]')) {
      b.onclick = () => speak(b.dataset.say);
    }
    for (const b of root.querySelectorAll('[data-q]')) {
      b.onclick = () => {
        const qi = Number(b.dataset.q);
        const opt = b.dataset.opt;
        quizAnswers[qi] = opt;
        saveBookState();
        speak(opt);
        showBook(3);
      };
    }
  }

  function route() {
    if (typeof exitActivity === 'function') exitActivity();
    exitActivity = null;
    silence();
    bookHint = '';
    const id = location.hash.slice(1);
    const index = stops.findIndex(([key]) => key === id);
    if (id === 'book') {
      showBook(0);
    } else if (index < 0) {
      home();
    } else {
      root.innerHTML = navigation(id) + `<h1 class="activity-title">${stops[index][1]}</h1><section id="activity-host"></section>`;
      selectListener();
      const finish = () => {
        visited.add(id);
        saveVisits();
      };
      exitActivity = startActivity(index, document.querySelector('#activity-host'), { speak, finish, art, words });
    }
    window.scrollTo(0, 0);
  }

  if (location.hostname.endsWith('.chatgpt.site')) {
    document.querySelector('#drawer').href = '../words?unit=8';
  }
  const speed = document.createElement('select');
  speed.setAttribute('aria-label', '朗读语速');
  speed.innerHTML = '<option value="1">自然语速</option><option value="0.85">慢一点</option>';
  speed.onchange = () => setRate(Number(speed.value));
  stopButton.before(speed);

  window.addEventListener('hashchange', route);
  route();
}
