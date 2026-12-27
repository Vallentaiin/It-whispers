'use strict';
(() => {
  const SOURCES = [
    'https://spaceli.io/lbyF4aeGP6sQPsKgz0XI/s/-OfLpqHAtmHSS8NdPrR8/p/1keHQDtHrur43bmsC_IoW_s-kQUwargiPBIguz26SkkY#h.ujxm8he1na7k',
    'https://spaceli.io/lbyF4aeGP6sQPsKgz0XI/s/-OfLpqHAtmHSS8NdPrR8/p/1enFokwk1RoDTnFH5WzlG8XeKJ2wQ6riUWpBV9VV4tRw#h.1snnof9jppt0',
    'https://spaceli.io/lbyF4aeGP6sQPsKgz0XI/s/-OfLpqHAtmHSS8NdPrR8/p/12ct5DX9ugF7ALfqSy-u6eEGDBNt_LSKLax7_N-3km3Y#h.ujxm8he1na7k',
    'https://spaceli.io/lbyF4aeGP6sQPsKgz0XI/s/-OfLpqHAtmHSS8NdPrR8/p/1K4ZxS9SzVAw4VaDcGdsuiluxPgQXDxkgTcMSGQpK72Q#h.wam0otx1ujjy',
  ];
  const V = Voyage,
    W = World,
    A = TableArt,
    $ = (id) => document.getElementById(id);
  const { icon } = A,
    { port, ports } = W,
    dialog = $('dialog');
  const key = 'it-whispers.v1',
    pad = (n) => String(n).padStart(2, '0');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let state,
    busy = false,
    muted = false,
    sound,
    notice = '',
    pending;
  const safe = (v) =>
    String(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const getPage = () => V.active(state);
  const who = () => getPage()?.losses[0] || getPage();
  const speechCount = () => state.pages.length - Number(['small', 'large', 'write'].includes(state.phase));
  const btn = (action, text, sym = '', css = 'primary') =>
    `<button class="${css}" data-do="${action}">${sym ? icon(sym) : ''}${text}</button>`;
  const caption = (text) => `<div class="cap">${text}</div>`;
  const title = (text) => `<h2>${text}</h2>`;
  const photo = (id, label, cls = '') =>
    `<button class="photo ${cls}" data-do="port" data-id="${id}" aria-label="Подробнее · ${label}"><img src="assets/ports/${id}.webp" alt="${label}"></button>`;
  const cut = (text) => `<div class="ornament">${text}</div>`;
  const split = (left, right) =>
    `<article class="leaf verso">${left}</article><article class="leaf recto">${right}</article>`;
  const row = (text, action, index) =>
    `<button class="row" data-do="${action}" data-id="${index}">${text}${icon('arrow')}</button>`;
  const card = (c) =>
    `<button class="showCard" data-do="card" data-id="${c}" title="${A.meaning(c)}">${A.face(c)}</button>`;
  const region = (p) => `${pad(p.id)} &nbsp;·&nbsp; ${p.region}`;
  function entries() {
    return state.pages.flatMap((p, i) => [
      { ...p, no: i + 1 },
      ...p.losses.map((l) => ({ ...l, no: i + 1, loss: true, face: p.jokers[0] })),
    ]);
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      if (!notice) $('status').textContent = state.pages.length ? 'Сохранено в этом браузере' : '';
    } catch {
      notice = 'Автосохранение недоступно. Скачайте дневник.';
    }
    if (notice) $('status').textContent = notice;
  }
  function fx(roll = false) {
    if (muted || !window.AudioContext) return;
    try {
      sound ??= new AudioContext();
      if (sound.state === 'suspended') sound.resume().catch(() => {});
      const buffer = sound.createBuffer(1, Math.floor(sound.sampleRate * 0.16), sound.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const play = (delay, freq, gain, duration) => {
        const src = sound.createBufferSource(),
          filter = sound.createBiquadFilter(),
          amp = sound.createGain();
        const t = sound.currentTime + delay;
        src.buffer = buffer;
        filter.type = 'bandpass';
        filter.frequency.value = freq;
        filter.Q.value = roll ? 3 : 0.8;
        amp.gain.setValueAtTime(gain, t);
        amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        src.connect(filter).connect(amp).connect(sound.destination);
        src.start(t);
        src.stop(t + duration);
      };
      if (roll)
        [0.19, 0.23, 0.265, 0.29, 0.34, 0.363, 0.41, 0.49, 0.51, 0.55, 0.63, 0.7, 0.76, 0.81].forEach(
          (t, i) => play(t, 670 + ((i * 373) % 1270), 0.65 - i * 0.036, 0.066),
        );
      else {
        play(0, 2300, 0.095, 0.15);
        play(0.068, 1180, 0.12, 0.09);
      }
    } catch {
      /* Звук не влияет на переходы. */
    }
  }
  function intro() {
    return split(
      `<div class="portrait"><img src="assets/tunku.webp" alt="Тунку Ватоко у борта"></div>
    ${title('Тунку Ватоко')} ${caption('Наречённая')}
    <p class="ink">Сегодня я снова слышала Море. Оно плакало во тьме и называло имена тех, кого ещё можно спасти.</p>`,
      `${cut('✦')}${title('Первая вахта')}
    <p class="lead">Вы — последняя из рода пророчиц. Пока Море ещё говорит с вами, несите его весть с острова на остров.</p>
    <div class="steps"><p>${icon('dice')}<span>Шесть кубиков укажут порт.</span></p>
    <p>${icon('book')}<span>Карты подскажут три темы и&nbsp;масштаб пророчества.</span></p>
    <p>${icon('pen')}<span>Запишите своими словами, что услышали в шуме волн.</span></p></div>
    ${btn('roll', 'Бросить кубики', 'dice')}`,
    );
  }
  function end() {
    return split(
      `${photo(37, 'Последний переход')}${title('Шестнадцатая речь')}<p class="ink">В тот раз Море умолкло.<br>И Тунку вместе с ним.</p>`,
      `${cut('✦')}${title('Последний лист')}<p class="lead">Тунку Ватоко убили, пока она произносила последнее пророчество. Тех, кто это сделал, так и не нашли.</p>
    <p>Потрёпанная книжка попала в руки сочинителя. В ваши руки. Шестнадцать речей, два погибших порта. И место для того, что вы однажды об этом напишете.</p>
    ${btn('journal', 'Читать дневник', 'book')}${btn('print', 'Распечатать записи', '', 'link')}`,
    );
  }
  function themes(p) {
    return `<div class="themes">${p.cards.map((c, i) => `<div><em>${['I', 'II', 'III'][i]}</em><b class="s${A.suit(c)}">${c[0]}</b>${A.meaning(c)}</div>`).join('')}</div>`;
  }
  function layout(p) {
    const n = port(p.port),
      visit = V.visited(state).filter((i) => i === n.id).length;
    const heading = `${caption('Вахта ' + pad(state.pages.length) + (visit > 1 ? ' · Визит ' + visit : ''))}${title(n.name)}`;
    const deck = `<div class="lineup">${p.cards.map(card).join('')}${p.face ? card(p.face) : p.jokers.map(card).join('')}</div>`;
    const big = p.face
      ? `<button class="scale" data-do="scale"><b>${W.ranks[A.rank(p.face)][0]}</b> · ${A.meaning(p.face)} ${icon('help')}</button>`
      : '';
    const cursed = p.jokers.length
      ? `<button class="omen" data-do="card" data-id="${p.jokers[0]}">✦ Джокер · Предвестие гибели</button>`
      : '';
    let left = heading + deck + themes(p) + big + cursed;
    let right = '';
    if (state.phase === 'small') {
      left = heading + photo(n.id, n.name) + `<p>${n.story}</p>`;
      right = `${cut('I')}${title('Темы речи')}<p class="lead">${p.cards.length ? 'От прошлой речи осталась последняя карта. Она откроет новое пророчество.' : 'Откройте три младшие карты. Их масти подскажут, о чём говорить и в каком порядке.'}</p>
    ${p.cards.length ? `<div class="carried">${card(p.cards[0])}${A.meaning(p.cards[0])}</div>` : `<div class="suitline">♠ <span>♥ ♦</span> ♣</div>`}
    ${btn('small', p.cards.length ? 'Открыть две карты' : 'Открыть три карты', 'arrow')}`;
    } else if (state.phase === 'large') {
      right = `${cut('II')}${title(cursed ? 'Катастрофа' : 'Масштаб речи')}
      ${A.eye}<p class="lead">${cursed ? 'Остров, куда вы направитесь отсюда, погибнет. Вплетите это предчувствие в нынешнюю речь. Откройте ещё одну карту для масштаба.' : 'Кого коснутся ваши слова? Судьбу нескольких слушателей или целого государства определит старшая карта.'}</p>
      ${btn('large', cursed ? 'Узнать масштаб' : 'Открыть старшую', 'arrow')}`;
    } else if (state.phase === 'write') {
      right = writing(p.text, false, !!cursed);
    } else if (state.phase === 'choose') {
      right = `${cut('✦')}${title('Следующий порт')}<p>Куда вы держали путь? Этот остров канул в Море. Выберите его, чтобы вычеркнуть из списка.</p>
      <div id="selectPort">${pickPage(0)}</div>`;
    } else if (state.phase === 'loss') {
      const dead = port(p.losses[0].port);
      left = `${caption('Остров погиб')}${title('<s>' + dead.name + '</s>')}${photo(dead.id, dead.name, 'dead')}<p class="ink">Я шла сюда из порта ${n.name}. На месте острова осталась одна вода.</p>${cursed}`;
      right = writing(p.losses[0].text, true);
    } else {
      const loss = p.losses[0],
        log = loss || p;
      if (loss)
        left = `${caption('Погибший порт')}${title('<s>' + port(loss.port).name + '</s>')}${photo(loss.port, port(loss.port).name, 'dead')}${cursed}`;
      right = `${caption('Запись ' + pad(entries().length))}<div class="ink written ruled">${safe(log.text)}</div>${btn('journal', 'Перечитать дневник', '', 'link')}${btn('roll', 'Бросить кубики', 'dice')}`;
    }
    return split(left, right);
  }
  function pickPage(index) {
    const first = index * 8;
    const list = ports.slice(first, first + 8);
    const free = V.free(state);
    return `<div class="pick">${list.map((x) => `<button data-do="pick" data-id="${x.id}" ${free.includes(x.id) ? '' : 'disabled'}><span>${pad(x.id)}</span> ${x.id === getPage().port ? x.name + ' · здесь' : V.lost(state).includes(x.id) ? '<s>' + x.name + '</s>' : x.name}</button>`).join('')}</div>
    <div class="pages">${[0, 1, 2, 3].map((i) => `<button data-do="range" class="${i === index ? 'selected' : ''}" data-id="${i}">${pad(i * 8 + 6)}–${Math.min(i * 8 + 13, 36)}</button>`).join('')}</div>`;
  }
  function writing(value, loss, marked) {
    return `${title(loss ? 'Гибель порта' : 'Моя речь')}
    ${!loss ? `<div class="hints" aria-label="Подсказки">${W.hints.map((s) => `<span>${s}</span>`).join('')}</div>` : ''}
    ${marked ? '<div class="warning">Вплетите предчувствие гибели в речь.</div>' : ''}
    <textarea id="note" class="ink ruled" aria-label="${loss ? 'Запись о гибели' : 'Текст пророчества'}" placeholder="${loss ? 'Мы искали огни порта…' : 'В эту вахту…'}" spellcheck="true">${safe(value)}</textarea>
    ${btn(loss ? 'loss' : 'write', loss ? 'Завершить запись' : marked ? 'Выбрать гибнущий порт' : state.pages.length === V.last ? 'Завершить дневник' : 'Завершить запись', 'pen')}`;
  }
  function render() {
    const p = getPage(),
      n = port(who()?.port),
      pre = !p;
    $('spread').innerHTML = pre ? intro() : state.phase === 'end' ? end() : layout(p);
    $('spread').dataset.phase = pre ? 'intro' : state.phase;
    $('dice').innerHTML = A.dice(p?.dice || [3, 5, 1, 6, 2, 4]);
    $('dice').disabled = state.phase !== 'roll';
    $('dice').setAttribute(
      'aria-label',
      p ? `Кубики ${p.dice.join(', ')}. Сумма ${p.port}` : 'Бросить шесть кубиков',
    );
    $('sum').textContent = pre ? '' : `= ${p.port}`;
    for (const id of ['small', 'large']) $(id).innerHTML = A.deck(id, state[id].length, state.phase === id);
    $('meter').innerHTML =
      `<button class="register" data-do="journal">${cut(icon('pen'))}<span>Пророчества <b>${speechCount()} / 16</b></span><span>Гибель портов <b>${V.lost(state).length} / 2</b></span></button>`;
    $('info').innerHTML = `<button class="info" data-do="${n ? 'port' : 'world'}" data-id="${n?.id || 37}">
    <img alt="" src="assets/ports/${n?.id || 37}.webp"><span class="info-title">${n?.name || 'Веа Туароа'}</span>
    <span class="info-sub">${n?.title || 'Об Укрытом море'} ${icon('arrow')}</span></button>`;
    if ($('note')) {
      const field = $('note'),
        action = field.nextElementSibling;
      field.value = who().text;
      action.disabled = !field.value.trim();
      field.oninput = () => {
        who().text = field.value;
        action.disabled = !field.value.trim();
        save();
      };
    }
    $('sound').innerHTML = icon(muted ? 'mute' : 'sound') + (muted ? 'Без звука' : 'Звук');
    $('sound').setAttribute('aria-pressed', String(!muted));
  }
  async function advance(action, arg) {
    if (busy || action !== state.phase) return;
    busy = true;
    const carried = getPage()?.cards.length || 0;
    try {
      V.next(state, action, arg);
      save();
      const p = getPage();
      if (action === 'roll' && !reduced.matches) {
        $('dice').innerHTML = A.dice(p.dice);
        $('sum').textContent = '';
        $('table').classList.add('rolling');
        await Promise.allSettled(A.tumble($('dice')));
      }
      render();
      if (!reduced.matches) {
        if (action === 'small' || action === 'large') {
          const cards = [...document.querySelectorAll('.lineup button')];
          const src = $(action).getBoundingClientRect();
          await Promise.allSettled(
            cards.slice(action === 'small' ? carried : -1).map((el, i) => {
              const dst = el.getBoundingClientRect();
              return el.animate(
                [
                  {
                    transform: `translate(${src.x + src.width / 2 - dst.x - dst.width / 2}px,${src.y + src.height / 2 - dst.y - dst.height / 2}px) rotateY(160deg) rotate(-17deg)`,
                    opacity: 0.1,
                  },
                  { transform: 'translate(0) rotateY(0)', opacity: 1 },
                ],
                { duration: 420, delay: i * 100, easing: 'ease-out', fill: 'backwards' },
              ).finished;
            }),
          );
        } else
          $('spread').animate(
            [
              { opacity: 0.3, transform: 'rotateY(-7deg)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 350 },
          );
      }
    } finally {
      busy = false;
      $('table').classList.remove('rolling');
    }
  }
  function modal(name, body, cls = '') {
    dialog.className = cls;
    dialog.innerHTML = `<div class="modal-head">${title(`<span id="modalTitle">${name}</span>`)}<button data-do="close" aria-label="Закрыть">${icon('close')}</button></div><div class="content">${body}</div>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  const tabs = {
    scale: 'Масштаб',
    ports: 'Порты',
    people: 'Персоны',
    groups: 'Организации',
    deck: 'Колода',
    world: 'Мир',
    how: 'Правила',
  };
  const tabbar = (t) =>
    `<nav>${Object.entries(tabs)
      .map(([id, name]) => btn(id, name, '', id === t ? 'current' : ''))
      .join('')}</nav>`;
  function listPorts(q = '') {
    const normal = (str) =>
      str
        .toLowerCase()
        .replace(/пэн/g, 'пен')
        .replace(/[^а-я0-9]/g, '');
    const gone = V.lost(state);
    return (
      ports
        .filter((p) => normal(p.name + p.id + p.title + p.region).includes(normal(q)))
        .map(
          (p) =>
            `<button class="tile" data-do="port" data-id="${p.id}"><img src="assets/ports/${p.id}.webp" alt="" loading="lazy"><span>${pad(p.id)} &nbsp;${gone.includes(p.id) ? `<s>${p.name}</s>` : p.name}</span></button>`,
        )
        .join('') || '<p>Такого порта нет.</p>'
    );
  }
  function portDetails(id, pick = false) {
    if (id === 37) return guide('world');
    const n = port(id),
      sightings = state.pages.flatMap((p, i) => (p.port === id ? [i + 1] : []));
    modal(
      n.name,
      `${caption(region(n) + (V.lost(state).includes(id) ? ' · Остров погиб' : ''))}<img class="view" src="assets/ports/${id}.webp" alt="${n.name}">
    <h3>${n.title}</h3><p>${n.story}</p><h3>Слухи у причала</h3><p>${n.rumor}</p>
    ${sightings.length ? `<p>Вахты в порту — ${sightings.join(', ')}</p>` : ''}
    ${pick ? `<button class="primary" data-do="sink" data-id="${id}">Вычеркнуть порт ${n.name}</button>` : btn('ports', 'Все порты', 'book', 'minor')}`,
      'detail',
    );
  }
  function cardDetails(c) {
    const r = A.rank(c),
      s = A.suit(c),
      j = c[0] === 'J';
    const info = j
      ? [
          'Джокер',
          'Прол',
          'Катастрофа',
          'Отразите предчувствие беды в этой речи. Следом выберите другой порт и опишите, как он исчез вместе с островом.',
        ]
      : W.suits[s];
    modal(
      j ? 'Джокер' : r < 0 ? info[0] : W.ranks[r][0],
      `<div class="single">${A.face(c)}<div>
    <h3>${info[1]}</h3><p>${j ? 'У пролов короткая жизнь. На их труде держится благополучие олъмцев.' : info[4]}</p>
    <h3>${A.meaning(c)}</h3><p>${r >= 0 && !j ? W.ranks[r][2] : info[3]}</p>${btn(r >= 0 && !j ? 'scale' : 'deck', r >= 0 && !j ? 'О масштабе' : 'Вся колода', 'book', 'minor')}</div></div>`,
      'detail',
    );
  }
  function guide(tab) {
    let body = '';
    if (tab === 'ports')
      body = `<input type="search" id="search" placeholder="Поиск по порту, номеру или региону" aria-label="Найти порт"><div class="tiles" id="tiles">${listPorts()}</div>`;
    if (tab === 'people' || tab === 'groups')
      body = `<div class="articles">${W[tab].map(([n, t]) => `<section><h3>${n}</h3><p>${t}</p></section>`).join('')}</div>`;
    if (tab === 'scale')
      body =
        `<p>Старшая карта показывает, чью судьбу изменит пророчество. Вот как один случай на Те’Ранге может разрастись от семейного спора до дела всего Союза.</p>` +
        W.ranks
          .map(
            ([n, d, t, e], i) =>
              `<section class="scale-row">${card(V.SUITS[i] + V.FACES[i])}<div><h3>${n} · ${d}</h3><p>${t}</p><p class="sample">${e}</p></div></section>`,
          )
          .join('') +
        btn('people', 'Кто может оказаться в толпе', 'arrow', 'minor') +
        btn('groups', 'Организации', 'arrow', 'minor');
    if (tab === 'deck')
      body =
        `<p>Масть младшей карты задаёт тему. Народ на карте — часть рисунка. Он не ограничивает выбор героев.</p>` +
        W.suits
          .map(
            ([name, folk, desc, prompt], i) =>
              `<section><h3>${V.SUITS[i]} ${name} · ${desc} ${folk.toLowerCase()}</h3><p>${prompt}</p><div class="gallery">${[2, 3, 4, 5, 6, 7, 8, 9, 10, ...V.FACES].map((v) => card(V.SUITS[i] + v)).join('')}</div></section>`,
          )
          .join('') +
        `<h3>Пролы · Джокеры</h3><div class="gallery">${V.JOKERS.map(card).join('')}</div>`;
    if (tab === 'world')
      body = `<img class="view" src="assets/ports/37.webp" alt="Веа Туароа"><h3>Веа Туароа</h3><p>Под пыльным сводом царят вечные сумерки. Дорогу через фиалковые воды показывают маяки и певчие. В глубине светится планктон, у набережных — вывески. Сюда пришёл век моторов, радио и джеза.</p><p>После Великой войны прошла дюжина приливов. Порты празднуют, верфи спускают корабли, а Тунку Ватоко слышит, как умирает Море. Она странствует по островам Союза, пытаясь предупредить тех, кто ещё готов слушать.</p>
    ${W.suits.map(([, folk, , , desc]) => `<p><b>${folk}.</b> ${desc}</p>`).join('')}
    <h3>Источники</h3><p>Неофициальная браузерная адаптация дневниковой игры «Оно шепчет» по миру <a href="https://ukrytoemore.ru/" target="_blank" rel="noopener">«Укрытое море. Благословенный прилив»</a>. Ex Nihilum Publishing. Иллюстрации для игры созданы заново.</p>
    <p class="sources">${['Порты и гавани', 'Персонажи', 'Популярные порты', 'Объединения'].map((t, i) => `<a href="${SOURCES[i]}" target="_blank" rel="noopener">${t}</a>`).join(' · ')}</p>`;
    if (tab === 'how')
      body = `<h3>Записная книжка Наречённой</h3>
    <p>Вы играете за Тунку Ватоко. Задача — оставить шестнадцать пророчеств и две отдельные записи о гибели островов.</p>
    <ol><li>Бросьте шесть кубиков. Корабль на грани означает шестёрку. Сумма укажет порт. В живые порты можно вернуться, погибшие выпадают из маршрута.</li>
    <li>Откройте три карты слева. Читайте масти по очереди. Повторите тему, если она выпала дважды. Третья карта перейдёт в следующую вахту первой.</li>
    <li>Карта справа определяет масштаб. Нажмите на карту, чтобы прочесть её смысл.</li>
    <li>Запишите речь от лица Тунку в правой части книжки. Шесть подсказок напоминают, о чём стоит оставить по предложению. Длину выбираете вы.</li></ol>
    <h3>Джокер</h3><p>Отразите предчувствие беды в нынешней речи. После неё выберите следующий порт. Море уже поглотило остров. Вычеркните его и оставьте отдельную запись, затем продолжайте путь.</p>
    <p>В этой версии два джокера подмешаны перед двумя разными речами из первых пятнадцати. За джокером всегда идёт карта масштаба. Шестнадцатая речь завершает путешествие.</p>
    <h3>Как сохранить записи</h3><p>Игра сохраняется в этом браузере. В «Дневнике» можно перечитать записи, распечатать их или скачать файл партии для переноса.</p>`;
    modal('Энциклопедия', tabbar(tab) + body);
    if (tab === 'ports')
      $('search').oninput = (e) => {
        $('tiles').innerHTML = listPorts(e.target.value);
      };
  }
  function pageText(p) {
    const name = port(p.port).name;
    return `<section class="record">${caption('Вахта ' + pad(p.no) + (p.loss ? ' · Гибель порта' : ' · Пророчество'))}${title(p.loss ? `<s>${name}</s>` : name)}
    ${photo(p.port, name, p.loss ? 'dead' : '')}
    ${p.loss ? '' : `<p>${p.dice.join(' + ')} = ${p.port}</p><p>${p.cards.map((c) => c + ' ' + A.meaning(c)).join(' → ')}${p.face ? ' · ' + p.face + ' ' + A.meaning(p.face) : ''}${p.jokers.length ? ' · Джокер' : ''}</p>`}
    <div class="ink">${safe(p.text) || '…'}</div></section>`;
  }
  function journal() {
    const pages = entries();
    modal(
      'Дневник',
      `<div class="options">${btn('save', 'Скачать партию')}${btn('load', 'Загрузить', '', 'minor')}${btn('print', 'Печать / PDF', '', 'minor')}${btn('new', 'Начать заново', '', 'link')}</div>
    ${pages.map((p, i) => row(`<span>${pad(i + 1)} &nbsp; ${p.loss ? '<s>' + port(p.port).name + '</s>' : port(p.port).name}</span> <small>${p.loss ? 'Гибель порта' : 'Речь ' + p.no}${!p.text.trim() ? ' · …' : ''}</small>`, 'read', i)).join('') || '<p>Первая вахта впереди. Здесь появятся ваши записи.</p>'}`,
    );
  }
  function read(i) {
    const pages = entries();
    modal(
      `Запись ${i + 1} из ${pages.length}`,
      pageText(pages[i]) +
        `<div class="options">${i ? `<button data-do="read" data-id="${i - 1}">← Назад</button>` : ''}${btn('journal', 'Содержание', '', 'minor')}${i + 1 < pages.length ? `<button data-do="read" data-id="${i + 1}">Далее →</button>` : ''}</div>`,
      'detail',
    );
  }
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
    a.download = `Оно шепчет — вахта ${pad(state.pages.length)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function confirmChange(loaded) {
    pending = loaded;
    modal(
      loaded ? 'Открыть дневник?' : 'Начать сначала?',
      `<p>Текущая партия в браузере будет заменена. Перед этим можно сохранить все записи.</p>
    <div class="options">${btn('save', 'Скачать текущую', '', 'minor')}${btn('replace', loaded ? 'Загрузить' : 'Новая партия')}${btn('close', 'Отмена', '', 'link')}</div>`,
      'detail',
    );
  }
  $('load').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      confirmChange(V.restore(await file.text()));
    } catch {
      modal(
        'Файл не прочитан',
        '<p>Выберите сохранённую партию «Оно шепчет» в формате JSON. Ваши записи остались на месте.</p>',
      );
    }
    e.target.value = '';
  };
  dialog.addEventListener('click', (e) => {
    const b = dialog.getBoundingClientRect();
    if (
      e.target === dialog &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      dialog.close();
  });
  document.addEventListener('click', async (e) => {
    const button = e.target.closest('button[data-do]');
    if (!button || button.disabled || busy) return;
    const { do: act, id } = button.dataset;
    if (act === state.phase) {
      fx(act === 'roll');
      await advance(act);
      return;
    }
    if (act === 'sound') {
      muted = !muted;
      try {
        localStorage.setItem(key + '.mute', String(muted));
      } catch {}
      $('sound').innerHTML = icon(muted ? 'mute' : 'sound') + (muted ? 'Без звука' : 'Звук');
      $('sound').setAttribute('aria-pressed', String(!muted));
      fx();
      return;
    }
    fx();
    if (Object.hasOwn(tabs, act)) return guide(act);
    switch (act) {
      case 'ency':
        guide('scale');
        break;
      case 'small':
      case 'large':
        guide(act === 'small' ? 'deck' : 'scale');
        break;
      case 'close':
        dialog.close();
        break;
      case 'range':
        $('selectPort').innerHTML = pickPage(+id);
        break;
      case 'pick':
        portDetails(+id, true);
        break;
      case 'sink':
        dialog.close();
        await advance('choose', +id);
        break;
      case 'port':
        portDetails(+id);
        break;
      case 'card':
        cardDetails(id);
        break;
      case 'journal':
        journal();
        break;
      case 'read':
        read(+id);
        break;
      case 'save':
        download();
        break;
      case 'load':
        $('load').click();
        break;
      case 'new':
        confirmChange(null);
        break;
      case 'replace':
        state = pending || V.create();
        pending = null;
        notice = '';
        dialog.close();
        save();
        render();
        break;
      case 'print':
        dialog.close();
        $('print').innerHTML = '<h1>Оно шепчет</h1>' + entries().map(pageText).join('');
        window.print();
        break;
    }
  });
  document.querySelectorAll('[data-icon]').forEach((x) => (x.innerHTML = icon(x.dataset.icon)));
  try {
    muted = localStorage.getItem(key + '.mute') === 'true';
    const json = localStorage.getItem(key);
    state = json ? V.restore(json) : V.create();
  } catch {
    state = V.create();
    notice = 'Не удалось загрузить автосохранение.';
  }
  render();
  $('status').textContent = notice || (state.pages.length ? 'Дневник открыт' : '');
})();
